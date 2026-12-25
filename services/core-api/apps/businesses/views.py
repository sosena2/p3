from django.contrib.gis.geos import Point
from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied

from .clients import geocode
from .events import notify_listing
from .models import Business, Category, SubCity
from .serializers import (
    BusinessRejectionSerializer,
    BusinessSerializer,
    CategorySerializer,
    SubCitySerializer,
)
from .services import build_geocoding_query


class CategoryListView(generics.ListAPIView):
    authentication_classes = []
    permission_classes = [permissions.AllowAny]
    serializer_class = CategorySerializer
    queryset = Category.objects.order_by("name")


class SubCityListView(generics.ListAPIView):
    authentication_classes = []
    permission_classes = [permissions.AllowAny]
    serializer_class = SubCitySerializer
    queryset = SubCity.objects.select_related("region").order_by("region__name", "name")


class BusinessListCreateView(generics.ListCreateAPIView):
    serializer_class = BusinessSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return Business.objects.select_related("category", "sub_city", "owner").all()
        return Business.objects.select_related("category", "sub_city", "owner").filter(
            owner=user
        )

    def perform_create(self, serializer):
        data = serializer.validated_data
        location = data.get("location")
        has_explicit_coords = (
            location is not None
            or (data.get("latitude") is not None and data.get("longitude") is not None)
        )
        save_kwargs = {"owner": self.request.user}
        if not has_explicit_coords and data.get("address"):
            coordinates = geocode(build_geocoding_query(data["address"], data["sub_city"]))
            if coordinates:
                latitude, longitude = coordinates
                save_kwargs["location"] = Point(longitude, latitude, srid=4326)
        business = serializer.save(**save_kwargs)
        notify_listing("listing_submitted", business)


class BusinessDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = BusinessSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return Business.objects.select_related("category", "sub_city", "owner").all()
        return Business.objects.select_related("category", "sub_city", "owner").filter(
            owner=user
        )

    def perform_update(self, serializer):
        business = self.get_object()
        if business.status == "approved" and not self.request.user.is_staff:
            raise PermissionDenied(
                "Approved businesses can only be edited by an administrator."
            )

        previous_address = business.address
        previous_sub_city_id = business.sub_city_id
        previous_status = business.status

        data = serializer.validated_data
        address_changed = (
            "address" in data and data["address"] != previous_address
        ) or ("sub_city" in data and data["sub_city"].id != previous_sub_city_id)

        explicit_coords = (
            data.get("location") is not None
            or (data.get("latitude") is not None and data.get("longitude") is not None)
        )

        save_kwargs = {}
        if address_changed and not explicit_coords:
            target_address = data.get("address", previous_address)
            target_sub_city = data.get("sub_city", business.sub_city)
            coordinates = geocode(build_geocoding_query(target_address, target_sub_city))
            if coordinates:
                latitude, longitude = coordinates
                save_kwargs["location"] = Point(longitude, latitude, srid=4326)
            else:
                save_kwargs["location"] = None

        resubmitted = previous_status == "rejected" and not self.request.user.is_staff
        if resubmitted:
            save_kwargs["status"] = "pending"
            save_kwargs["rejection_reason"] = ""

        updated = serializer.save(**save_kwargs)
        if resubmitted:
            notify_listing("listing_submitted", updated)


class BusinessApprovalView(generics.UpdateAPIView):
    serializer_class = BusinessSerializer
    permission_classes = [permissions.IsAdminUser]
    queryset = Business.objects.all()

    def perform_update(self, serializer):
        changed = serializer.instance.status != "approved"
        business = serializer.save(status="approved", rejection_reason="")
        if changed:  # a second click must not send a second e-mail
            notify_listing("listing_approved", business)


class BusinessRejectionView(generics.UpdateAPIView):
    serializer_class = BusinessSerializer
    permission_classes = [permissions.IsAdminUser]
    queryset = Business.objects.all()

    def perform_update(self, serializer):
        rejection = BusinessRejectionSerializer(data=self.request.data)
        rejection.is_valid(raise_exception=True)
        reason = rejection.validated_data["reason"]

        changed = (
            serializer.instance.status != "rejected"
            or serializer.instance.rejection_reason != reason
        )
        business = serializer.save(status="rejected", rejection_reason=reason)
        if changed:
            notify_listing("listing_rejected", business, reason)
