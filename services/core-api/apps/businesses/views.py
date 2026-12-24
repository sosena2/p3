from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied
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
        serializer.save(owner=self.request.user)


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
        serializer.save(status="approved")