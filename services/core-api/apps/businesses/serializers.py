import math
from django.contrib.gis.geos import Point
from rest_framework import serializers

from .models import Business, Category, SubCity
from .services import is_meaningful_address, is_valid_phone


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name"]


class SubCitySerializer(serializers.ModelSerializer):
    region_name = serializers.CharField(source="region.name", read_only=True)

    class Meta:
        model = SubCity
        fields = ["id", "name", "region", "region_name"]


class BusinessSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    sub_city_name = serializers.CharField(source="sub_city.name", read_only=True)
    owner_email = serializers.EmailField(source="owner.email", read_only=True)
    latitude = serializers.FloatField(
        required=False,
        allow_null=True,
        min_value=-90,
        max_value=90,
    )
    longitude = serializers.FloatField(
        required=False,
        allow_null=True,
        min_value=-180,
        max_value=180,
    )

    class Meta:
        model = Business
        fields = [
            "id",
            "name",
            "description",
            "category",
            "category_name",
            "sub_city",
            "sub_city_name",
            "owner",
            "owner_email",
            "address",
            "phone",
            "email",
            "location",
            "latitude",
            "longitude",
            "status",
            "rejection_reason",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "owner",
            "owner_email",
            "status",
            "rejection_reason",
            "created_at",
            "updated_at",
        ]

    def validate_name(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Business name is required.")
        return cleaned

    def validate_address(self, value):
        cleaned = " ".join(value.strip().split())
        if not cleaned:
            raise serializers.ValidationError("Address is required.")
        if not is_meaningful_address(cleaned):
            raise serializers.ValidationError(
                "Address is incomplete; include street, area, or city."
            )
        return cleaned

    def validate_phone(self, value):
        cleaned = value.strip()
        if cleaned and not is_valid_phone(cleaned):
            raise serializers.ValidationError(
                "Enter a valid Ethiopian (+251/09...) or international phone number."
            )
        return cleaned

    def validate_latitude(self, value):
        if value is not None and not math.isfinite(value):
            raise serializers.ValidationError("Latitude must be a finite number.")
        return value

    def validate_longitude(self, value):
        if value is not None and not math.isfinite(value):
            raise serializers.ValidationError("Longitude must be a finite number.")
        return value

    def validate(self, attrs):
        if (self.instance is None or not self.partial) and not attrs.get("address", "").strip():
            raise serializers.ValidationError({"address": "Address is required."})

        lat = attrs.get("latitude")
        lng = attrs.get("longitude")
        if (lat is None) != (lng is None):
            raise serializers.ValidationError(
                "Both latitude and longitude must be provided together."
            )
        return attrs

    def _apply_coordinates(self, validated_data):
        lat = validated_data.pop("latitude", None)
        lng = validated_data.pop("longitude", None)
        if validated_data.get("location") is None and lat is not None and lng is not None:
            validated_data["location"] = Point(lng, lat, srid=4326)
        return validated_data

    def create(self, validated_data):
        self._apply_coordinates(validated_data)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        self._apply_coordinates(validated_data)
        return super().update(instance, validated_data)

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if instance.location is not None:
            data["latitude"] = instance.location.y
            data["longitude"] = instance.location.x
        else:
            data["latitude"] = None
            data["longitude"] = None
        return data


class BusinessRejectionSerializer(serializers.Serializer):
    reason = serializers.CharField(
        max_length=500,
        allow_blank=False,
        trim_whitespace=True,
        error_messages={
            "required": "A rejection reason is required.",
            "blank": "A rejection reason is required.",
        },
    )
