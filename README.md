# Myth.exe

Myth.exe is a monster-collection and encounter game built using a microservices architecture. The application consists of four independently deployed backend microservices, an API Gateway, a graphical frontend, and separate PostgreSQL databases for each service.

The application is orchestrated using Docker Compose, allowing the services and their databases to be run together in a containerized environment.

---

## 1. Group Information

**Group name:** Myth.exe

| # | Full name | University email |
|---|---|---|
| 1 | Samitha Piumanga Michael | s.michael@studenti.unipi.it |
| 2 | Abhinav Das | a.das6@studenti.unipi.it |
| 3 | Sara Xxx | s.xxx10@studenti.unipi.it |
| 4 | Ebin Neelankavil Lenin | e.neelankavillenin@studenti.unipi.it |

---

## 2. Architecture

The application consists of four independently deployed microservices and an API Gateway:

- **User Service:** User registration, login, authentication and profiles.
- **Monster Service:** Monster catalogue and player collections.
- **Team Service:** Player teams and team validation.
- **Encounter Service:** Encounter resolution, battle results and encounter history.
- **API Gateway:** Central entry point that routes client requests to the appropriate microservice.

Each service owns a separate PostgreSQL database. Services communicate with one another through HTTP requests over the Docker network. Client requests to backend services are routed through the API Gateway.

### Architecture Diagram

![Myth.exe Architecture](docs/architecture/architecture.png)

### Service Overview

| Service | Port | Responsibility |
|---|---:|---|
| Frontend | 3000 | Game interface |
| API Gateway | 8000 | Central entry point and request routing |
| User Service | 8001 | User accounts, authentication and profiles |
| Monster Service | 8002 | Monster catalogue and collections |
| Team Service | 8003 | Player teams |
| Encounter Service | 8004 | Encounters, battle results and history |

### Database Overview

| Database | Host port | Database name | Database user |
|---|---:|---|---|
| User database | 5433 | `user_db` | `user_service` |
| Monster database | 5434 | `monster_db` | `monster_service` |
| Team database | 5435 | `team_db` | `team_service` |
| Encounter database | 5436 | `encounter_db` | `encounter_service` |

---

## 3. OpenAPI Specifications

The OpenAPI JSON specifications are available in the `docs/` directory:

- [User Service OpenAPI](docs/user-service-openapi.json)
- [Monster Service OpenAPI](docs/monster-service-openapi.json)
- [Team Service OpenAPI](docs/team-service-openapi.json)
- [Encounter Service OpenAPI](docs/encounter-service-openapi.json)

The API Gateway provides a centralized entry point for accessing the backend microservices.

### Interactive Swagger Documentation

FastAPI provides interactive Swagger UI for the API Gateway and individual services:

| Component | Swagger UI |
|---|---|
| API Gateway | http://localhost:8000/docs |
| User Service | http://localhost:8001/docs |
| Monster Service | http://localhost:8002/docs |
| Team Service | http://localhost:8003/docs |
| Encounter Service | http://localhost:8004/docs |

Clients should normally access backend functionality through the API Gateway on port `8000`.

---

## 4. Implementation Status

The following table summarizes the current implementation status.

| Functionality | Status |
|---|---|
| User registration | Implemented |
| User login and authentication | Implemented |
| User profile retrieval | Implemented |
| Profile image upload and persistence | Implemented |
| Monster catalogue | Implemented |
| Player monster collection | Implemented |
| Monster acquisition through encounters | Implemented |
| Team creation and management | Implemented |
| Team validation and monster limits | Implemented |
| Team replacement and removal | Implemented |
| Team power calculation | Implemented |
| Available encounter listing | Implemented |
| Encounter resolution | Implemented |
| Encounter result details | Implemented |
| Encounter history | Implemented |
| Player progress and statistics | Implemented |
| Battle result interface | Implemented |
| Graphical frontend | Implemented |
| API Gateway | Implemented |
| Docker Compose orchestration | Implemented |
| HTTPS configuration | Not implemented |

The application provides the main functionality for user management, monster collections, team management and encounter processing.

Players can register and authenticate, collect monsters, create teams, participate in encounters, view battle results and review their encounter history.

The API Gateway provides a centralized entry point for client requests and routes them to the appropriate backend microservice.

The application is actively under development, and additional improvements and features may be introduced.

---

## 5. Requirements

Install the following before running the project:

- Docker Desktop or Docker Engine with Docker Compose
- Git
- Python 3.13 or newer for local development and testing

---

## 6. Running the Application

### 6.1 Clone the Repository

```bash
git clone https://github.com/samithamichael98/monster-tamers.git
cd monster-tamers
```

### 6.2 Configure Environment Variables

Create a `.env` file in the project root. Configure the required variables using your local credentials.

```dotenv
POSTGRES_PASSWORD=your_postgres_password

USER_DB_PASSWORD=your_user_db_password
MONSTER_DB_PASSWORD=your_monster_db_password
TEAM_DB_PASSWORD=your_team_db_password
ENCOUNTER_DB_PASSWORD=your_encounter_db_password

JWT_SECRET_KEY=your_long_random_jwt_secret
```

