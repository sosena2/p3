import re
import requests

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"

HEADERS = {
    "User-Agent": "EthiopianBusinessDirectory/1.0",
}


class GeocodingProviderError(Exception):
    """Raised when the upstream geocoding provider fails or returns invalid data."""


def normalize_address(address: str) -> str:
    return " ".join((address or "").strip().split())


def validate_address_input(address: str) -> str:
    """Validate address completeness and return normalized address or raise ValueError."""
    normalized = normalize_address(address)
    if not normalized:
        raise ValueError("Address is required")

    letters_only = re.findall(r"[^\W\d_]", normalized, flags=re.UNICODE)
    if len(letters_only) < 3:
        raise ValueError("Address is incomplete; provide a street, area, or city name")

    return normalized


def geocode_address(address: str):
    normalized = normalize_address(address)
    try:
        response = requests.get(
            NOMINATIM_URL,
            params={
                "q": normalized,
                "format": "jsonv2",
                "limit": 1,
            },
            headers=HEADERS,
            timeout=10,
        )
        response.raise_for_status()
        results = response.json()
    except (requests.RequestException, ValueError) as exc:
        raise GeocodingProviderError("Upstream geocoding request failed") from exc

    if not isinstance(results, list):
        raise GeocodingProviderError("Unexpected response format from geocoding provider")

    if not results:
        return None

    location = results[0]
    try:
        return {
            "address": str(location["display_name"]),
            "latitude": float(location["lat"]),
            "longitude": float(location["lon"]),
        }
    except (KeyError, TypeError, ValueError) as exc:
        raise GeocodingProviderError("Malformed coordinate payload from geocoding provider") from exc
