import math

from rest_framework import serializers

MAX_RADIUS_KM = 100  # keeps one request from scanning the whole table
MAX_LIMIT = 200


class SearchQuerySerializer(serializers.Serializer):
    latitude = serializers.FloatField(min_value=-90, max_value=90)
    longitude = serializers.FloatField(min_value=-180, max_value=180)
    radius_km = serializers.FloatField(min_value=0, max_value=MAX_RADIUS_KM)
    category = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)
    limit = serializers.IntegerField(required=False, default=50, min_value=1, max_value=MAX_LIMIT)

    def validate_latitude(self, value):
        if not math.isfinite(value):
            raise serializers.ValidationError("Must be a finite number.")
        return value

    def validate_longitude(self, value):
        if not math.isfinite(value):
            raise serializers.ValidationError("Must be a finite number.")
        return value

    def validate_radius_km(self, value):
        if not math.isfinite(value) or value <= 0:
            raise serializers.ValidationError("Must be a finite number greater than zero.")
        return value


class SearchResultSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    name = serializers.CharField()
    description = serializers.CharField(allow_blank=True)
    category_name = serializers.CharField(source="category.name")
    sub_city_name = serializers.CharField(source="sub_city.name")
    address = serializers.CharField(allow_blank=True)
    phone = serializers.CharField(allow_blank=True)
    location = serializers.SerializerMethodField()
    distance_km = serializers.SerializerMethodField()

    def get_location(self, business):
        return {
            "type": "Point",
            "coordinates": [business.location.x, business.location.y],
        }

    def get_distance_km(self, business):
        return round(business.distance.km, 3)