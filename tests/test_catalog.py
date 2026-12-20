import json
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from services.api.db import engine, name
from services.api.ingest import FILE, load, uid
from services.api.main import app

client = TestClient(app)
raw = FILE.read_bytes()


@pytest.fixture(autouse=True)
def isolated(monkeypatch):
    if name != "ihp_test":
        pytest.fail("Integration tests require ihp_test")
    with engine.connect() as conn:
        assert conn.scalar(text("select current_database()")) == "ihp_test"
        # The test database must be migrated and empty. Roll back every test.
        assert conn.scalar(text("select count(*) from catalog.release")) == 0
        from contextlib import contextmanager

        @contextmanager
        def savepoint():
            with conn.begin_nested():
                yield conn

        monkeypatch.setattr(engine, "begin", savepoint)
        yield conn
        conn.rollback()


def test_import_and_rollback(isolated):
    assert load(raw, True)["entities"] == 5
    assert isolated.scalar(text("select count(*) from ops.ingest_run")) == 0
    broken = json.loads(raw)
    broken["entities"][2]["scene"] = "cell"
    with pytest.raises(IntegrityError):
        load(json.dumps(broken).encode())
    assert isolated.scalar(text("select count(*) from catalog.source")) == 0
    assert load(raw)["result"] == "imported"
    assert load(raw)["result"] == "unchanged"
    with pytest.raises(ValueError):
        load(raw + b" ")
    assert isolated.scalar(text("select count(*) from bio.entity")) == 5
    assert isolated.scalar(text("select count(*) from evidence.version")) == 6


def test_quarantine(isolated):
    broken = json.loads(raw)
    broken["entities"][0]["unit"] = "invented"
    with pytest.raises(ValidationError):
        load(json.dumps(broken).encode())
    assert isolated.scalar(text("select count(*) from ops.rejected")) == 1
    assert isolated.scalar(text("select count(*) from bio.entity")) == 0


def test_dependency_cycle(isolated):
    load(raw)
    for a, b in [
        ("GO:0005634", "CL:0000057"),
        ("GO:0005739", "GO:0005634"),
        ("GO:0005634", "GO:0005739"),
    ]:
        isolated.execute(
            text("insert into evidence.dependency values(:a,1,:b,1)"),
            {"a": uid("claim/" + a), "b": uid("claim/" + b)},
        )
    assert (
        isolated.scalar(text("select count(*) from evidence.visible where flagged"))
        == 3
    )


def test_visibility(isolated):
    load(raw)
    isolated.execute(text("update catalog.release set visibility='restricted'"))
    for relation in ["bio.entity", "evidence.visible"]:
        assert isolated.scalar(text(f"select count(*) from {relation}")) == (
            5 if relation == "bio.entity" else 0
        )
    assert isolated.scalar(text("select count(*) from evidence.visible")) == 0


def test_api(isolated):
    load(raw)

    def get(path):
        return client.get("/api/v1/" + path)

    assert get("health").json()["ready"]
    assert get("entities?limit=0").status_code == 422
    assert get("entities/" + str(uuid4())).status_code == 404
    assert get("entities?q=%27").json()["items"] == []
    page = get("entities?limit=2").json()
    more = get("entities?cursor=" + page["next_cursor"]).json()
    assert len({x["id"] for x in page["items"] + more["items"]}) == 5
    first = get("entities?q=CL:0000057").json()["items"][0]
    detail = get("entities/" + first["id"]).json()
    assert detail["reference"]["label"] == "fibroblast"
    assert detail["questions"] == get("questions").json()
    latest, old = detail["history"]
    assert latest["revision"] == 2 and not latest["flagged"] and old["flagged"]
    assert get("assertions/" + latest["assertion"] + "?version=1").json() == old
    assert get("evidence/" + old["record"]).json() == old
    assert get("sources").json()[0]["checksum"] == latest["checksum"]
    with engine.begin() as conn:
        conn.execute(text("update catalog.release set visibility='restricted'"))
    for path in [
        "entities/" + first["id"],
        "assertions/" + latest["assertion"],
        "evidence/" + old["record"],
    ]:
        assert get(path).status_code == 404
    assert (
        get("questions").json()
        == get("sources").json()
        == get("entities").json()["items"]
        == []
    )


def test_local_clocks(isolated, monkeypatch):
    from services.api.clocks import ingest

    monkeypatch.delenv("IHP_LOCAL_CLOCKS", raising=False)
    url = "/api/v1/clocks"
    assert client.get(url).status_code == 404
    payload = {
        "files": {
            "clock_descriptions.parquet": "aa" * 32,
            "unified_aging_clocks.parquet": "bb" * 32,
        },
        "entries": [
            {
                "name": "Synthetic",
                "description": "Test only",
                "modality": "example",
                "model_modality": "example",
                "year": 2020,
                "reported": 3,
                "indexed": 2,
                "intercepts": 1,
                "row_count": 3,
                "citation": "Fixture",
                "doi": "Unavailable",
            }
        ],
    }
    assert ingest(payload, 1)[0] == "imported"
    assert ingest(payload, 1)[0] == "unchanged"
    assert client.get(url).status_code == 404
    monkeypatch.setenv("IHP_LOCAL_CLOCKS", "1")
    assert client.get(url).json()["entries"] == payload["entries"]
    payload["entries"][0]["year"] = 2021
    assert ingest(payload, 1)[0] == "imported"
    assert isolated.scalar(text("select count(*) from clocks.snapshot")) == 2
    assert client.get(url).json()["entries"] == payload["entries"]
    with pytest.raises(ValueError):
        ingest({**payload, "entries": payload["entries"] * 2}, 2)
