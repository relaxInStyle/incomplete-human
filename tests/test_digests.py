import json
from uuid import uuid4

import pytest
from sqlalchemy import text

from scripts.digest_studies import participant_status, prepare, save, sha
from scripts.study_screen import BATCHES, PROMPTS, ROOT
from services.api.db import engine, name


def test_manifest():
    ids = set()
    for batch in (1, 2):
        rows = json.loads(
            (ROOT / f"data/studies/batch{batch}.json").read_text(encoding="utf8")
        )
        assert {int(k) for k in rows} == set(BATCHES[batch - 1])
        ids.update(x["doi"] for x in rows.values())
    assert len(ids) == 20


def test_guard():
    assert participant_status("UM-HET3 mice", "UM-HET3 mice") == "rejected candidate"
    assert participant_status("patients", "mice") == "rejected candidate"
    assert participant_status("patients", "patients") == "requires human review"


def test_source_and_revisions():
    assert name == "ihp_test"
    key = uuid4().hex
    pmid = str(int(key[:7], 16))
    rec = {
        "id": pmid,
        "pmid": pmid,
        "source": "MED",
        "doi": "10.1234/" + key,
        "abstractText": "Example text",
        "title": "Test",
        "pubTypeList": {"pubType": []},
        "authorList": {"author": [{"lastName": "Example"}]},
        "journalInfo": {"journal": {"title": "Example"}},
        "pubYear": "2026",
    }
    e = {
        "doi": rec["doi"],
        "text_hash": sha("Example text"),
        "span": [0, 7],
        **{
            k: "example"
            for k in ("population", "method", "outcome", "finding", "limit", "result")
        },
    }
    flags = {
        "model": "test",
        "digest": sha(PROMPTS["v3"] + "\nARTICLE\nTest\nExample text"),
        "flags": {"participants": "", "chemical": False, "harm": False},
    }
    item = prepare(rec, e, flags)
    assert item["excerpt"] is None
    assert prepare({**rec, "license": "cc by"}, e, flags)["excerpt"] == "Example"
    for invalid in [
        {"isRetracted": "Y"},
        {"abstractText": "Changed"},
        {"doi": "10.0000/no"},
    ]:
        with pytest.raises(ValueError):
            prepare({**rec, **invalid}, e, flags)
    with engine.connect() as db:
        assert db.scalar(text("select current_database()")) == "ihp_test"
        assert save(db, 1, [item]) == 1
        assert save(db, 1, [item]) == 0
        assert save(db, 1, [prepare(rec, {**e, "limit": "new limitation"}, flags)]) == 1
        assert (
            db.scalar(
                text("SELECT revision FROM literature.current WHERE pmid=:p"),
                {"p": pmid},
            )
            == 2
        )
        db.rollback()
