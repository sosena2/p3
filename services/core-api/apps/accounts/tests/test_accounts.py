
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase


class AuthenticationTests(APITestCase):
    def test_registration_creates_member_and_does_not_accept_admin_role(self):
        response = self.client.post("/api/auth/register/", {
            "username": "new-member",
            "email": "member@example.test",
            "password": "StrongPass123!",
            "role": "admin",
        }, format="json")

        self.assertEqual(response.status_code, 201)
        user = get_user_model().objects.get(username="new-member")
        self.assertEqual(user.role, get_user_model().Role.MEMBER)
        self.assertNotIn("password", response.data)

    def test_member_can_login_and_read_own_profile(self):
        user = get_user_model().objects.create_user(username="member", password="StrongPass123!")
        login = self.client.post("/api/auth/token/", {
            "username": "member", "password": "StrongPass123!",
        }, format="json")

        self.assertEqual(login.status_code, 200)
        self.assertIn("access", login.data)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")
        profile = self.client.get("/api/auth/me/")
        self.assertEqual(profile.status_code, 200)
        self.assertEqual(profile.data["id"], user.id)
        self.assertEqual(profile.data["role"], "member")

    def test_profile_requires_authentication(self):
        response = self.client.get("/api/auth/me/")
        self.assertEqual(response.status_code, 401)
    
    def test_registration_requires_an_email(self):
        response = self.client.post("/api/auth/register/", {
            "username": "no-email", "password": "StrongPass123!",
        }, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)
