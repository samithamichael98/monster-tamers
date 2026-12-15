"""Locust workload for Myth.exe.

Targets only the HTTPS API Gateway. Configure LOCUST_USERNAME and
LOCUST_PASSWORD for a dedicated test account before starting the run.
"""
import os
from locust import HttpUser, between, task


class MythExeGatewayUser(HttpUser):
    wait_time = between(1, 3)
    host = os.getenv("LOCUST_HOST", "https://localhost:8000")

    def on_start(self):
        ca_bundle = os.getenv("LOCUST_CA_CERT")
        if ca_bundle:
            self.client.verify = ca_bundle

        username = os.getenv("LOCUST_USERNAME")
        password = os.getenv("LOCUST_PASSWORD")
        if not username or not password:
            raise RuntimeError(
                "Set LOCUST_USERNAME and LOCUST_PASSWORD for a dedicated test account."
            )

        with self.client.post(
            "/api/users/login",
            json={"username": username, "password": password},
            name="POST /api/users/login",
            catch_response=True,
        ) as response:
            if response.status_code != 200:
                response.failure(f"Login failed: HTTP {response.status_code}")
                return
            self.token = response.json().get("access_token")
            if not self.token:
                response.failure("Login response did not contain access_token")
                return
            response.success()

        self.headers = {"Authorization": f"Bearer {self.token}"}
        with self.client.get(
            "/api/users/me",
            headers=self.headers,
            name="GET /api/users/me",
            catch_response=True,
        ) as response:
            if response.status_code != 200:
                response.failure(f"Could not retrieve profile: HTTP {response.status_code}")
                return
            self.player_id = response.json().get("id")
            if not self.player_id:
                response.failure("Profile response did not contain player id")
                return
            response.success()

    @task(4)
    def browse_monsters(self):
        self.client.get("/api/monsters", name="GET /api/monsters")

    @task(3)
    def view_collection(self):
        if hasattr(self, "player_id"):
            self.client.get(
                f"/api/monsters/players/{self.player_id}/collection",
                headers=self.headers,
                name="GET /api/monsters/players/{player_id}/collection",
            )

    @task(3)
    def browse_encounters(self):
        self.client.get("/api/encounters/available", name="GET /api/encounters/available")

    @task(2)
    def view_progress(self):
        if hasattr(self, "player_id"):
            with self.client.get(
                "/api/users/me/progress",
                headers=self.headers,
                name="GET /api/users/me/progress",
                catch_response=True,
            ) as response:
                if response.status_code != 200:
                    response.failure(
                        f"HTTP {response.status_code}: {response.text}"
                    )
                else:
                    response.success()
                

    @task(2)
    def resolve_encounter(self):
        if hasattr(self, "player_id"):
            with self.client.post(
                "/api/encounters",
                json={
                    "team_monster_ids": [1, 2, 3],
                    "wild_monster_id": 3
                },
                headers=self.headers,
                name="POST /api/encounters",
                catch_response=True,
            ) as response:
                if response.status_code not in (200, 201):
                    response.failure(
                        f"HTTP {response.status_code}: {response.text}"
                    )
                else:
                    response.success()

    @task(2)
    def view_history(self):
        if hasattr(self, "player_id"):
            self.client.get(
                f"/api/players/{self.player_id}/encounters",
                headers=self.headers,
                name="GET /api/players/{player_id}/encounters",
            )
