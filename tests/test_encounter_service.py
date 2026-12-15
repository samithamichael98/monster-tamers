import pytest
import jwt
import httpx

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from services.encounter_service.main import app
from services.encounter_service.database import Base, get_db
from services.encounter_service.security import SECRET_KEY
import services.encounter_service.main as encounter_main


@pytest.fixture
def client(monkeypatch):
    # Create an isolated SQLite database for each test
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine,
    )

    Base.metadata.create_all(bind=test_engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    # Fake monster catalogue
    monsters = [
        {"id": 1, "name": "Flameling", "type": "Fire", "attack": 80, "defense": 70},
        {"id": 2, "name": "Aquaris", "type": "Water", "attack": 100, "defense": 100},
        {"id": 3, "name": "Stonehorn", "type": "Earth", "attack": 100, "defense": 100},
        {"id": 4, "name": "Shadowling", "type": "Shadow", "attack": 20, "defense": 20},
        {"id": 5, "name": "Leafiris", "type": "Nature", "attack": 30, "defense": 30},
        {"id": 6, "name": "Frostcore", "type": "Ice", "attack": 25, "defense": 25},
        {"id": 7, "name": "Lumira", "type": "Light", "attack": 35, "defense": 35},
        {"id": 8, "name": "Electric", "type": "Electric", "attack": 40, "defense": 40},
        {"id": 9, "name": "Wind", "type": "Wind", "attack": 45, "defense": 45},
        {"id": 10, "name": "Nature", "type": "Nature", "attack": 50, "defense": 50},
    ]

    class FakeResponse:
        def __init__(self, data, status_code=200):
            self._data = data
            self.status_code = status_code

        def json(self):
            return self._data

        def raise_for_status(self):
            if self.status_code >= 400:
                raise httpx.HTTPStatusError(
                    f"HTTP error: {self.status_code}",
                    request=httpx.Request("GET", "http://test"),
                    response=httpx.Response(self.status_code),
                )

    # Mock GET requests to other services
    def fake_get(url, timeout=5.0):
        if url.endswith("/monsters"):
            return FakeResponse(monsters)

        if "/players/1/collection" in url:
            return FakeResponse(monsters)

        if "/players/2/collection" in url:
            return FakeResponse(monsters)

        return FakeResponse({}, status_code=404)

    # Mock reward delivery and record requests
    reward_requests = []

    def fake_post(url, json=None, headers=None, timeout=5.0):
        reward_requests.append({
            "url": url,
            "json": json,
            "headers": headers,
        })

        return FakeResponse(
            {"message": "Monster acquired successfully"},
            status_code=201,
        )

    monkeypatch.setattr(encounter_main.httpx, "get", fake_get)
    monkeypatch.setattr(encounter_main.httpx, "post", fake_post)

    # Create a valid JWT for test player 1
    token = jwt.encode(
        {"sub": "1"},
        SECRET_KEY,
        algorithm="HS256",
    )

    with TestClient(
        app,
        headers={"Authorization": f"Bearer {token}"},
    ) as test_client:
        test_client.reward_requests = reward_requests
        yield test_client

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()


def test_health_check(client):
    response = client.get("/health")

    assert response.status_code == 200


def test_failed_encounter_default_difficulty(client):
    response = client.post(
        "/encounters",
        json={
            "team_monster_ids": [4, 5, 6],
            "wild_monster_id": 1,
        },
    )
    assert len(client.reward_requests) == 0
    assert response.status_code == 201

    data = response.json()

    assert data["outcome"] == "FAILURE"
    assert data["difficulty"] == 450
    assert data["reward_status"] == "NOT_APPLICABLE"


def test_successful_encounter_high_difficulty(client):
    response = client.post(
        "/encounters",
        json={
            "team_monster_ids": [1, 2, 3],
            "wild_monster_id": 4,
        },
    )
    assert len(client.reward_requests) == 1
    assert response.status_code == 201

    data = response.json()

    assert data["outcome"] == "SUCCESS"
    assert data["reward_status"] == "DELIVERED"


def test_unowned_monster_in_team(client):
    response = client.post(
        "/encounters",
        json={
            "team_monster_ids": [1, 2, 99],
            "wild_monster_id": 1,
        },
    )

    assert response.status_code in (400, 403, 404)


def test_invalid_encounter_boundary(client):
    # A team must contain exactly three monsters
    response = client.post(
        "/encounters",
        json={
            "team_monster_ids": [1, 2],
            "wild_monster_id": 1,
        },
    )

    assert response.status_code == 422


def test_encounter_history(client):
    create_response = client.post(
        "/encounters",
        json={
            "team_monster_ids": [1, 2, 3],
            "wild_monster_id": 4,
        },
    )

    assert create_response.status_code == 201

    history_response = client.get("/players/1/encounters")

    assert history_response.status_code == 200

    history = history_response.json()

    assert len(history) >= 1
    assert history[0]["player_id"] == 1


def test_get_available_encounters(client):
    response = client.get("/encounters/available")

    assert response.status_code == 200

    encounters = response.json()

    assert len(encounters) == 10
    assert encounters[0]["monster_name"] == "Flameling"
    assert encounters[0]["difficulty"] == 150


def test_get_single_encounter(client):
    create_response = client.post(
        "/encounters",
        json={
            "team_monster_ids": [1, 2, 3],
            "wild_monster_id": 1,
        },
    )

    assert create_response.status_code == 201

    encounter_id = create_response.json()["id"]

    response = client.get(f"/encounters/{encounter_id}")

    assert response.status_code == 200

    data = response.json()

    assert data["id"] == encounter_id
    assert data["player_id"] == 1


def test_get_nonexistent_encounter(client):
    response = client.get("/encounters/999")

    assert response.status_code == 404


def test_encounter_history_other_player_forbidden(client):
    response = client.get("/players/2/encounters")

    assert response.status_code == 403