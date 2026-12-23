
import requests

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"

HEADERS = {
    "User-Agent": "EthiopianBusinessDirectory/1.0"
}


def geocode_address(address: str):
    response = requests.get(
        NOMINATIM_URL,
        params={
            "q": address,
            "format": "jsonv2",
            "limit": 1
        },
        headers=HEADERS,
        timeout=10
    )

    response.raise_for_status()
    results = response.json()

    if not results:
        return None

    location = results[0]

    return {
        "address": location["display_name"],
        "latitude": float(location["lat"]),
        "longitude": float(location["lon"])
    }
