def test_registration_requires_an_email(self):
        response = self.client.post("/api/auth/register/", {
            "username": "no-email", "password": "StrongPass123!",
        }, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)