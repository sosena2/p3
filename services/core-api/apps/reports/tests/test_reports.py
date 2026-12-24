from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.businesses.models import Business, Category, Region, SubCity


class ReportSummaryTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = get_user_model().objects.create_user(
            username="report-admin",
            password="test-password",
            is_staff=True,
        )
        cls.member = get_user_model().objects.create_user(
            username="report-member",
            password="test-password",
        )
        cls.addis = Region.objects.create(name="Addis Ababa")
        cls.sidama = Region.objects.create(name="Sidama")
        cls.bole = SubCity.objects.create(name="Bole", region=cls.addis)
        cls.arada = SubCity.objects.create(name="Arada", region=cls.addis)
        cls.awasa = SubCity.objects.create(name="Awasa", region=cls.sidama)
        cls.cafe = Category.objects.create(name="Cafe")
        cls.restaurant = Category.objects.create(name="Restaurant")
        cls.create_business(
            "Bole Cafe", cls.cafe, cls.bole, cls.admin, status="approved"
        )
        cls.create_business(
            "Arada Cafe", cls.cafe, cls.arada, cls.admin, status="pending"
        )
        cls.create_business(
            "Bole Restaurant", cls.restaurant, cls.bole, cls.admin, status="approved"
        )
        cls.create_business(
            "Sidama Cafe", cls.cafe, cls.awasa, cls.admin, status="rejected"
        )

    @classmethod
    def create_business(cls, name, category, sub_city, owner, *, status):
        return Business.objects.create(
            name=name,
            category=category,
            sub_city=sub_city,
            owner=owner,
            status=status,
        )

    def test_summary_groups_and_filters_businesses_by_region(self):
        self.client.force_authenticate(self.admin)

        response = self.client.get(
            "/api/reports/summary",
            {"group_by": "category,sub_city", "region": "addis ababa"},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data,
            {
                "group_by": ["category", "sub_city"],
                "filters": {"region": "addis ababa"},
                "total": 3,
                "rows": [
                    {"category": "Cafe", "sub_city": "Arada", "count": 1},
                    {"category": "Cafe", "sub_city": "Bole", "count": 1},
                    {"category": "Restaurant", "sub_city": "Bole", "count": 1},
                ],
            },
        )

    def test_summary_defaults_to_category_and_counts_all_statuses(self):
        self.client.force_authenticate(self.admin)

        response = self.client.get("/api/reports/summary")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["group_by"], ["category"])
        self.assertEqual(response.data["total"], 4)
        self.assertEqual(
            response.data["rows"],
            [
                {"category": "Cafe", "count": 3},
                {"category": "Restaurant", "count": 1},
            ],
        )

    def test_summary_requires_admin_access(self):
        self.client.force_authenticate(self.member)
        self.assertEqual(self.client.get("/api/reports/summary").status_code, 403)

    def test_invalid_group_fields_are_rejected(self):
        self.client.force_authenticate(self.admin)

        for group_by in ("name", "category,category", ","):
            with self.subTest(group_by=group_by):
                response = self.client.get(
                    "/api/reports/summary",
                    {"group_by": group_by},
                )
                self.assertEqual(response.status_code, 400)