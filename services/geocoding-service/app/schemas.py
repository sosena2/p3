from pydantic import BaseModel, Field


class GeocodeRequest(BaseModel):
    address: str = Field(..., description="Street, area, and city address to geocode")


class GeocodeResponse(BaseModel):
    address: str
    latitude: float
    longitude: float


class HealthResponse(BaseModel):
    status: str
