from rest_framework.permissions import BasePermission


class IsAdminRole(BasePermission):
    """Administrators only: `role == "admin"` (Sosena Gossaye's User model), or a Django staff user as fallback.

    DRF's built-in IsAdminUser only checks is_staff, which would refuse a user whose role is "admin".
    """

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (getattr(user, "role", None) == "admin" or user.is_staff)
        )
