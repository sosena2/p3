import logging
import math
import os

import requests

log = logging.getLogger("core_api.geocoding")


def geocode(address):
    if not address or not str(address).strip():
        log.warning("skipping geocoding because address is missing")
        return None

    url = os.getenv("GEOCODING_SERVICE_URL", "http://geocoding-service:8000").rstrip("/")
    try:
        response = requests.post(
            f"{url}/geocode",
            json={"address": str(address).strip()},
            timeout=10,
        )
        if response.status_code == 200:
            data = response.json()
            latitude = float(data["latitude"])
            longitude = float(data["longitude"])
            if not (math.isfinite(latitude) and math.isfinite(longitude)):
                log.warning("geocoding returned non-finite coordinates")
                return None
            return latitude, longitude

        if response.status_code == 400:
            log.warning("geocoding rejected invalid or incomplete address: %s", address)
        elif response.status_code == 404:
            log.warning("geocoding could not find address: %s", address)
        else:
            log.warning("geocoding service answered %s", response.status_code)
    except (requests.RequestException, ValueError, KeyError, TypeError):
        log.warning("geocoding service unavailable", exc_info=True)
    return None
