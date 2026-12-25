# core-api

Django + GeoDjango + PostGIS core service for user accounts, business registration, listing moderation, spatial radius search, and report aggregation.

## Migrations & Synthetic Seed Data

```bash
cd services/core-api
python manage.py migrate
python manage.py loaddata apps/businesses/fixtures/synthetic_businesses.json
```

## Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `DJANGO_SETTINGS_MODULE` | `config.settings.dev` | Django settings module |
| `DJANGO_SECRET_KEY` | `local-development-only-change-me` | Signing key (override outside local dev) |
| `POSTGRES_HOST` | `postgres` | PostGIS database hostname |
| `POSTGRES_PORT` | `5432` | PostGIS database port |
| `POSTGRES_DB` | `p3_directory` | Database name |
| `POSTGRES_USER` | `postgres` | Database user |
| `POSTGRES_PASSWORD` | `postgres` | Database password |
| `GEOCODING_SERVICE_URL` | `http://geocoding-service:8000` | Base URL for address-to-coordinate lookup |
| `RABBITMQ_URL` | `amqp://guest:guest@rabbitmq:5672/` | Broker URL for publishing `business.events` messages |

## Tests

Requires a reachable PostGIS database and GDAL runtime:

```bash
cd services/core-api
python -m pytest
```
