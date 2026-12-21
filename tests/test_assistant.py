import io
import json
from urllib.error import HTTPError

import pytest
from fastapi.testclient import TestClient

from services.api import assistant
from services.api.main import app

client = TestClient(app)
url = "/api/v1/assistant"
headers = {"origin": "http://127.0.0.1:8711", "x-ihp-request": "draft"}
secret = "fake-secret-ihp"
cloud = {**headers, "x-ihp-key": secret}


@pytest.mark.parametrize("provider", ["anthropic", "openrouter", "ollama"])
def test_routing(provider, monkeypatch):
    def fake(req, timeout):
        assert req.full_url == assistant.ENDPOINTS[provider]
        assert secret not in req.data.decode()
        auth = {k.lower(): v for k, v in req.header_items()}
        if provider == "anthropic":
            assert auth["x-api-key"] == secret
            result = {"content": [{"type": "text", "text": "draft"}]}
        else:
            assert auth.get("authorization") == (
                "Bearer " + secret if provider == "openrouter" else None
            )
            result = {"choices": [{"message": {"content": "draft"}}]}
        return io.BytesIO(json.dumps(result).encode())

    class Fake:
        open = staticmethod(fake)

    monkeypatch.setattr(assistant, "build_opener", lambda *args: Fake())
    response = client.post(
        url,
        headers=headers if provider == "ollama" else cloud,
        json={"provider": provider, "model": "qwen2.5:3b", "prompt": "test"},
    )
    assert response.json()["reply"] == "draft"
    assert response.headers["cache-control"] == "no-store"


def test_rejected_requests():
    body = {"provider": "ollama", "model": "qwen2.5:3b", "prompt": "test"}
    for h, p in [
        ({}, body),
        ({**headers, "origin": "https://example.org"}, body),
        (cloud, body),
        (headers, {**body, "provider": "anthropic"}),
        (cloud, {**body, "provider": "unknown"}),
        (headers, {**body, "key": secret}),
        (headers, {**body, "model": "remote:cloud"}),
    ]:
        r = client.post(url, headers=h, json=p)
        assert r.status_code in {400, 403}
        assert secret not in r.text


def test_sanitized_failure(monkeypatch):
    class Fake:
        def open(self, req, timeout):
            raise HTTPError(req.full_url, 401, secret, {}, None)

    monkeypatch.setattr(assistant, "build_opener", lambda *args: Fake())
    r = client.post(
        url,
        headers=cloud,
        json={"provider": "anthropic", "model": "example", "prompt": "test"},
    )
    assert r.status_code == 502
    assert secret not in r.text
