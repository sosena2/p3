# P3: Ethiopian Business Directory

Repository scaffold for the Software Component Design project.

## Repository Structure

- `.github/workflows/ci.yml`: Run core API, report-service, and frontend checks; build the runnable core API, gateway, and report-service images.
- `services/core-api/`: Django REST + GeoDjango (PostGIS) service handling accounts, business registration/approvals, spatial search, and `/api/reports/summary`.
- `services/geocoding-service/`: Address-to-coordinate service (`POST /geocode`) backed by Nominatim.
- `services/notification-service/`: Event-driven RabbitMQ consumer and email notification sender.
- `services/report-service/`: Directory reports (`GET /reports/directory`) and PDF/Excel export consuming `core-api` `/api/reports/summary`.
- `frontend/`: React (Vite) + Leaflet frontend (`public/`, `src/api/`, `src/context/`, `src/hooks/`, `src/components/`, `src/pages/`, `src/utils/`, `src/tests/`).
- `docs/`: Architecture, component interface tables, tool plan, citations, OpenAPI/AsyncAPI contracts (`docs/contracts/`), UML/ER diagrams (`docs/diagrams/`), tool outputs (`docs/tool-outputs/`), and project documentation (`docs/report/`).
- `data/sample/businesses.csv`: Synthetic sample business dataset.
- `scripts/`: Database setup (`enable_postgis.sql`) and seeding (`seed_businesses.py`).
- `docker-compose.yml`: Runs PostgreSQL/PostGIS, RabbitMQ, MailHog, core API, report service, and API Gateway. The frontend can run locally with Vite.

## Team Ownership

| Component | Owner |
| --- | --- |
| Authentication & Roles, API Gateway / Core API, CI/CD & Deployment | Sosena Gossaye |
| Business Registration, Geocoding Service | Sosena Tilahun |
| Spatial Search, Report Management (`core-api` reports & `report-service`) | Rebika |
| Map & Listing UI, Report UI, Figma & Frontend User Stories | Sosina Ayele |
| Notification Service, Jira Administration | Redeat Birhane |

## Setup

1. Start the services currently wired into Compose:
   ```bash
   docker compose up --build
   ```
   The API Gateway is available at `http://localhost:8080`, the frontend dev server at `http://localhost:5173` when started separately, and the MailHog inbox at `http://localhost:8025`.
2. Start the frontend in a separate terminal:
   ```bash
   cd frontend
   npm ci
   ```
   Set `VITE_API_URL=http://localhost:8080` in the shell before running the dev server, then run:
   ```bash
   npm run dev -- --host 0.0.0.0
   ```
3. Seed sample data after the business API and its seed interface are available:
   ```bash
   python scripts/seed_businesses.py
   ```

The Compose stack is not yet a full-system launch: geocoding and notification service containers are pending completion of their service files and Docker packaging. The seed script also depends on the business registration API being available.
