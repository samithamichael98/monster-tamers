<div align="center">

# 🐉 Myth.exe

### Build your team. Enter the arena. Become a legend.

*A monster-collection and battle game powered by a microservices architecture.*

[Architecture](#-architecture) · [Getting Started](#-getting-started) · [API Reference](#-api-endpoints) · [Testing](#-running-tests) · [Security](#-security-considerations)

</div>

---

## 🎮 Project Overview

**Myth.exe** is a monster-collection and encounter game. Players can register, collect monsters, build teams, challenge encounters, earn monster rewards, and track their progress.

The platform is built from **four independently deployed backend microservices**, an **API Gateway**, a graphical frontend, and **separate PostgreSQL databases** owned by each service. Docker Compose orchestrates the application for local development.

### ✨ Key Features

- 👤 Player registration, login, profiles, and progress tracking
- 🐲 Monster catalogue, starter collection, and monster rewards
- 🛡️ Team creation, validation, and power calculation
- ⚔️ Encounter resolution, battle history, and reward retries
- 🔐 JWT-based authentication and HTTPS communication
- 🧪 Automated tests and Bruno/Postman API collections

### 🧰 Technology Stack

| Layer | Technologies |
| --- | --- |
| Backend | Python · FastAPI |
| Data | PostgreSQL · SQLAlchemy |
| Frontend | HTML · CSS · JavaScript · Nginx |
| Infrastructure | Docker · Docker Compose |
| API & Testing | OpenAPI · Swagger UI · pytest · Bruno/Postman · Locust |

---

## 📚 Table of Contents

- [Group Information](#1-group-information)
- [Architecture](#-architecture)
- [OpenAPI Specifications](#3-openapi-specifications)
- [Implementation Status](#4-implementation-status)
- [Requirements and HTTPS Certificates](#5-requirements)
- [Running the Application](#-getting-started)
- [API Endpoints](#-api-endpoints)
- [Complete Game Loop](#8-complete-game-loop-through-the-api-gateway)
- [Monster Catalogue](#9-monster-catalogue-initialization)
- [Running Tests](#-running-tests)
- [Stopping the Application](#11-stopping-the-application)
- [Troubleshooting](#12-troubleshooting)
- [Security Considerations](#-security-considerations)
- [Additional Information](#14-additional-information)

---

------------------------------------------------------------------------

## 1. Group Information

**Group name:** Myth.exe

  \#   Full name                  University email
  ---- -------------------------- --------------------------------------
  1    Samitha Piumanga Michael   s.michael@studenti.unipi.it
  2    Abhinav Das                a.das6@studenti.unipi.it
  3    Sara Xxx                   s.xxx10@studenti.unipi.it
  4    Ebin Neelankavil Lenin     e.neelankavillenin@studenti.unipi.it

------------------------------------------------------------------------

## 🏗️ Architecture

The application consists of four independently deployed microservices
and an API Gateway.

### Microservices

-   **User Service:** User registration, login, authentication, profiles
    and player progress.
-   **Monster Service:** Monster catalogue, starter monsters and player
    collections.
-   **Team Service:** Team creation, validation, replacement, removal
    and team power calculation.
-   **Encounter Service:** Encounter resolution, battle results,
    encounter history and monster reward processing.
-   **API Gateway:** Central entry point for client requests and routing
    to backend services.

Each microservice owns its own PostgreSQL database. Services communicate
through HTTP requests over the Docker network. Client requests are
normally routed through the API Gateway.

### Architecture Diagram

![Myth.exe Architecture](docs/architecture/architecture.png)

### Service Overview

| Component | Port | Responsibility |
| --- | ---: | --- |
| Frontend | `3000` | Graphical game interface |
| API Gateway | `8000` | Central entry point and request routing |
| User Service | `8001` | User accounts, authentication and profiles |
| Monster Service | `8002` | Monster catalogue and player collections |
| Team Service | `8003` | Player teams |
| Encounter Service | `8004` | Encounters, battle results and history |

### Database Overview

| Database | Host port | Database name | Database user |
| --- | ---: | --- | --- |
| User Database | `5433` | `user_db` | `user_service` |
| Monster Database | `5434` | `monster_db` | `monster_service` |
| Team Database | `5435` | `team_db` | `team_service` |
| Encounter Database | `5436` | `encounter_db` | `encounter_service` |

Each service accesses and manages its own database.

------------------------------------------------------------------------

## 3. OpenAPI Specifications

The OpenAPI JSON specifications are available in the `docs/` directory:

-   [API Gateway OpenAPI](docs/api-gateway-openapi.json)
-   [User Service OpenAPI](docs/user-service-openapi.json)
-   [Monster Service OpenAPI](docs/monster-service-openapi.json)
-   [Team Service OpenAPI](docs/team-service-openapi.json)
-   [Encounter Service OpenAPI](docs/encounter-service-openapi.json)

### Interactive Swagger Documentation

FastAPI provides interactive Swagger UI for the API Gateway and
individual services.

| Component | Swagger UI |
| --- | --- |
| API Gateway | <https://localhost:8000/docs> |
| User Service | <https://localhost:8001/docs> |
| Monster Service | <https://localhost:8002/docs> |
| Team Service | <https://localhost:8003/docs> |
| Encounter Service | <https://localhost:8004/docs> |

Clients should normally access backend functionality through the HTTPS
API Gateway on port `8000`. The frontend uses `https://localhost:8000`
for API requests.

------------------------------------------------------------------------

## 4. Implementation Status

  Functionality                                Status
  -------------------------------------------- -------------
  User registration                            Implemented
  User login and authentication                Implemented
  User profile retrieval                       Implemented
  Profile image upload and persistence         Implemented
  Monster catalogue                            Implemented
  Automatic monster catalogue initialization   Implemented
  Player monster collection                    Implemented
  Starter monster assignment                   Implemented
  Starter collection retry                     Implemented
  Monster acquisition through encounters       Implemented
  Team creation and management                 Implemented
  Team validation and monster limits           Implemented
  Team replacement and removal                 Implemented
  Team power calculation                       Implemented
  Available encounter listing                  Implemented
  Encounter resolution                         Implemented
  Encounter result details                     Implemented
  Encounter history                            Implemented
  Player progress and statistics               Implemented
  Monster reward delivery                      Implemented
  Pending reward retry mechanism               Implemented
  Automatic pending reward recovery on login   Implemented
  Battle result interface                      Implemented
  Graphical frontend                           Implemented
  API Gateway                                  Implemented
  Docker Compose orchestration                 Implemented
  HTTPS configuration                          Implemented

The application provides the main functionality for user management,
monster collections, team management, encounter processing and player
progress.

Players can register and authenticate, collect monsters, create teams,
participate in encounters, view battle results, receive monster rewards
and review their encounter history.

------------------------------------------------------------------------

## 5. Requirements

Install the following before running the project:

-   Docker Desktop or Docker Engine with Docker Compose
-   Git
-   Python 3.14 or newer for local development and testing
-   `mkcert` for generating a locally trusted development certificate
    for the API Gateway

### HTTPS Development Certificate (macOS, Windows and Linux)

The frontend communicates with the API Gateway over HTTPS. Every developer
must generate and trust a local development CA and Gateway certificate on
their own computer. The steps below use `mkcert`, which supports macOS,
Windows and common Linux distributions.

**Important:** Do not copy another developer's CA private key or Gateway
private key. The CA private key (`rootCA-key.pem`) must never be shared.

#### 1. Install mkcert

Choose the instructions for your operating system.

**macOS (Homebrew)**

```bash
brew install mkcert
# Optional: install NSS support if you use Firefox
brew install nss
```

**Windows (Chocolatey)**

Run PowerShell as Administrator:

```powershell
choco install mkcert
```

Alternatively, install with Scoop:

```powershell
scoop bucket add extras
scoop install mkcert
```

If certificate installation fails because of permissions, run the terminal
with Administrator privileges.

**Linux**

First install the NSS tools required by `mkcert`:

```bash
# Debian / Ubuntu
sudo apt install libnss3-tools

# Fedora / RHEL / CentOS
sudo dnf install nss-tools

# Arch Linux
sudo pacman -S nss

# openSUSE
sudo zypper install mozilla-nss-tools
```

Then install `mkcert` using your distribution's package manager, Homebrew on
Linux, or a pre-built binary from the official releases:

- https://github.com/FiloSottile/mkcert/releases

For example, on distributions where the package is available:

```bash
sudo apt install mkcert
```

#### 2. Install and trust your local development CA

Run this command on your own computer (not inside a Docker container):

```bash
mkcert -install
```

This creates a local CA and adds it to the supported system trust store.
If you use Firefox on macOS or Linux, install NSS support as described above
and restart Firefox after the CA is installed.

#### 3. Generate the Gateway certificate

Run the command from the project root. It creates a certificate valid for
both `localhost` and `127.0.0.1`, using the paths expected by the Gateway.

**macOS and Linux (Bash / Zsh)**

```bash
mkdir -p gateway/certs
mkcert \
  -cert-file gateway/certs/gateway.crt \
  -key-file gateway/certs/gateway.key \
  localhost 127.0.0.1
```

**Windows (PowerShell)**

```powershell
New-Item -ItemType Directory -Force gateway/certs | Out-Null
mkcert -cert-file gateway/certs/gateway.crt -key-file gateway/certs/gateway.key localhost 127.0.0.1
```

#### 4. (Optional) Verify the generated certificate

If OpenSSL is installed, verify that the Gateway certificate chains to your
local `mkcert` CA.

**macOS and Linux**

```bash
openssl verify \
  -CAfile "$(mkcert -CAROOT)/rootCA.pem" \
  gateway/certs/gateway.crt
```

**Windows (PowerShell)**

```powershell
$caroot = mkcert -CAROOT
openssl verify -CAfile "$caroot/rootCA.pem" gateway/certs/gateway.crt
```

Expected result:

```text
gateway/certs/gateway.crt: OK
```

#### 5. Start the application

After generating the certificate, build and start the application:

```bash
docker compose up -d --build
```

Each developer must repeat the CA installation and certificate-generation
steps on their own computer. The generated Gateway certificate and private
key are local development files and must not be committed or shared. The
CA private key is stored in the local `mkcert` directory and must never be
copied to another developer's machine.

**Repository maintenance:** the repository may contain previously tracked
copies of `gateway/certs/gateway.crt` and `gateway/certs/gateway.key`. These
paths should be listed in `.gitignore`, and any tracked copies should be
removed from Git's index (without deleting local files) before committing
this certificate workflow. Until that cleanup is complete, regenerating
the files may appear as modifications; do not commit certificate or key
changes.

`mkcert` is intended for local development only. Do not use these
certificates in production or distribute the local CA private key.

For platform-specific installation details, see the official
[mkcert documentation](https://github.com/FiloSottile/mkcert#installation).

------------------------------------------------------------------------

## 🚀 Getting Started

### 6.1 Clone the Repository

``` bash
git clone https://github.com/samithamichael98/monster-tamers.git
cd monster-tamers
```

### 6.2 Configure Environment Variables

Create a `.env` file in the project root and configure the required
environment variables using your local credentials.

Example:

``` dotenv
POSTGRES_PASSWORD=your_postgres_password

USER_DB_PASSWORD=your_user_db_password
MONSTER_DB_PASSWORD=your_monster_db_password
TEAM_DB_PASSWORD=your_team_db_password
ENCOUNTER_DB_PASSWORD=your_encounter_db_password

JWT_SECRET_KEY=your_long_random_jwt_secret
INTERNAL_SERVICE_TOKEN=your_internal_service_token
```

Generate **strong, unique values** for every password and token. Python's built-in `secrets` module uses a cryptographically secure source of randomness and is included with Python—no extra package is required.

> [!IMPORTANT]
> The values generated below are real credentials. Keep them private, use them only in your local development environment, and never paste them into GitHub, screenshots, issue trackers, or chat messages.

#### 🔑 Generate your project secrets

**Step 1 — Create `generate_secrets.py`** in the project root and paste in this script:

```python
import secrets

# Generate a different, URL-safe secret for each environment variable.
SECRET_NAMES = (
    "POSTGRES_PASSWORD",
    "USER_DB_PASSWORD",
    "MONSTER_DB_PASSWORD",
    "TEAM_DB_PASSWORD",
    "ENCOUNTER_DB_PASSWORD",
    "JWT_SECRET_KEY",
    "INTERNAL_SERVICE_TOKEN",
)

print("# Copy these values into your local .env file")
for name in SECRET_NAMES:
    print(f"{name}={secrets.token_urlsafe(32)}")
```

**Step 2 — Run the generator** from your terminal:

```bash
python generate_secrets.py
```

If your system uses `python3` as the command, run `python3 generate_secrets.py` instead. The script prints seven independent values.

**Step 3 — Configure your local `.env`**

Copy the generated output into `.env`, replacing the example placeholders. Keep the variable names exactly as shown and do not reuse a secret across services.

**Step 4 — Protect your credentials**

Make sure `.env` is listed in `.gitignore`. For example:

```gitignore
.env
.env.*
!.env.example
```

Keep `.env.example` limited to empty or clearly fake placeholders. Do not commit generated output, real database passwords, JWT secrets, internal service tokens, private keys, or local certificates. The helper script contains no secret by itself, so it does not need to be treated as a credential. If a real secret was ever committed or shared, rotate it immediately—removing it from the latest commit is not enough.

### 6.3 Build and Start the Services

Build and start the application using Docker Compose:

``` bash
docker compose up --build -d
```

### 6.4 Check Container Status

``` bash
docker compose ps
```

All required containers should be running.

### 6.5 View Service Logs

View all service logs:

``` bash
docker compose logs -f
```

View logs for an individual service:

``` bash
docker compose logs -f user-service
```

Other services can be inspected similarly:

``` bash
docker compose logs -f monster-service
docker compose logs -f team-service
docker compose logs -f encounter-service
docker compose logs -f gateway
```

### 6.6 Rebuild a Specific Service

To rebuild and restart a specific service:

``` bash
docker compose up -d --build user-service
```

Replace `user-service` with the service name when necessary.

### 6.7 Access the Application

| Component | URL |
| --- | --- |
| Frontend | <http://localhost:3000> |
| API Gateway | <https://localhost:8000> |
| API Gateway Swagger | <https://localhost:8000/docs> |
| User Service Swagger | <https://localhost:8001/docs> |
| Monster Service Swagger | <https://localhost:8002/docs> |
| Team Service Swagger | <https://localhost:8003/docs> |
| Encounter Service Swagger | <https://localhost:8004/docs> |

### 6.8 Check Service Health

``` bash
curl https://localhost:8000/health
```

The API Gateway should return a healthy response. The Gateway
communicates with internal services over HTTPS using the configured
internal service certificate bundle. For normal application checks, use
the Gateway rather than accessing internal services directly.

------------------------------------------------------------------------

## 🔌 API Endpoints

The API Gateway acts as the centralized entry point for client requests
and forwards them to the appropriate microservice.

The backend services also expose their individual endpoints for
development, testing and debugging.

For normal application usage, clients should communicate with the API
Gateway on port `8000`.

### 7.1 User Service

  ----------------------------------------------------------------------------
  Method              Gateway Endpoint                     Description
  ------------------- ------------------------------------ -------------------
  `POST`              `/api/users/register`                Register a new
                                                           player

  `POST`              `/api/users/login`                   Authenticate a
                                                           player

  `GET`               `/api/users/me`                      Retrieve the
                                                           authenticated
                                                           player's profile

  `GET`               `/api/users/me/progress`             Retrieve player
                                                           progress

  `POST`              `/api/users/me/starter-collection`   Retry starter
                                                           collection
                                                           assignment

  `POST`              `/api/users/me/profile-image`        Upload a profile
                                                           image

  `GET`               `/api/users/me/profile-image`        Retrieve the
                                                           profile image

  `DELETE`            `/api/users/me/profile-image`        Delete the profile
                                                           image
  ----------------------------------------------------------------------------

### 7.2 Monster Service

  ------------------------------------------------------------------------------------
  Method            Gateway Endpoint                                 Description
  ----------------- ------------------------------------------------ -----------------
  `GET`             `/api/monsters`                                  List the monster
                                                                     catalogue

  `GET`             `/api/monsters/{monster_id}`                     Retrieve monster
                                                                     details

  `GET`             `/api/monsters/players/{player_id}/collection`   Retrieve a
                                                                     player's
                                                                     collection

  `POST`            `/api/monsters/players/{player_id}/collection`   Add a monster to
                                                                     a collection
  ------------------------------------------------------------------------------------

### 7.3 Team Service

  ----------------------------------------------------------------------------------------------------
  Method        Gateway Endpoint                                                         Description
  ------------- ------------------------------------------------------------------------ -------------
  `POST`        `/api/teams/players/{player_id}/teams`                                   Create a team

  `GET`         `/api/teams/players/{player_id}/teams`                                   List player
                                                                                         teams

  `PUT`         `/api/teams/players/{player_id}/teams/{team_id}/replace`                 Replace a
                                                                                         monster in a
                                                                                         team

  `DELETE`      `/api/teams/players/{player_id}/teams/{team_id}/monsters/{monster_id}`   Remove a
                                                                                         monster from
                                                                                         a team
  ----------------------------------------------------------------------------------------------------

### 7.4 Encounter Service

  -----------------------------------------------------------------------------------
  Method            Gateway Endpoint                                Description
  ----------------- ----------------------------------------------- -----------------
  `GET`             `/api/encounters/available`                     List available
                                                                    encounters

  `POST`            `/api/encounters`                               Resolve an
                                                                    encounter

  `GET`             `/api/players/{player_id}/encounters`           Retrieve
                                                                    encounter history

  `GET`             `/api/encounters/{encounter_id}`                Retrieve
                                                                    encounter details

  `POST`            `/api/encounters/{encounter_id}/retry-reward`   Retry pending
                                                                    reward delivery
  -----------------------------------------------------------------------------------

------------------------------------------------------------------------

## 8. Complete Game Loop Through the API Gateway

The following example demonstrates the main game workflow through the
API Gateway, from user registration and authentication to team creation,
encounter resolution and encounter history.

All client requests use the API Gateway at `https://localhost:8000`.

### 8.1 Register a Player

Register a new player:

``` bash
curl -X POST https://localhost:8000/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "player1",
    "email": "player1@example.com",
    "password": "password123"
  }'
```

Upon successful registration, the User Service creates the account and
assigns starter monsters to the player's collection.

Registration requirements:

-   Username: 3--100 characters
-   Email: valid email format
-   Password: minimum 8 characters

### 8.2 Authenticate the Player

Login using the registered credentials:

``` bash
curl -X POST https://localhost:8000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "player1",
    "password": "password123"
  }'
```

The response contains an access token:

``` json
{
  "access_token": "YOUR_ACCESS_TOKEN",
  "token_type": "bearer"
}
```

Set the access token for subsequent authenticated requests:

``` bash
TOKEN="YOUR_ACCESS_TOKEN"
```

The player ID can be obtained from the registration response or the
authenticated profile endpoint.

### 8.3 Retrieve the Player Profile

Retrieve the authenticated player's profile:

``` bash
curl https://localhost:8000/api/users/me \
  -H "Authorization: Bearer $TOKEN"
```

### 8.4 Retrieve the Player's Monster Collection

Replace `PLAYER_ID` with the actual player ID:

``` bash
curl https://localhost:8000/api/monsters/players/PLAYER_ID/collection
```

The collection contains the monsters available to the player when
creating a team.

### 8.5 Create a Team

Create a team using monsters owned by the player:

``` bash
curl -X POST https://localhost:8000/api/teams/players/PLAYER_ID/teams \
  -H "Content-Type: application/json" \
  -d '{
    "monster_ids": [1, 2, 3]
  }'
```

The Team Service validates monster ownership and calculates team power
using the sum of each selected monster's attack and defense values.

The team accepts between one and three unique monster IDs.

Retrieve the player's teams:

``` bash
curl https://localhost:8000/api/teams/players/PLAYER_ID/teams
```

### 8.6 Retrieve Available Encounters

List the available wild monster encounters:

``` bash
curl https://localhost:8000/api/encounters/available
```

The response includes the wild monster ID, monster name, type and
encounter difficulty.

### 8.7 Start an Encounter

Start an encounter using exactly three team monster IDs and the selected
wild monster ID:

``` bash
curl -X POST https://localhost:8000/api/encounters \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "team_monster_ids": [1, 2, 3],
    "wild_monster_id": 4
  }'
```

The Encounter Service:

1.  Validates the selected team.
2.  Checks monster ownership.
3.  Calculates team power.
4.  Calculates encounter difficulty.
5.  Resolves the encounter.
6.  Stores the encounter result.
7.  Processes monster reward delivery when the player wins.

The player identity is obtained from the authentication token rather
than supplied in the request body.

### 8.8 Encounter Rewards

When a player wins an encounter, the wild monster may be added to the
player's collection.

Reward processing uses a reward status associated with the encounter:

  ---------------------------------------------------------------------
  Reward status                      Description
  ---------------------------------- ----------------------------------
  `PENDING`                          Reward delivery is pending or
                                     requires retry

  `DELIVERED`                        Reward has been successfully
                                     delivered

  `NOT_APPLICABLE`                   No reward is applicable to the
                                     encounter

  `LEGACY`                           Existing encounter record from
                                     before reward tracking was
                                     introduced
  ---------------------------------------------------------------------

If reward delivery temporarily fails, the encounter remains saved and
the reward can be retried.

The retry endpoint is:

``` bash
curl -X POST https://localhost:8000/api/encounters/ENCOUNTER_ID/retry-reward \
  -H "Authorization: Bearer $TOKEN"
```

The application also automatically checks for pending rewards when the
player logs in and retries pending reward deliveries.

### 8.9 Retrieve Encounter History

Retrieve the authenticated player's encounter history:

``` bash
curl https://localhost:8000/api/players/PLAYER_ID/encounters \
  -H "Authorization: Bearer $TOKEN"
```

The response contains the player's previous encounters, including:

-   Encounter ID
-   Player ID
-   Team power
-   Difficulty
-   Wild monster ID
-   Outcome
-   Reward status
-   Encounter timestamp
-   Team monster IDs

### 8.10 Retrieve a Specific Encounter

Retrieve a specific encounter:

``` bash
curl https://localhost:8000/api/encounters/ENCOUNTER_ID \
  -H "Authorization: Bearer $TOKEN"
```

This completes the main game workflow through the API Gateway.

------------------------------------------------------------------------

## 9. Monster Catalogue Initialization

The Monster Service automatically initializes the monster catalogue when
it starts.

Catalogue data is stored in:

``` text
data/monsters.json
```

The catalogue is populated into the Monster Service database using:

``` text
services/monster_service/seed_monsters.py
```

The seeding process is repeatable. Existing monsters are checked by ID
and name, so running the initialization again does not insert duplicate
catalogue entries. Missing monsters are inserted automatically.

### Automatic Initialization

When starting the application with Docker Compose:

``` bash
docker compose up --build -d
```

the Monster Service runs catalogue initialization during startup.

### Verify Catalogue Initialization

View the Monster Service startup logs:

``` bash
docker compose logs monster-service
```

Retrieve the monster list through the API Gateway:

``` bash
curl https://localhost:8000/api/monsters
```

### Starter Monsters

Starter monsters are assigned during player registration.

If starter collection assignment fails, the User Service provides an
authenticated retry endpoint:

``` bash
curl -X POST https://localhost:8000/api/users/me/starter-collection \
  -H "Authorization: Bearer $TOKEN"
```

------------------------------------------------------------------------

## 🧪 Running Tests

The project includes automated tests for the microservices.

### 10.1 Create a Virtual Environment

From the project root:

``` bash
python3 -m venv .venv
```

Activate the environment on macOS/Linux:

``` bash
source .venv/bin/activate
```

### 10.2 Install Dependencies

``` bash
python -m pip install -r requirements.txt
```

### 10.3 Run the Complete Test Suite

``` bash
python -m pytest -v
```

The automated tests use isolated SQLite databases and mock inter-service
HTTP calls where appropriate. This allows the test suite to run without
starting the complete Docker Compose application.

PostgreSQL is used by the services during normal application runtime.

### 10.4 Bruno/Postman Collections

The repository also includes four Postman Collection v2.1-compatible JSON
collections under `tests/bruno/`. They can be imported into Postman or Bruno
for manual component and integration testing:

| Collection | Purpose |
| --- | --- |
| `Monster Service - Component Tests.json` | Tests the Monster Service, including catalogue retrieval, player collections, starter assignment, and protected monster acquisition. |
| `Team Service - Component Tests.json` | Tests team creation, listing, replacement, removal, and validation scenarios. |
| `Encounter Service - Component Tests.json` | Tests available encounters, encounter resolution, history, ownership checks, and reward retry behaviour. |
| `Myth.exe - Gateway Integration Tests.json` | Exercises the complete player workflow through the HTTPS API Gateway, from registration and login to teams, encounters, rewards, history, and progress. |

The three component collections contain setup requests that register a
unique test player through the User Service and log in to obtain a JWT.
The generated player ID and access token are saved in collection variables
for use by subsequent requests. The Team Service collection also acquires
an additional monster for its replacement test. The Gateway integration
collection performs its registration and login setup through the Gateway
itself.

Before running the collections:

1. Start the application using Docker Compose and confirm that the required
   services are healthy.
2. Generate and trust the local development certificates as described in
   [Section 5](#5-requirements).
3. Import the required JSON collection into Bruno or Postman.
4. Configure the collection base-URL variables to point to the appropriate
   local HTTPS endpoints:

   | Variable | Local development URL |
   | --- | --- |
   | `userBaseUrl` | `https://localhost:8001` |
   | `monsterBaseUrl` | `https://localhost:8002` |
   | `teamBaseUrl` | `https://localhost:8003` |
   | `encounterBaseUrl` | `https://localhost:8004` |
   | `gatewayBaseUrl` | `https://localhost:8000` |

5. For Monster Service tests that acquire a monster, configure the
   `internalServiceToken` variable with the same local value used by the
   backend. Do not expose this token to the frontend.
6. Run the setup requests first, then execute the remaining requests in
   the collection. The Gateway integration collection should be run
   against the Gateway URL; component collections should use their
   corresponding service URLs.

The setup requests create test users and the integration tests can create
teams, encounters, and persistent database records. Run them against a
local development or disposable test database, not production data.

**Credential and token handling:** test passwords, test email addresses,
player IDs, JWT access tokens, internal service tokens, and other
credentials must remain local. Replace any populated exported collection
variables with placeholders or empty values before committing the collection
files. Never commit live JWTs, real credentials, internal tokens, private
keys, or local certificate files to version control.

------------------------------------------------------------------------

## 11. Stopping the Application

### Stop Containers While Preserving Database Data

``` bash
docker compose down
```

This stops and removes the containers but preserves persistent database
volumes.

### Stop Containers and Delete Database Volumes

``` bash
docker compose down -v
```

This removes the database volumes and permanently deletes local database
data.

**Use the second command only when you intentionally want to reset all
local database data.**

------------------------------------------------------------------------

## 12. Troubleshooting

### Containers Are Not Healthy

Check service status:

``` bash
docker compose ps
```

Check logs:

``` bash
docker compose logs --tail=100 user-db user-service
```

Make sure `.env` exists and contains all required variables.

### Monster Catalogue Is Empty

Check the Monster Service logs:

``` bash
docker compose logs monster-service
```

Verify the catalogue file exists:

``` text
data/monsters.json
```

Restart the Monster Service:

``` bash
docker compose restart monster-service
```

The Monster Service initializes the catalogue automatically during
startup.

### Password Authentication Failed

PostgreSQL stores credentials in persistent volumes.

If the password in `.env` was changed after a database volume was
created, the existing database may still use the old password.

Restore the original password or intentionally recreate the local
database volumes:

``` bash
docker compose down -v
docker compose up --build -d
```

This deletes the database data stored in the volumes.

### Port Already in Use

If a port is already in use, stop the process using that port or change
the host-side port mapping in `docker-compose.yml`.

Do not change the container ports used for service-to-service
communication unless the service configuration is also updated.

### API Gateway Cannot Reach a Service

Check that all backend containers are running:

``` bash
docker compose ps
```

Check the Gateway logs:

``` bash
docker compose logs -f gateway
```

Make sure the backend services are running and their service names and
ports are correctly configured in the Docker Compose network.

### Encounter Reward Delivery Failed

Encounter records are saved before reward delivery is attempted.

If reward delivery fails, the encounter can remain in a pending reward
state.

The player can retry the reward through the retry endpoint, and the
application also automatically checks for pending rewards during login.

------------------------------------------------------------------------

## 🔐 Security Considerations

The application uses HTTPS for the API Gateway and backend service
communication, together with authentication for user-related operations
and authenticated encounter operations.

### Authentication

Players authenticate through the User Service and receive an access
token.

Authenticated requests use the following HTTP header:

``` http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### Encounter Ownership

Encounter creation uses the authenticated player's identity from the
access token.

Encounter history and encounter detail access enforce player ownership.

### Internal Reward Delivery

Monster reward delivery is restricted to authorized backend service
requests using an internal service token.

The internal service token should be kept secret and should never be
exposed to the frontend or committed to the repository.

### TLS Certificates

The Gateway uses a locally trusted development certificate generated
with `mkcert`. Internal backend services use their configured service
certificates, and the Gateway verifies those certificates using its
internal service CA bundle.

Development certificates and private keys are not production
credentials. Each developer must generate and trust their own local
Gateway certificate. Never share or commit private keys or the local CA
private key.

### Development Considerations

Some development endpoints, including the current Team Service
endpoints, use player IDs in their URL paths. These endpoints should be
reviewed for authenticated ownership enforcement before production
deployment.

------------------------------------------------------------------------

## 14. Additional Information

-   The application uses a microservices architecture.
-   Each microservice owns its own PostgreSQL database.
-   Docker Compose manages the backend services and databases.
-   The API Gateway provides a centralized entry point for backend
    requests.
-   The API Gateway and internal backend services use HTTPS for their
    configured service-to-service communication.
-   The graphical frontend provides the player interface.
-   Monster catalogue initialization is performed automatically during
    Monster Service startup.
-   Encounter rewards are recorded and support retry when delivery
    fails.
-   The project is under active development, and additional features and
    improvements may be introduced.

This repository represents the current development state of Myth.exe for
the second optional submission. The implementation status and
documentation are provided to support review and feedback.
