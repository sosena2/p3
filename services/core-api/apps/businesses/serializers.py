from rest_framework import serializers
from .models import Business


class BusinessSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    sub_city_name = serializers.CharField(source="sub_city.name", read_only=True)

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
            "address",
            "phone",
            "location",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "owner",
            "status",
            "created_at",
            "updated_at",
        ]