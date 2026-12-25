from unittest.mock import patch
from fastapi.testclient import TestClient
import pytest

from app.main import app, geocode_cache
from app.nominatim import GeocodingProviderError

client = TestClient(app)


@pytest.fixture(autouse=True)
def clear_cache():
    geocode_cache.clear()


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}


def test_geocode_valid_address_and_uses_cache():
    payload = {
        "address": "Bole, Addis Ababa, Ethiopia",
        "latitude": 8.9974,
        "longitude": 38.7869,
    }
    with patch("app.main.geocode_address", return_value=payload) as mock_geocode:
        first = client.post("/geocode", json={"address": "Bole, Addis Ababa, Ethiopia"})
        second = client.post("/geocode", json={"address": "  bole, addis ababa, ethiopia  "})

    assert first.status_code == 200
    assert first.json() == payload
    assert second.status_code == 200
    assert second.json() == payload
    mock_geocode.assert_called_once()


def test_geocode_missing_address_field_returns_400():
    response = client.post("/geocode", json={})
    assert response.status_code == 400
    assert response.json()["detail"] == "Address is required"


def test_geocode_blank_address_returns_400():
    response = client.post("/geocode", json={"address": "   "})
    assert response.status_code == 400
    assert response.json()["detail"] == "Address is required"


def test_geocode_incomplete_address_returns_400():
    response = client.post("/geocode", json={"address": "123"})
    assert response.status_code == 400
    assert "incomplete" in response.json()["detail"].lower()


def test_geocode_unknown_address_returns_404():
    with patch("app.main.geocode_address", return_value=None):
        response = client.post("/geocode", json={"address": "Unknown Street, Mars"})

    assert response.status_code == 404
    assert response.json()["detail"] == "Address could not be found"


def test_geocode_provider_failure_returns_502():
    with patch(
        "app.main.geocode_address",
        side_effect=GeocodingProviderError("timeout"),
    ):
        response = client.post("/geocode", json={"address": "Piassa, Addis Ababa"})

    assert response.status_code == 502
    assert response.json()["detail"] == "Geocoding provider unavailable"