Do not commit real database passwords or JWT secrets to GitHub.

### 6.3 Build and Start the Services

Build and start the application using Docker Compose:

```bash
docker compose up --build -d
```

Check the container status:

```bash
docker compose ps
```

View all service logs:

```bash
docker compose logs -f
```

View logs for an individual service:

```bash
docker compose logs -f user-service
```

To rebuild a specific service:

```bash
docker compose up -d --build user-service
```

### 6.4 Access the Application

| Component | URL |
|---|---|
| Frontend | http://localhost:3000 |
| API Gateway | http://localhost:8000 |
| API Gateway Swagger | http://localhost:8000/docs |
| User Service Swagger | http://localhost:8001/docs |
| Monster Service Swagger | http://localhost:8002/docs |
| Team Service Swagger | http://localhost:8003/docs |
| Encounter Service Swagger | http://localhost:8004/docs |

*The frontend URL is available when the frontend container is included in Docker Compose and its port is mapped to `3000`.*

### 6.5 Check Service Health

```bash
curl http://127.0.0.1:8001/health
curl http://127.0.0.1:8002/health
curl http://127.0.0.1:8003/health
curl http://127.0.0.1:8004/health
```

Each service should return a healthy response.

---

## 7. API Endpoints

The API Gateway acts as the centralized entry point for client requests. It forwards requests to the appropriate microservice.

The backend services also expose their own endpoints on their individual ports for development, testing and debugging.

For normal application usage, clients should communicate with the API Gateway on port `8000`.

For request parameters and response schemas, refer to the individual OpenAPI specifications and Swagger documentation.

### User Service — Port 8001

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Check service health |
| `POST` | `/register` | Register a user |
| `POST` | `/login` | Authenticate a user |
| `GET` | `/me` | Retrieve the authenticated user's profile |

### Monster Service — Port 8002

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Check service health |
| `GET` | `/monsters` | List all monsters |
| `GET` | `/monsters/{monster_id}` | Retrieve monster details |
| `GET` | `/players/{player_id}/collection` | Retrieve player collection |
| `POST` | `/players/{player_id}/collection` | Add a monster to a collection |

### Team Service — Port 8003

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Check service health |
| `POST` | `/players/{player_id}/teams` | Create a team |
| `GET` | `/players/{player_id}/teams` | List player teams |

### Encounter Service — Port 8004

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Check service health |
| `GET` | `/encounters/available` | List available encounters |
| `POST` | `/encounters` | Resolve an encounter |
| `GET` | `/players/{player_id}/encounters` | Retrieve encounter history |

For request parameters and response schemas, refer to the individual OpenAPI specifications.

---

## 8. Example API Request

The following example creates an encounter through the API Gateway using a player, three team monster IDs and a wild monster.

```bash
curl -X POST http://127.0.0.1:8000/api/encounters \
  -H "Content-Type: application/json" \
  -d '{
    "player_id": 1,
    "team_monster_ids": [1, 2, 3],
    "wild_monster_id": 4
  }'
```

The backend calculates encounter difficulty automatically and resolves the outcome using the implemented game rules. Difficulty is not supplied by the client.

---

## 9. Running Tests

The project includes automated tests for the microservices.

From the project root, create and activate a virtual environment:

```bash
python3 -m venv .venv
source .venv/bin/activate
```

Install dependencies:

```bash
python -m pip install -r requirements.txt
```

Run the complete test suite:

```bash
python -m pytest -v
```

The tests use isolated test databases and mock service interactions where appropriate. Required environment variables must be configured for service imports.

---

## 10. Stopping the Application

Stop containers while preserving database data:

```bash
docker compose down
```

To stop containers and permanently delete database volumes:

```bash
docker compose down -v
```

Use the second command only when you intentionally want to reset all local database data.

---

## 11. Troubleshooting

### Containers Are Not Healthy

Check the service status and logs:

```bash
docker compose ps
docker compose logs --tail=100 user-db user-service
```

Make sure `.env` exists and contains all required variables.

### Password Authentication Failed

PostgreSQL stores credentials in its persistent volume. If the password in `.env` was changed after a database volume was created, the existing database may still use the old password.

Restore the original password or intentionally recreate the local database volumes:

```bash
docker compose down -v
docker compose up --build -d
```

### Port Already in Use

Stop the process using the port, or change the host-side port mapping in `docker-compose.yml`.

Do not change the container ports used for service-to-service communication.

### API Gateway Cannot Reach a Service

Check that all backend containers are running:

```bash
docker compose ps
```

Check the Gateway logs:

```bash
docker compose logs -f gateway
```

Make sure the backend services are running and their service names and ports are correctly configured in the Docker Compose network.

---

## 12. Additional Information

- The application uses a microservices architecture.
- Each microservice owns its own PostgreSQL database.
- Docker Compose manages the backend services and databases.
- The API Gateway provides a centralized entry point for backend requests.
- Service-to-service communication uses HTTP over the Docker network.
- The graphical frontend provides the player interface for interacting with the game.
- The project is under active development, and additional features and improvements may be introduced.

This repository represents the current development state of Myth.exe for the second optional submission. The implementation status is documented to support review and feedback.