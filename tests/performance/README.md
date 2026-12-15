# Locust performance test

`locustfile.py` targets **only the HTTPS API Gateway** (`https://localhost:8000`) and exercises catalogue browsing, collection reads, available encounters, team creation, encounter resolution, history and aggregated progress.

## Prerequisites

- Start the backend with `docker compose up -d --build`.
- Install the pinned project dependencies from the repository root: `pip install -r requirements.txt`. The project pins Locust to `2.48.0`.
- Create/use a dedicated test account with an initial collection containing monsters 1, 2 and 3.
- Trust the local Gateway certificate for Python Requests. For mkcert, set `LOCUST_CA_CERT` to the local `rootCA.pem` path. Do not set `LOCUST_CA_CERT` to the private CA key.

## Run

macOS/Linux:

```bash
export LOCUST_USERNAME='your_test_username'
export LOCUST_PASSWORD='your_test_password'
export LOCUST_HOST='https://localhost:8000'
export LOCUST_CA_CERT="$(mkcert -CAROOT)/rootCA.pem"
locust -f tests/performance/locustfile.py
```

Open the Locust web UI at `http://localhost:8089`, choose the number of users and spawn rate, and start the test. For a headless run:

```bash
locust -f tests/performance/locustfile.py \
  --headless -u 10 -r 2 -t 2m \
  --host https://localhost:8000 \
  --csv tests/performance/results/mythexe
```

Create `tests/performance/results/` before running if using CSV output. Keep generated result files/screenshots as evidence, but do not commit credentials.

## Workload and interpretation

Tasks are weighted to mix read-heavy catalogue/collection/available-encounter/progress/history requests with writes for team creation and encounter resolution. Login and profile lookup occur once per simulated user at startup. Each simulated user uses the dedicated test account configured through environment variables; run against a test database because encounters and teams are persisted.

Record the test date, machine, Docker resource allocation, user count, spawn rate, duration, request count, median/95th percentile latency, failure rate and any bottleneck observed in the final report. Do not claim performance targets were met until an actual run has been completed and its results reviewed.
