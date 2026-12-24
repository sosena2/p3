from django.urls import path
from .views import (
    BusinessListCreateView,
    BusinessDetailView,
    BusinessApprovalView,
    BusinessRejectionView,
)

urlpatterns = [
    path("", BusinessListCreateView.as_view(), name="business-list-create"),
    path("<int:pk>/", BusinessDetailView.as_view(), name="business-detail"),
    path("<int:pk>/approve/", BusinessApprovalView.as_view(), name="business-approve"),
    path("<int:pk>/reject/", BusinessRejectionView.as_view(), name="business-reject"),
]