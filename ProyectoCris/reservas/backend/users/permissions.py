from rest_framework.permissions import BasePermission

class RoleRequired(BasePermission):
    required_roles = []

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if not self.required_roles:
            return True
        return user.role in self.required_roles