# Component Responsibilities and Interfaces

This document records each system component's owner, responsibility, provided interface, and required interface. REST interfaces are documented with OpenAPI; RabbitMQ events are documented with AsyncAPI. The API Gateway uses Nginx.

| Component | Owner | Responsibility | Provided interface | Required interface |
| --- | --- | --- | --- | --- |
| Frontend | Sosina Ayele | Map and listing pages, business details, report dashboard, filters, and export/download actions | Browser UI; HTTP requests to the API Gateway | API Gateway HTTP/JSON routes for authentication, businesses, search, and reports; Leaflet map library |
| API Gateway | Sosena Gossaye | Single public API entry point; route frontend requests to backend services | HTTP routes for the frontend; reverse-proxy routing to core API and report service | Nginx or Traefik; reachable core API and report service; route configuration |
| Core API | Sosena Gossaye, with business and search/report work owned by their component owners | Django application for users, authentication, business data, approvals, spatial search, and report aggregation; sole owner of the database connection | REST endpoints for authentication, business registration and approval, search, and `GET /api/reports/summary`; OpenAPI contract | PostgreSQL/PostGIS; geocoding service HTTP API; RabbitMQ; configuration and secrets from environment |
| Geocoding service | Sosena Tilahun | Convert submitted business addresses to coordinates | `POST /geocode` HTTP/JSON; OpenAPI contract | Nominatim/OpenStreetMap geocoding provider; request address |
| Report service | Rebika | Retrieve grouped report counts, apply report filters, and generate downloadable PDF/Excel outputs | `GET /reports/directory`, report filter options, and export endpoints; OpenAPI contract | Core API `GET /api/reports/summary`; caller authorization forwarded to core API; no database access |
| Notification service | Redeat Birhane | Consume listing submitted, approved, and rejected events and send email notifications | RabbitMQ event consumer; notification event contract documented with AsyncAPI | RabbitMQ durable queue; SMTP server (MailHog in development); event payloads from core API |
| PostgreSQL/PostGIS | Infrastructure service; core API is the data owner | Persist application records and support geographic queries | SQL database with PostGIS extension, available to core API | Core API database configuration and migrations |
| RabbitMQ | Infrastructure service | Transport listing lifecycle events to the notification consumer | Exchanges/queues and message delivery | Core API publisher and notification service consumer |
| MailHog (development) | Infrastructure service | Capture development email for inspection | SMTP endpoint and local inbox UI | Notification service SMTP configuration |

The UML component diagram is in [`diagrams/component-diagram.puml`](diagrams/component-diagram.puml). It shows the system components and their provided and required interfaces using interface lollipops and dependency connectors.

## Main interface flows

1. The frontend sends all application API requests to the gateway. The gateway routes requests to the core API or report service.
2. The core API calls the geocoding service when an address needs latitude and longitude.
3. After listing submission, approval, or rejection, the core API publishes the corresponding event to RabbitMQ. The notification service consumes the event and sends email through SMTP.
4. The report service requests grouped counts from the core API's `GET /api/reports/summary` endpoint, then returns report data or generated downloads. The report service has no direct database connection.

## Ownership boundaries

- Sosena Gossaye owns authentication and roles, API Gateway integration, the initial core API skeleton and database configuration, CI/CD coordination, and the core API and gateway Dockerfiles.
- Sosena Tilahun owns business registration and geocoding. She defines the Business, Category, and Region/SubCity models and migrations in coordination with the core API foundation.
- Rebika owns spatial search and backend report management, including report aggregation in the core API and report-service behavior.
- Sosina Ayele owns map/listing UI and report UI; the UI consumes backend interfaces and does not implement report backend behavior.
- Redeat Birhane owns the notification service and event contract. Trello board administration is an additional team workflow responsibility.

## Contract files

| Interface | Contract file |
| --- | --- |
| Core API REST | [`contracts/core-api.openapi.yaml`](contracts/core-api.openapi.yaml) |
| Geocoding REST | [`contracts/geocoding.openapi.yaml`](contracts/geocoding.openapi.yaml) |
| Report service REST | [`contracts/report.openapi.yaml`](contracts/report.openapi.yaml) |
| Notification events | [`contracts/notification.asyncapi.yaml`](contracts/notification.asyncapi.yaml) |

The contract files are the source of truth for request and response schemas. The core API, geocoding, and notification contract files currently need their paths/channels and message schemas completed to match the implemented services; treat the interface descriptions above as component boundaries, not a substitute for those detailed schemas.
