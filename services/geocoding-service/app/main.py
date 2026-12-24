
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from app.nominatim import geocode_address

app = FastAPI(
    title="Geocoding Service",
    description="Converts business addresses into geographic coordinates.",
    version="1.0.0"
)


class GeocodeRequest(BaseModel):
    address: str


class GeocodeResponse(BaseModel):
    address: str
    latitude: float
    longitude: float


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/geocode", response_model=GeocodeResponse)
def geocode(request: GeocodeRequest):
    if not request.address.strip():
        raise HTTPException(status_code=400, detail="Address is required")

    try:
        result = geocode_address(request.address)

        if result is None:
            raise HTTPException(
                status_code=404,
                detail="Address could not be found"
            )

        return result

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Geocoding provider unavailable"
        )
