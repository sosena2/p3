# geocoding-service

FastAPI geocoding microservice converting Ethiopian business addresses into `(latitude, longitude)` coordinates via OpenStreetMap Nominatim with in-memory caching.

## Endpoints

| Method & Path | Purpose | Responses |
| --- | --- | --- |
| `GET /health` | Service liveness check | `200 {"status": "healthy"}` |
| `POST /geocode` | Geocode an address string | `200`, `400` (missing/incomplete address), `404` (not found), `502` (provider unavailable) |

## Run and test

```bash
cd services/geocoding-service
python -m pip install -r requirements.txt pytest httpx
python -m pytest
uvicorn app.main:app --host 0.0.0.0 --port 8003
```
