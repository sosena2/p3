import logging
import os

import requests

log = logging.getLogger("core_api.geocoding")


def geocode(address):
    url = os.getenv("GEOCODING_SERVICE_URL", "http://geocoding-service:8000")
    try:
        response = requests.post(f"{url}/geocode", json={"address": address}, timeout=10)
        if response.status_code == 200:
            data = response.json()
            return data["latitude"], data["longitude"]
        log.warning("geocoding service answered %s", response.status_code)
    except (requests.RequestException, ValueError, KeyError):
        log.warning("geocoding service unavailable", exc_info=True)
    return None