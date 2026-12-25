from fastapi import FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.cache import GeocodeCache
from app.nominatim import (
    GeocodingProviderError,
    geocode_address,
    validate_address_input,
)
from app.schemas import GeocodeRequest, GeocodeResponse, HealthResponse

app = FastAPI(
    title="Geocoding Service",
    description="Converts Ethiopian business addresses into geographic coordinates.",
    version="1.0.0",
)

geocode_cache = GeocodeCache()


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request, exc: RequestValidationError):
    errors = exc.errors()
    if any(err.get("loc", [])[-1:] == ("address",) for err in errors):
        return JSONResponse(status_code=400, content={"detail": "Address is required"})
    return JSONResponse(status_code=400, content={"detail": "Invalid geocoding request"})


@app.get("/health", response_model=HealthResponse)
def health():
    return {"status": "healthy"}


@app.post("/geocode", response_model=GeocodeResponse)
def geocode(request: GeocodeRequest):
    try:
        normalized = validate_address_input(request.address)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    cached = geocode_cache.get(normalized)
    if cached is not None:
        return cached

    try:
        result = geocode_address(normalized)
    except GeocodingProviderError as exc:
        raise HTTPException(status_code=502, detail="Geocoding provider unavailable") from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Geocoding provider unavailable") from exc

    if result is None:
        raise HTTPException(status_code=404, detail="Address could not be found")

    geocode_cache.set(normalized, result)
    return result
