import logging
import os


def setup_logging():
    """Console logging only (read it with `docker compose logs report-service`).
    Tokens, passwords and personal data are never logged."""
    logging.basicConfig(
        level=os.environ.get("LOG_LEVEL", "INFO"),
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )
