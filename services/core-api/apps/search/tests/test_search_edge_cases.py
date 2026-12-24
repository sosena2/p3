from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.gis.geos import Point
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import AccessToken

from apps.businesses.models import Business, Category, Region, SubCity

QUERY = {"latitude": 9.0, "longitude": 38.75, "radius_km": 5}


class SearchEdgeCaseTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        owner = get_user_model().objects.create_user("edge-owner", password="test-password")
        region = Region.objects.create(name="Addis Ababa")
        sub_city = SubCity.objects.create(name="Bole", region=region)
        cafe = Category.objects.create(name="Cafe")
        for i in range(3):
            Business.objects.create(
                name=f"Cafe {i}", category=cafe, sub_city=sub_city, owner=owner,
                location=Point(38.75 + i * 0.001, 9.0, srid=4326), status="approved",
            )

    def test_expired_token_does_not_break_the_public_search(self):
        token = AccessToken()
        token.set_exp(lifetime=-timedelta(minutes=5))
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        self.assertEqual(self.client.get("/api/search/", QUERY).status_code, 200)

    def test_garbage_token_does_not_break_the_public_search(self):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer not-a-token")
        self.assertEqual(self.client.get("/api/search/", QUERY).status_code, 200)

    def test_radius_above_the_maximum_is_rejected(self):
        self.assertEqual(self.client.get("/api/search/", {**QUERY, "radius_km": 100.5}).status_code, 400)
        self.assertEqual(self.client.get("/api/search/", {**QUERY, "radius_km": 100}).status_code, 200)

    def test_limit_caps_the_number_of_results(self):
        self.assertEqual(len(self.client.get("/api/search/", QUERY).data), 3)
        self.assertEqual(len(self.client.get("/api/search/", {**QUERY, "limit": 2}).data), 2)

    def test_invalid_limit_is_rejected(self):
        for bad in (0, -1, 201, "abc"):
            with self.subTest(limit=bad):
                self.assertEqual(self.client.get("/api/search/", {**QUERY, "limit": bad}).status_code, 400)

    def test_missing_radius_is_rejected(self):
        self.assertEqual(self.client.get("/api/search/", {"latitude": 9, "longitude": 38.75}).status_code, 400)
