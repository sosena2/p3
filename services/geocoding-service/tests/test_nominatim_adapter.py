from unittest.mock import Mock, patch
import pytest
import requests

from app.nominatim import (
    GeocodingProviderError,
    NOMINATIM_URL,
    geocode_address,
    validate_address_input,
)


def test_validate_address_input_accepts_valid_ethiopian_address():
    assert validate_address_input("  Bole Road,   Addis Ababa  ") == "Bole Road, Addis Ababa"


@pytest.mark.parametrize("bad_address", ["", "   ", "123", "?!", "ab"])
def test_validate_address_input_rejects_missing_or_incomplete_address(bad_address):
    with pytest.raises(ValueError):
        validate_address_input(bad_address)


def test_geocode_address_parses_nominatim_result():
    mock_response = Mock()
    mock_response.json.return_value = [
        {
            "display_name": "Bole, Addis Ababa, Ethiopia",
            "lat": "8.9974",
            "lon": "38.7869",
        }
    ]
    mock_response.raise_for_status.return_value = None

    with patch("app.nominatim.requests.get", return_value=mock_response) as mock_get:
        result = geocode_address("Bole, Addis Ababa, Ethiopia")

    assert result == {
        "address": "Bole, Addis Ababa, Ethiopia",
        "latitude": 8.9974,
        "longitude": 38.7869,
    }
    mock_get.assert_called_once_with(
        NOMINATIM_URL,
        params={"q": "Bole, Addis Ababa, Ethiopia", "format": "jsonv2", "limit": 1},
        headers={"User-Agent": "EthiopianBusinessDirectory/1.0"},
        timeout=10,
    )


def test_geocode_address_returns_none_when_no_matches():
    mock_response = Mock()
    mock_response.json.return_value = []
    mock_response.raise_for_status.return_value = None

    with patch("app.nominatim.requests.get", return_value=mock_response):
        assert geocode_address("Nonexistent District, Ethiopia") is None


def test_geocode_address_raises_provider_error_on_network_failure():
    with patch(
        "app.nominatim.requests.get",
        side_effect=requests.Timeout("timed out"),
    ):
        with pytest.raises(GeocodingProviderError):
            geocode_address("Piassa, Addis Ababa")


def test_geocode_address_raises_provider_error_on_malformed_payload():
    mock_response = Mock()
    mock_response.json.return_value = [{"display_name": "Missing coords"}]
    mock_response.raise_for_status.return_value = None

    with patch("app.nominatim.requests.get", return_value=mock_response):
        with pytest.raises(GeocodingProviderError):
            geocode_address("Piassa, Addis Ababa")
