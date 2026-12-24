"""Build an offline exhibit from an explicit public file list. No dependencies."""

import json
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
DEST = HERE / "dist"
CLAIMS = "data/registry/claims.json"
NOTICES = [
    "RIGHTS.md",
    "LICENSE",
    "DATA_LICENSE.md",
    "COMMERCIAL_RECIPROCITY.md",
    "PRIVACY_POLICY.md",
]


def build():
    raw = (ROOT / CLAIMS).read_text(encoding="utf8")
    records = json.loads(raw)
    for key, record in records.items():
        if (
            record["id"] != key
            or record["schema"] != "ihp.claim.v1"
            or not re.fullmatch(r"[a-z0-9-]+", key)
            or not re.fullmatch(r"[0-9]+", record["pmid"])
            or record["pubmed"]
            != "https://pubmed.ncbi.nlm.nih.gov/" + record["pmid"] + "/"
            or any(link["id"] not in records for link in record["links"])
        ):
            raise ValueError(key)
    if re.search(
        r"(?i)IHP-private|127\.0\.0\.1|localhost|api[_-]?key|password|file://|[a-z]:\\\\",
        raw,
    ):
        raise ValueError("Unexpected private reference")
    template = (HERE / "index.template.html").read_text(encoding="utf8")
    if template.count("/*RECORDS*/") != 1:
        raise ValueError("Missing record placeholder")
    html = template.replace("/*RECORDS*/", raw.replace("<", "\\u003c"))
    DEST.mkdir(exist_ok=True)
    (DEST / "index.html").write_text(html, encoding="utf8")
    notices = [n for n in NOTICES if (ROOT / n).is_file()]
    for name in notices:
        (DEST / name).write_bytes((ROOT / name).read_bytes())
    with ZipFile(DEST / "source.zip", "w", ZIP_DEFLATED) as z:
        for name in [
            *notices,
            CLAIMS,
            "public-demo/build.py",
            "public-demo/index.template.html",
            "public-demo/README.md",
        ]:
            z.write(ROOT / name, name)
    with ZipFile(DEST / "IHP-demo.zip", "w", ZIP_DEFLATED) as z:
        for name in ["index.html", "source.zip", *notices]:
            z.write(DEST / name, name)
    print(
        len(records),
        "observations from",
        len({c["pmid"] for c in records.values()}),
        "papers",
    )


if __name__ == "__main__":
    build()
