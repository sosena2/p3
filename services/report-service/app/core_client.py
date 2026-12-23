"""The only code that talks to core-api."""
import logging
import os

import requests

log = logging.getLogger(__name__)


class CoreApiUnavailable(Exception):
    """core-api could not be reached (down, timeout, network)."""


def get_summary(params, authorization=None):
    """GET {core-api}/api/reports/summary, forwarding the caller's Authorization header unchanged."""
    base = os.environ.get("CORE_API_URL", "http://core-api:8000").rstrip("/")
    timeout = float(os.environ.get("CORE_API_TIMEOUT", "10"))
    headers = {"Authorization": authorization} if authorization else {}
    try:
        return requests.get(f"{base}/api/reports/summary", params=params, headers=headers, timeout=timeout)
    except requests.RequestException as exc:
        log.error("core-api request failed: %s", type(exc).__name__)  # no URL params, no token
        raise CoreApiUnavailable from exc
