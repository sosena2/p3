# report-service

FastAPI, **no database**. Owner: Rebika.

Gets grouped counts from core-api (`GET /api/reports/summary`, admin only), forwards the caller's `Authorization`
header, and builds the PDF / Excel / CSV files itself.

## Endpoints
| Endpoint | What it does |
|---|---|
| `GET /reports/directory?group_by=category,sub_city,region&category&sub_city&region` | Report data (relayed from core-api) |
| `GET /reports/directory/export?...&file_type=xlsx\|pdf\|csv` | Downloads the report file |
| `GET /reports/filters` | Values for the dashboard dropdowns (built from three summary calls) |
| `GET /health` | Liveness |
| `GET /docs`, `GET /openapi.json` | Swagger UI and the contract |

Errors: core-api's 401 / 403 / 400 are relayed unchanged; 400 for a bad `group_by` or `file_type` (checked before calling
core-api); 502 if core-api is down or answers badly.

## Configuration
`CORE_API_URL` (default `http://core-api:8000`), `CORE_API_TIMEOUT` (seconds, default 10), `LOG_LEVEL`.

## Run and test
    docker build -t report-service .
    docker run --rm report-service python -m unittest discover -s tests -t . -v
    docker run --rm -p 8005:8000 -e CORE_API_URL=http://host.docker.internal:8000 report-service

## Notes
- Reused libraries: FastAPI, reportlab (PDF), openpyxl (Excel), requests (HTTP to core-api).
- Logging goes to the console only; tokens and personal data are never logged.
- `tests/reports-summary.response.schema.json` is a copy of `docs/contracts/reports-summary.response.schema.json`
  (one test checks they match when run from a repo checkout).
