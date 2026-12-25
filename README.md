# P3 Ethiopian Business Directory

A service-based directory for discovering Ethiopian businesses. The repository brings together a Django and GeoDjango core API, an Nginx API gateway, a reporting service, and a React frontend, with PostGIS for spatial data. Supporting geocoding and notification services are also present in the repository.

## Contents

- [Project overview](#project-overview)
- [Architecture](#architecture)
- [Requirements](#requirements)
- [Run the integrated services](#run-the-integrated-services)
- [Run the frontend](#run-the-frontend)
- [API routes](#api-routes)
- [Configuration](#configuration)
- [Development and tests](#development-and-tests)
- [Repository layout](#repository-layout)
- [Team responsibilities](#team-responsibilities)

## Project overview

The project is organized around a core API and small supporting services:

- **Accounts and roles:** registration, JWT login and refresh, and the authenticated current-user endpoint. Users have a `role` value of `member` or `admin`.
- **Business directory:** business registration and directory data are part of the core API domain.
- **Spatial search:** the core API uses GeoDjango and PostGIS for location-aware directory features.
- **Reports:** the report service requests report data from the core API and can return directory reports as JSON or export files.
- **Web client:** a React application built with Vite.

The core API exposes account, spatial-search, and report-summary routes. Search returns approved businesses with coordinates inside the requested radius; report summaries are admin-only and provide grouped counts to the report service.

## Architecture

```mermaid
flowchart LR
    Browser[Browser / React frontend] --> Gateway[Nginx API gateway :8080]
    Gateway -->|/api/*| Core[Django core API :8000]
    Gateway -->|/reports/*| Report[FastAPI report service :8000]
    Core --> DB[(PostgreSQL + PostGIS)]
    Report -->|Authorization forwarded| Core
    Core -. supporting integration .-> Geo[Geocoding service]
    Core -. event integration .-> MQ[(RabbitMQ)]
    MQ -.-> Notify[Notification service]
```

The Compose stack starts PostgreSQL/PostGIS, RabbitMQ, MailHog, the core API, report service, and gateway. The gateway is the published HTTP entry point on port `8080`. The geocoding and notification service folders are in the repository but are not currently Compose services in the root `docker-compose.yml`.

## Requirements

- Docker Desktop (or Docker Engine) with the Compose plugin
- Node.js 20 or newer and npm, to run the frontend outside Docker
- Python 3.12, for running backend tools directly on the host

The core API image includes the GDAL runtime needed by GeoDjango. PostGIS is provided by the `postgis/postgis` database image.

## Run the integrated services

From the repository root, build and start the Compose services:

```bash
docker compose up --build
```

The first startup builds the application images and initializes the database. The core API runs migrations when it starts. To run the stack in the background:

```bash
docker compose up --build -d
docker compose ps
```

Open the gateway health endpoint at <http://localhost:8080/health>. Stop the services with:

```bash
docker compose down
```

To remove the local database volume and its data as well:

```bash
docker compose down -v
```

The default Compose database settings are `postgres` / `postgres`, database `p3_directory`. Override them with environment variables or a root `.env` file. Do not commit real credentials.

### Sample data

`data/sample/businesses.csv` contains sample business data. The current `scripts/seed_businesses.py` is a placeholder that prints the CSV path; it does not insert rows into the database yet.

### Synthetic data analysis

The [Colab-ready analysis notebook](notebooks/synthetic_directory_analysis.ipynb) cleans the sample CSV, summarizes businesses by category and area, and checks radius-search behavior locally. Upload the notebook to Google Colab, then upload `data/sample/businesses.csv` when prompted.
Colab link:[https://colab.research.google.com/drive/1NmrOh1t2NZkDxUuf5claKnvDJScGF4BV?usp=sharing]

## Run the frontend

The frontend is a React + Vite application located in `frontend/` (not a service in the root Compose file).

UI design / Figma prototype: <https://ethiopian-business-directory.ai.studio/>

1. Copy the environment template and configure variables as needed:

```bash
cd frontend
cp .env.example .env
```

Frontend environment variables (`frontend/.env.example`):

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8080` | Base URL for the Nginx API gateway (`/api/*` and `/reports/*`) |
| `VITE_USE_MOCKS` | `false` | Set to `true` to use local mock fixtures in `frontend/src/mocks/` when backend services are offline |

2. Install dependencies and start the development server:

```bash
npm ci
npm run dev
```

Vite prints the local development URL when it starts.

For tests, production build, and local preview:

```bash
npm test
npm run build
npm run preview
```

## API routes

Requests to the gateway use `http://localhost:8080` as the base URL.

| Route | Service | Purpose |
| --- | --- | --- |
| `GET /health` | Gateway | Gateway liveness response |
| `POST /api/auth/register/` | Core API | Register a member account |
| `POST /api/auth/token/` | Core API | Obtain an access and refresh token pair |
| `POST /api/auth/token/refresh/` | Core API | Refresh an access token |
| `GET /api/auth/me/` | Core API | Return the authenticated user's profile |
| `GET /api/search/` | Core API | Public radius search of approved businesses; accepts `latitude`, `longitude`, `radius_km`, and optional `category` |
| `GET /api/reports/summary` | Core API | Admin-only grouped counts; accepts `group_by` and optional `category`, `sub_city`, and `region` filters |
| `/api/*` | Core API | Proxy all API requests to Django, preserving the Authorization header |
| `/reports/*` | Report service | Proxy report endpoints, preserving the Authorization header |

Send the access token as `Authorization: Bearer <access-token>` on protected requests. The report service forwards the caller's token to the core API; report authorization is enforced by the core API. See `services/report-service/README.md` for its endpoints and configuration.

The route contracts are documented in `docs/contracts/core-api.openapi.yaml`.

## Configuration

Root Compose reads optional values from a `.env` file or the shell. Main database and Django settings include:

| Variable | Default | Description |
| --- | --- | --- |
| `POSTGRES_USER` | `postgres` | Database username |
| `POSTGRES_PASSWORD` | `postgres` | Database password for local development |
| `POSTGRES_DB` | `p3_directory` | Database name |
| `DJANGO_SECRET_KEY` | Development-only placeholder | Django signing key; set a private value outside local development |
| `DJANGO_ALLOWED_HOSTS` | `localhost,127.0.0.1,core-api` | Comma-separated Django host allowlist |
| `CORE_API_URL` | `http://core-api:8000` for Compose | Core API URL used by report-service |
| `GEOCODING_SERVICE_URL` | `http://geocoding-service:8000` for Compose | Geocoding service URL called during business registration and address edits |
| `RABBITMQ_URL` | `amqp://guest:guest@rabbitmq:5672/` | RabbitMQ broker URL used by core-api to publish `business.events` |

Within Compose, services address each other by service name (for example, `core-api` and `postgres`). From the host, the gateway is exposed on port `8080`; the core API and report service are not published directly by the root Compose file.

## Development and tests

### Core API

The core API is under `services/core-api`. Its configured Django settings modules are `config.settings.dev` and `config.settings.prod`.

```bash
cd services/core-api
python -m pip install -r requirements.txt pytest pytest-django
```

Set the database environment variables and ensure a PostGIS database and GDAL runtime are available, then run:

```bash
python manage.py migrate
python manage.py loaddata apps/businesses/fixtures/synthetic_businesses.json
python -m pytest
```

After adding or pulling migrations, run `python manage.py migrate` (Compose runs it automatically on `core-api` startup). See `services/core-api/README.md` and `services/geocoding-service/README.md` for component environment variables and migration details.

### Report service

The reporting service is under `services/report-service` and has its own README with endpoint details. Run its tests with:

```bash
cd services/report-service
python -m pip install -r requirements.txt pytest
python -m pytest
```

### Run tests with Docker Compose

If the containers are already built, run tests without installing packages from PyPI inside the containers:

```bash
docker compose run --rm core-api python manage.py test --keepdb
docker compose run --rm report-service python -m unittest discover -s tests -t . -v
```

The core API command uses Django's built-in test runner, so `pytest` and `pytest-django` are not needed. `--keepdb` reuses the PostGIS test database if an earlier run left it behind. The report-service tests use Python's built-in `unittest` runner. Both services still require a reachable PostGIS database for the core API test suite.

### Frontend

```bash
cd frontend
npm ci
npm test
npm run build
```

GitHub Actions runs the core API tests, report-service tests, frontend tests and build, and Docker image builds for the core API, gateway, and report service on pushes to `main` and `feature/**`. Pull requests targeting `main` also run CI.

## Repository layout

```text
.
├── .github/workflows/ci.yml       # GitHub Actions checks
├── data/sample/                   # Sample business data
├── docs/                          # Architecture and project documentation
├── frontend/                      # React + Vite client
├── scripts/                       # Database setup and data utilities
├── services/
│   ├── api-gateway/               # Nginx reverse proxy
│   ├── core-api/                  # Django REST + GeoDjango API
│   ├── geocoding-service/         # Geocoding component
│   ├── notification-service/      # Notification component
│   └── report-service/            # FastAPI report and export service
└── docker-compose.yml             # Local integrated services
```


