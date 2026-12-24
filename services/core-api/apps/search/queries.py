from django.contrib.gis.db.models.functions import Distance
from django.contrib.gis.geos import Point
from django.contrib.gis.measure import D

from apps.businesses.models import Business


def search_businesses(*, latitude, longitude, radius_km, category=None, limit=50):
    origin = Point(longitude, latitude, srid=4326)
    businesses = Business.objects.filter(
        status="approved",
        location__isnull=False,
        location__dwithin=(origin, D(km=radius_km)),
    ).annotate(distance=Distance("location", origin))

    if category:
        businesses = businesses.filter(category__name__iexact=category)

    return businesses.select_related(
        "category", "sub_city", "sub_city__region"
    ).order_by("distance", "pk")[:limit]