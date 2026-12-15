# P3: Ethiopian Business Directory

Repository scaffold for the Software Component Design project. The layout follows the team ownership, component boundaries, interfaces, and evidence described in the project execution plan and updated team responsibilities.

## Repository map

- `apps/web/`: React user interface. Map and business listings, details, registration forms, and the report dashboard are separated into feature folders; shared UI belongs in `src/components/shared/`.
- `services/api-gateway/`: API routing and integration, owned by Sosena Gossaye.
- `services/auth-roles/`: registration/login, JWT, and role-based access, owned by Sosena Gossaye.
- `services/business-registration/`: business creation/editing and listing submission/approval, owned by Sosena Tilahun.
- `services/geocoding/`: address-to-coordinate interface and provider integration, owned by Sosena Tilahun. Kept separate from registration to preserve the distinct interface in the team plan.
- `services/spatial-search/`: PostGIS radius and category search, owned by Rebika.
- `services/report-management/`: report APIs, filters, and aggregation, owned by Rebika.
- `services/notification/`: RabbitMQ event consumers and listing lifecycle email notifications, owned by Redeat Birhane.
- `contracts/`: OpenAPI REST contracts, AsyncAPI event contracts, and shared schemas.
- `docs/`: architecture, UML and workflow diagrams, setup notes, and project report materials.
- `tests/`: cross-component integration, contract, and end-to-end tests. Component unit tests stay with their owning component.
- `data/synthetic/` and `analysis/notebooks/`: synthetic/public sample data and the shared analysis notebook. Do not put real personal data here.
- `infra/docker/`: shared container support. Each deployable component owner adds and tests that component's Dockerfile; the team integrates the root Docker Compose configuration.
- `.github/workflows/`: CI workflow definitions.

## Ownership and coordination

Sosena Gossaye owns Authentication & Roles and the API Gateway, and coordinates repository conventions, CI/CD and system deployment. Sosena Tilahun owns Business Registration and Geocoding. Rebika owns Spatial Search and Report Management backend. Sosina Ayele owns the Map & Listing UI and Report UI, along with Figma and frontend user stories. Redeat Birhane owns Notification Service only and administers Jira throughout all sprints. Sprint coordination does not transfer component ownership.

## Setup status

This commit is a folder scaffold only. Select the implementation stack and reusable libraries with the team before adding dependencies. The reusable-component options document is a shortlist for evaluation, not approval to install every candidate. Required deliverables include component interfaces, UML component diagram, OpenAPI/AsyncAPI contracts, component tests, at least one integration or contract test, a Dockerfile per deployable component, shared Docker Compose, README setup instructions, and a runnable demonstration.
