# System Architecture

## Purpose and scope

The Ethiopian Business Directory is a component-based application for submitting and approving business listings, finding businesses by location and category, and viewing directory reports. The system combines hierarchical HTTP composition with event-driven messaging. The frontend sends API requests through a single API Gateway. The core API owns application data and coordinates synchronous calls to the geocoding service. It publishes listing lifecycle events to RabbitMQ, where the notification service consumes them independently.

## Component composition

The system is composed of a React and Leaflet frontend, an API Gateway, the Django core API, a geocoding service, a report service, and a notification service. PostgreSQL with PostGIS is the data store used only by the core API. RabbitMQ carries listing events from the core API to the notification service. MailHog is used as the development email sink.

The API Gateway is the public HTTP entry point. The frontend calls the gateway for authentication, listing, search, and report operations. The gateway routes those requests to the appropriate backend service. The report service calls the core API's `GET /api/reports/summary` endpoint to obtain grouped counts, then creates PDF or Excel exports itself. It does not connect to PostgreSQL. The core API calls the geocoding service over HTTP when it needs coordinates for a submitted address.

```mermaid
flowchart LR
    UI[React and Leaflet frontend] -->|HTTP / JSON| GW[API Gateway<br/>Nginx or Traefik]
    GW -->|HTTP / JSON| CORE[Core API<br/>Django REST]
    GW -->|HTTP / JSON| REPORT[Report service]
    CORE -->|SQL / PostGIS| DB[(PostgreSQL and PostGIS)]
    CORE -->|HTTP / geocode| GEO[Geocoding service<br/>Nominatim adapter]
    CORE -->|listing events| MQ[(RabbitMQ)]
    MQ -->|durable queue| NOTIFY[Notification service]
    NOTIFY -->|SMTP| MAIL[MailHog in development]
    REPORT -->|GET /api/reports/summary| CORE
```

The gateway technology is a deployment choice between Nginx and Traefik; the project plan requires reusing one of these existing components. Once the team selects one, the gateway configuration and component diagram should use that name consistently.

## Integration and communication

HTTP requests use JSON and are described with OpenAPI contracts. The frontend communicates only with the gateway, which mediates backend access and keeps service addresses out of the user interface. The core API owns authentication and authorization decisions for protected operations. The report service also enforces its admin-only report operations and obtains data through the core API rather than querying the database.

Listing submission, approval, and rejection are asynchronous events. The core API publishes these events to RabbitMQ, and the notification service consumes them using a durable queue. This keeps email delivery separate from the user-facing request and allows notification processing to recover after a consumer restart. The event names and message body belong in the AsyncAPI contract.

| Interaction | Style | Contract or boundary |
| --- | --- | --- |
| Frontend to API Gateway | Synchronous HTTP/JSON | Gateway is the only frontend API base URL |
| API Gateway to core API | Synchronous HTTP/JSON | Core API OpenAPI contract |
| API Gateway to report service | Synchronous HTTP/JSON | Report service OpenAPI contract |
| Core API to geocoding service | Synchronous HTTP/JSON | Geocoding OpenAPI contract |
| Core API to report service | Synchronous HTTP/JSON | `GET /api/reports/summary`; grouped counts only |
| Core API to notification service | Asynchronous RabbitMQ events | Notification AsyncAPI contract |
| Core API to PostgreSQL/PostGIS | Database connection | Core API is the only service with database access |
| Notification service to email sink | SMTP | MailHog in development |

## Data ownership and boundaries

PostgreSQL with PostGIS is the single application database. The core API exclusively owns the connection and applies migrations. It stores the user and business directory data used by authentication, listings, spatial search, and report aggregation. Other services have no database credentials or direct database access. They use their published HTTP or event interfaces.

The core API returns report aggregates to the report service. The report service applies report filters and renders PDF or Excel files from those results; it does not own or query business records directly. RabbitMQ transports listing lifecycle messages and is not the system of record for listings.

## Reused components and selection reasons

| Reused component | Use in this system | Selection reason |
| --- | --- | --- |
| PostgreSQL with PostGIS | Core API persistence and spatial queries | Provides relational storage and geographic query support in one database |
| RabbitMQ | Delivery of listing lifecycle events | Decouples notification processing from listing requests and supports durable queues |
| Nominatim / OpenStreetMap | Address-to-coordinate lookup through the geocoding service | Supplies the planned geocoding capability without making the frontend depend on a provider API |
| Nginx or Traefik | API Gateway | Reuses an established reverse proxy for routing and a single frontend entry point |
| Leaflet | Frontend map display | Provides map interaction for business locations |
| MailHog | Development SMTP sink | Lets the team inspect test emails locally without sending real messages |

## Deployment and development composition

Each deployable application component is packaged in its own Dockerfile: API Gateway, core API, geocoding service, report service, notification service, and frontend. Docker Compose starts the components and their dependencies for local integration. PostgreSQL/PostGIS, RabbitMQ, and MailHog use service images. Secrets and local credentials belong in environment files and must not be committed. Each developer uses synthetic or anonymised data.

## Design constraints

- Keep the core API as the sole owner of the application database.
- Route all frontend API traffic through the API Gateway.
- Keep report export generation in the report service and report aggregation in the core API.
- Publish listing lifecycle changes as RabbitMQ events for notification delivery.
- Document REST interfaces with OpenAPI and RabbitMQ messages with AsyncAPI.
- Keep each component independently packaged and testable, then verify the integrated Docker Compose environment.
