from contextlib import contextmanager
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import text

from services.api.db import engine, name
from services.api.main import app


def test_account_boundaries(monkeypatch):
    assert name == "ihp_test"
    with engine.connect() as db:
        assert db.scalar(text("select current_database()")) == "ihp_test"

        @contextmanager
        def scoped():
            with db.begin_nested():
                yield db

        monkeypatch.setattr(engine, "begin", scoped)
        client = TestClient(app)
        base = "/api/v1/workspace/"
        headers = {"origin": "http://127.0.0.1:8711", "x-ihp-request": "workspace"}

        def sign(handle, mode="register"):
            r = client.post(
                base + "auth/" + mode,
                json={"handle": handle, "password": "temporary-test-only"},
                headers=headers,
            )
            assert r.status_code == 200, r.text
            return {**headers, "x-ihp-session": r.json()["token"]}

        a = sign("alice")
        b = sign("other")

        def call(h, body=None):
            return client.post(base + "projects", headers=h, json=body)

        assert call(headers).status_code == 401
        data = {
            "id": str(uuid4()),
            "expected": 0,
            "draft": {
                "title": "first",
                "answers": [""] * 7,
                "refs": [],
                "action": "Created",
                "at": "client",
            },
        }
        assert call(a, data).status_code == 200
        assert call(b).json() == []
        assert call(a, data).status_code == 409
        data["expected"] = 1
        assert call(b, data).status_code == 409
        assert call(a, data).status_code == 200
        assert client.post(base + "logout", headers=a).status_code == 200
        assert call(a).status_code == 401
        a = sign("alice", "login")
        assert len(call(a).json()[0]["versions"]) == 2
        assert call(b, {**data, "expected": 2, "remove": True}).status_code == 409
        assert call(a, {**data, "expected": 2, "remove": True}).json() == []
        db.rollback()
