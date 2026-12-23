from django.contrib.auth import get_user_model
from django.contrib.gis.geos import Point
from rest_framework.test import APITestCase

from apps.businesses.models import Business, Category, Region, SubCity


class BusinessSearchTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.region = Region.objects.create(name="Addis Ababa")
        cls.sub_city = SubCity.objects.create(name="Bole", region=cls.region)
        cls.cafe = Category.objects.create(name="Cafe")
        cls.restaurant = Category.objects.create(name="Restaurant")
        cls.owner = get_user_model().objects.create_user(
            username="business-owner",
            password="test-password",
        )

    def create_business(self, name, category, *, longitude, latitude, status="approved"):
        return Business.objects.create(
            name=name,
            category=category,
            sub_city=self.sub_city,
            owner=self.owner,
            location=Point(longitude, latitude, srid=4326) if longitude is not None else None,
            status=status,
        )

    def test_radius_category_and_approval_filters_order_nearest_first(self):
        nearest = self.create_business(
            "Near Cafe", self.cafe, longitude=38.7501, latitude=9.0001
        )
        self.create_business(
            "Farther Cafe", self.cafe, longitude=38.755, latitude=9.0
        )
        self.create_business(
            "Nearby Restaurant", self.restaurant, longitude=38.7501, latitude=9.0001
        )
        self.create_business(
            "Outside Radius", self.cafe, longitude=39.0, latitude=9.0
        )
        self.create_business(
            "Pending Cafe", self.cafe, longitude=38.7501, latitude=9.0001, status="pending"
        )
        self.create_business(
            "Unlocated Cafe", self.cafe, longitude=None, latitude=None
        )

        response = self.client.get(
            "/api/search/",
            {
                "latitude": 9.0,
                "longitude": 38.75,
                "radius_km": 5,
                "category": "cafe",
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [row["name"] for row in response.data],
            ["Near Cafe", "Farther Cafe"],
        )
        self.assertEqual(response.data[0]["id"], nearest.id)
        self.assertGreater(response.data[0]["distance_km"], 0)
        self.assertLess(response.data[0]["distance_km"], 5)
        self.assertEqual(response.data[0]["location"]["type"], "Point")

    def test_search_is_public_and_category_filter_is_optional(self):
        self.create_business(
            "Cafe", self.cafe, longitude=38.7501, latitude=9.0001
        )
        self.create_business(
            "Restaurant", self.restaurant, longitude=38.7502, latitude=9.0001
        )

        response = self.client.get(
            "/api/search/",
            {"latitude": 9.0, "longitude": 38.75, "radius_km": 5},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 2)

    def test_invalid_coordinates_and_radius_are_rejected(self):
        valid = {"latitude": 9, "longitude": 38.75, "radius_km": 5}
        invalid_queries = (
            {**valid, "latitude": 91},
            {**valid, "longitude": -181},
            {**valid, "radius_km": 0},
            {**valid, "latitude": "nan"},
        )

        for query in invalid_queries:
            with self.subTest(query=query):
                self.assertEqual(
                    self.client.get("/api/search/", query).status_code,
                    400,
                )