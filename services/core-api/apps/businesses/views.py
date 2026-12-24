from django.contrib.gis.geos import Point
from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied
from .clients import geocode
from .events import notify_listing
from .models import Business
from .serializers import BusinessSerializer


class BusinessListCreateView(generics.ListCreateAPIView):
    serializer_class = BusinessSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return Business.objects.all()
        return Business.objects.filter(owner=user)

    def perform_create(self, serializer):
        data = serializer.validated_data
        location = data.get("location")
        if location is None and data.get("address"):
            sub_city = data["sub_city"]
            coordinates = geocode(
                f"{data['address']}, {sub_city.name}, {sub_city.region.name}, Ethiopia")
            if coordinates:
                latitude, longitude = coordinates
                location = Point(longitude, latitude, srid=4326)
        business = serializer.save(owner=self.request.user, location=location)
        notify_listing("listing_submitted", business)


class BusinessDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = BusinessSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return Business.objects.all()
        return Business.objects.filter(owner=user)

    def perform_update(self, serializer):
        business = self.get_object()
        if business.status == "approved" and not self.request.user.is_staff:
            raise PermissionDenied("Approved businesses can only be edited by an administrator.")
        serializer.save()


class BusinessApprovalView(generics.UpdateAPIView):
    serializer_class = BusinessSerializer
    permission_classes = [permissions.IsAdminUser]
    queryset = Business.objects.all()

    def perform_update(self, serializer):
        changed = serializer.instance.status != "approved"
        business = serializer.save(status="approved")
        if changed:  # a second click must not send a second e-mail
            notify_listing("listing_approved", business)


class BusinessRejectionView(generics.UpdateAPIView):
    serializer_class = BusinessSerializer
    permission_classes = [permissions.IsAdminUser]
    queryset = Business.objects.all()

    def perform_update(self, serializer):
        reason = str(self.request.data.get("reason") or "").strip()[:500]
        changed = serializer.instance.status != "rejected"
        business = serializer.save(status="rejected")
        if changed:
            notify_listing("listing_rejected", business, reason)