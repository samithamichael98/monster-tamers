import httpx

from fastapi.testclient import TestClient
from gateway.main import app


client = TestClient(app)


def test_gateway_health():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "healthy",
        "service": "api-gateway",
    }


def test_gateway_forwards_monster_request(monkeypatch):
    captured = {}

    class FakeResponse:
        status_code = 201
        content = b'{"message":"monster created"}'
        headers = {"content-type": "application/json"}

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

        async def request(self, method, url, headers, content):
            captured["method"] = method
            captured["url"] = url
            captured["headers"] = headers
            captured["content"] = content
            return FakeResponse()

    monkeypatch.setattr(
        "gateway.main.httpx.AsyncClient",
        FakeAsyncClient,
    )

    response = client.post(
        "/api/monsters?limit=5",
        json={"name": "Flameling"},
        headers={"Authorization": "Bearer test-token"},
    )

    assert response.status_code == 201
    assert response.json() == {"message": "monster created"}

    assert captured["method"] == "POST"
    assert captured["url"] == "https://monster-service:8002/monsters?limit=5"
    assert captured["headers"]["authorization"] == "Bearer test-token"
    assert b"Flameling" in captured["content"]


def test_gateway_preserves_upstream_error(monkeypatch):
    class FakeResponse:
        status_code = 401
        content = b'{"detail":"Not authenticated"}'
        headers = {"content-type": "application/json"}

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

        async def request(self, *args, **kwargs):
            return FakeResponse()

    monkeypatch.setattr(
        "gateway.main.httpx.AsyncClient",
        FakeAsyncClient,
    )

    response = client.get("/api/encounters")

    assert response.status_code == 401
    assert response.json() == {"detail": "Not authenticated"}


def test_gateway_returns_502_when_service_unavailable(monkeypatch):
    class FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

        async def request(self, *args, **kwargs):
            raise httpx.ConnectError("Connection failed")

    monkeypatch.setattr(
        "gateway.main.httpx.AsyncClient",
        FakeAsyncClient,
    )

    response = client.get("/api/encounters")

    assert response.status_code == 502
    assert response.json() == {
        "detail": "Encounters service unavailable"
    }


def test_gateway_rejects_unsupported_image_type():
    response = client.get("/static/monsters/test.svg")

    assert response.status_code == 400
    assert response.json() == {"detail": "Unsupported image type"}


def test_gateway_rejects_path_traversal_filename():
    response = client.get("/static/monsters/..evil.png")

    assert response.status_code == 400
    assert response.json() == {"detail": "Invalid image filename"}
