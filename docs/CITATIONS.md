# Citations

## Notification flow
- pika (RabbitMQ client), Jinja2 (e-mail templates), pytest and PyYAML (tests)
- RabbitMQ (message broker) and MailHog (development mail catcher), used as official Docker images
- OpenStreetMap Nominatim, called by the geocoding service
- AI tool: Claude (Anthropic) was used to draft the core-api event publisher, reject endpoint, geocoding client and Docker Compose wiring, and to review the notification service. A team member read, tested and committed the code.

- **GitHub Copilot:** used to understand the PostGIS `ST_DWithin` function for radius search. I wrote the implementation.