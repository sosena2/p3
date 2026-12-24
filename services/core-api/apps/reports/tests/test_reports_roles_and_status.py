from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.businesses.models import Business, Category, Region, SubCity


class ReportRolesAndStatusTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        User = get_user_model()
        cls.role_admin = User.objects.create_user("role-admin", password="x", role="admin")  # is_staff stays False
        cls.staff = User.objects.create_user("staff", password="x", is_staff=True)
        cls.member = User.objects.create_user("plain-member", password="x")
        region = Region.objects.create(name="Addis Ababa")
        sub_city = SubCity.objects.create(name="Bole", region=region)
        cafe = Category.objects.create(name="Cafe")
        for name, status in (("A", "approved"), ("B", "approved"), ("C", "pending"), ("D", "rejected")):
            Business.objects.create(name=name, category=cafe, sub_city=sub_city, owner=cls.staff, status=status)

    def summary(self, user=None, **params):
        self.client.force_authenticate(user)
        return self.client.get("/api/reports/summary", params)

    def test_user_with_admin_role_but_not_staff_can_read_reports(self):
        self.assertEqual(self.summary(self.role_admin).status_code, 200)

    def test_staff_user_can_read_reports(self):
        self.assertEqual(self.summary(self.staff).status_code, 200)

    def test_member_gets_403_and_anonymous_gets_401(self):
        self.assertEqual(self.summary(self.member).status_code, 403)
        self.assertEqual(self.summary(None).status_code, 401)

    def test_status_filter_narrows_the_report(self):
        self.assertEqual(self.summary(self.staff).data["total"], 4)  # default: all statuses, as the contract says
        approved = self.summary(self.staff, status="approved").data
        self.assertEqual(approved["total"], 2)
        self.assertEqual(approved["filters"], {"status": "approved"})
        self.assertEqual(self.summary(self.staff, status="pending").data["total"], 1)

    def test_unknown_status_is_rejected(self):
        self.assertEqual(self.summary(self.staff, status="deleted").status_code, 400)
