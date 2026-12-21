# P3: Ethiopian Business Directory

Repository scaffold for the Software Component Design project.

## Repository Structure

- `.github/workflows/ci.yml`: Build and test every service on each push.
- `services/core-api/`: Django REST + GeoDjango (PostGIS) service handling accounts, business registration/approvals, spatial search, and `/api/reports/summary`.
- `services/geocoding-service/`: Address-to-coordinate service (`POST /geocode`) backed by Nominatim.
- `services/notification-service/`: Event-driven RabbitMQ consumer and email notification sender.
- `services/report-service/`: Directory reports (`GET /reports/directory`) and PDF/Excel export consuming `core-api` `/api/reports/summary`.
- `frontend/`: React (Vite) + Leaflet frontend (`public/`, `src/api/`, `src/context/`, `src/hooks/`, `src/components/`, `src/pages/`, `src/utils/`, `src/tests/`).
- `docs/`: Architecture, component interface tables, tool plan, citations, OpenAPI/AsyncAPI contracts (`docs/contracts/`), UML/ER diagrams (`docs/diagrams/`), tool outputs (`docs/tool-outputs/`), and project documentation (`docs/report/`).
- `data/sample/businesses.csv`: Synthetic sample business dataset.
- `scripts/`: Database setup (`enable_postgis.sql`) and seeding (`seed_businesses.py`).
- `docker-compose.yml`: Runs the whole system including PostgreSQL/PostGIS and RabbitMQ (`rabbitmq:3-management`).

## Team Ownership

| Component | Owner |
| --- | --- |
| Authentication & Roles, API Gateway / Core API, CI/CD & Deployment | Sosena Gossaye |
| Business Registration, Geocoding Service | Sosena Tilahun |
| Spatial Search, Report Management (`core-api` reports & `report-service`) | Rebika |
| Map & Listing UI, Report UI, Figma & Frontend User Stories | Sosina Ayele |
| Notification Service, Jira Administration | Redeat Birhane |

## Setup

1. Copy `.env.example` to `.env` (and `frontend/.env.example` to `frontend/.env`).
2. Start infrastructure services:
   ```bash
   docker compose up -d
   ```
3. Seed sample data:
   ```bash
   python scripts/seed_businesses.py
   ```
