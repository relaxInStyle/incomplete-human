"""Import checked research briefs as immutable, auditable local drafts."""

import hashlib
import json
import re
import sys

from sqlalchemy import text

from scripts.study_screen import BATCHES, CACHE, PROMPTS, ROOT, plain, sources
from services.api.db import engine


def sha(value):
    return hashlib.sha256(value.encode()).hexdigest()


def participant_status(phrase, abstract):
    if not phrase:
        return "not identified"
    if phrase not in abstract or not re.search(
        r"\b(patients|participants|volunteers)\b", phrase, re.IGNORECASE
    ):
        return "rejected candidate"
    return "requires human review"


def prepare(r, entry, screen):
    pmid = r["pmid"]
    abstract = plain(r["abstractText"])
    title = plain(r["title"])
    if (
        r["source"] != "MED"
        or r["id"] != pmid
        or not r["doi"].startswith("10.")
        or r.get("isRetracted") == "Y"
        or any("retract" in t.lower() for t in r["pubTypeList"]["pubType"])
    ):
        raise ValueError("Check identifier or retraction status")
    if screen["digest"] != sha(PROMPTS["v3"] + "\nARTICLE\n" + title + "\n" + abstract):
        raise ValueError("Stale model screen")
    if not all(
        entry.get(k, "").strip()
        for k in (
            "finding",
            "population",
            "outcome",
            "result",
            "limit",
            "method",
        )
    ):
        raise ValueError("Incomplete draft")
    if sha(abstract) != entry["text_hash"] or r["doi"].lower() != entry["doi"]:
        raise ValueError("Source changed. Recheck the digest before ingestion.")
    left, right = entry["span"]
    if not 0 <= left < right <= len(abstract):
        raise ValueError("Invalid locator")
    anchor = abstract[left:right]
    if abstract.count(anchor) != 1:
        raise ValueError(f"Unresolved passage {pmid}")
    start = abstract.index(anchor)
    rights = r.get("license", "unverified")
    excerpt = anchor if rights == "cc by" else None
    flags = screen["flags"]
    participant = participant_status(flags["participants"], abstract)
    relations = [
        {"source": a["source"], "id": a["id"], "type": a["type"]}
        for a in r.get("commentCorrectionList", {}).get("commentCorrection", [])
    ]
    alerts = [
        a
        for a in relations
        if re.search("erratum|correct|retract|concern", a["type"], re.IGNORECASE)
    ]
    if any("retract" in a["type"].lower() for a in alerts):
        raise ValueError("Retraction requires review")
    authors = [
        {"family": a["lastName"], "given": a.get("firstName", a.get("initials", ""))}
        if a.get("lastName")
        else {"literal": a.get("fullName", a.get("collectiveName", ""))}
        for a in r["authorList"]["author"]
    ]
    if not authors or any(not any(a.values()) for a in authors):
        raise ValueError("Missing author metadata")
    doi = r["doi"].lower()
    csl = {
        "id": doi,
        "type": "article-journal",
        "title": title,
        "DOI": doi,
        "PMID": pmid,
        "URL": "https://doi.org/" + doi,
        "container-title": r["journalInfo"]["journal"]["title"],
        "author": authors,
        "issued": {"date-parts": [[int(r["pubYear"])]]},
    }
    for field, v in [
        ("PMCID", r.get("pmcid")),
        ("volume", r["journalInfo"].get("volume")),
        ("issue", r["journalInfo"].get("issue")),
        ("page", r.get("pageInfo")),
    ]:
        if v:
            csl[field] = v
    provenance = {
        "source": "https://europepmc.org/article/MED/" + pmid,
        "abstract_sha256": sha(abstract),
        "scope": "Abstract and metadata",
        "review": "unreviewed",
        "attribution": "GPT-6.3 Astra assisted",
        "protocol": "IHP abstract review 1",
        "screen_model": screen["model"],
        "prompt": "v3",
        "screen_digest": screen["digest"],
        "participant_check": participant,
        "alerts": alerts,
        "relations": relations,
        "chemical_flag": flags["chemical"],
        "harm_flag": flags["harm"],
        "types": r["pubTypeList"]["pubType"],
        "source_revision": r.get("dateOfRevision"),
    }
    finding = {k: v for k, v in entry.items() if k not in {"span", "doi", "text_hash"}}
    finding["relationship"] = (
        "Related research only. No direct SL-100 evaluation established."
    )
    row = {
        "pmid": pmid,
        "doi": doi,
        "csl": csl,
        "finding": finding,
        "provenance": provenance,
        "excerpt": excerpt,
        "rights": rights,
        "locator": f"Normalized abstract [{start},{start + len(anchor)})",
    }
    row["fingerprint"] = sha(json.dumps(row, sort_keys=True))
    return row


def save(db, batch, rows):
    added = 0
    for row in rows:
        args = {**row, "batch": batch}
        db.execute(
            text(
                "INSERT INTO literature.study(pmid,doi,batch) VALUES(:pmid,:doi,:batch) ON CONFLICT (pmid) DO NOTHING"
            ),
            args,
        )
        prior = db.execute(
            text("SELECT doi,batch FROM literature.study WHERE pmid=:pmid FOR UPDATE"),
            args,
        ).one()
        if prior.doi != row["doi"] or prior.batch != batch:
            raise ValueError("Identifier or batch conflict")
        if db.scalar(
            text(
                "SELECT 1 FROM literature.digest WHERE pmid=:pmid AND fingerprint=:fingerprint"
            ),
            args,
        ):
            continue
        args["revision"] = db.scalar(
            text(
                "SELECT coalesce(max(revision),0)+1 FROM literature.digest WHERE pmid=:pmid"
            ),
            args,
        )
        for key in ("csl", "finding", "provenance"):
            args[key] = json.dumps(row[key])
        db.execute(
            text("""INSERT INTO literature.digest(pmid,revision,fingerprint,csl,finding,provenance)
          VALUES(:pmid,:revision,:fingerprint,CAST(:csl AS jsonb),CAST(:finding AS jsonb),CAST(:provenance AS jsonb))"""),
            args,
        )
        db.execute(
            text("""INSERT INTO literature.passage(pmid,revision,locator,excerpt,rights)
          VALUES(:pmid,:revision,:locator,:excerpt,:rights)"""),
            args,
        )
        added += 1
    return added


def load_batch(batch):
    records = sources()
    labels = json.loads(
        (ROOT / f"data/studies/batch{batch}.json").read_text(encoding="utf8")
    )
    if set(labels) != {str(i) for i in BATCHES[batch - 1]} or len(labels) != 10:
        raise ValueError("Wrong batch")
    result = []
    for key, entry in labels.items():
        screen = json.loads((CACHE / f"screen-v3-{key}.json").read_text())
        result.append(prepare(records[key], entry, screen))
    return result


if __name__ == "__main__":
    number = int(sys.argv[1])
    data = load_batch(number)
    with engine.begin() as connection:
        print("new revisions", save(connection, number, data))
        print("repeat", save(connection, number, data))
    print(
        "studies",
        len(data),
        "excerpts",
        sum(bool(d["excerpt"]) for d in data),
        "flags",
        [
            (d["pmid"], d["provenance"]["participant_check"])
            for d in data
            if d["provenance"]["participant_check"] != "not identified"
        ],
    )
