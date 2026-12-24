"""Integration test across apps: register -> not searchable -> admin approves -> searchable.

Uses the real registration and approval endpoints (apps.businesses) and the public search (apps.search).
"""
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.businesses.models import Category, Region, SubCity

SEARCH = {"latitude": 8.99, "longitude": 38.76, "radius_km": 2, "category": "cafe"}


class RegistrationToSearchTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        User = get_user_model()
        cls.owner = User.objects.create_user("owner", password="x")
        cls.admin = User.objects.create_user("admin", password="x", is_staff=True)
        region = Region.objects.create(name="Addis Ababa")
        cls.sub_city = SubCity.objects.create(name="Bole", region=region)
        cls.category = Category.objects.create(name="Cafe")

    def register(self):
        self.client.force_authenticate(self.owner)
        response = self.client.post(reverse("business-list-create"), {
            "name": "Integration Cafe", "category": self.category.id, "sub_city": self.sub_city.id,
            "address": "Bole Road", "phone": "+251911000000", "location": "SRID=4326;POINT(38.76 8.99)",
        }, format="json")
        self.assertEqual(response.status_code, 201, response.content)
        return response.json()["id"]

    def search(self):
        self.client.force_authenticate(None)
        return self.client.get(reverse("business-search"), SEARCH).json()

    def test_registered_business_is_searchable_only_after_admin_approval(self):
        business_id = self.register()
        self.assertEqual(self.search(), [])  # pending: not visible to the public

        self.client.force_authenticate(self.admin)
        approved = self.client.patch(reverse("business-approve", args=[business_id]), {}, format="json")
        self.assertEqual(approved.status_code, 200, approved.content)

        results = self.search()
        self.assertEqual([r["id"] for r in results], [business_id])
        self.assertEqual(results[0]["name"], "Integration Cafe")
        self.assertEqual(results[0]["category_name"], "Cafe")
        self.assertEqual(results[0]["sub_city_name"], "Bole")

    def test_owner_cannot_approve_their_own_listing(self):
        business_id = self.register()
        self.client.force_authenticate(self.owner)
        response = self.client.patch(reverse("business-approve", args=[business_id]), {}, format="json")
        self.assertEqual(response.status_code, 403)
        self.assertEqual(self.search(), [])

    def test_rejected_or_unapproved_listing_stays_hidden_from_reports_filter_for_approved(self):
        self.register()
        self.client.force_authenticate(self.admin)
        everything = self.client.get(reverse("report-summary")).json()
        approved_only = self.client.get(reverse("report-summary"), {"status": "approved"}).json()
        self.assertEqual((everything["total"], approved_only["total"]), (1, 0))
