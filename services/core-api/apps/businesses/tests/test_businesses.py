import json
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import SimpleTestCase
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.businesses.events import publish_listing_event
from apps.businesses.models import Business, Category, Region, SubCity

PUBLISH = "apps.businesses.events.publish_listing_event"
GEOCODE = "apps.businesses.views.geocode"


class PublisherTests(SimpleTestCase):
    def test_message_follows_the_notification_contract(self):
        with patch("apps.businesses.events.pika") as pika:
            publish_listing_event("listing_rejected", "owner@example.test", 7,
                                  "Abeba Cafe", "Address is incomplete")
        channel = pika.BlockingConnection.return_value.channel.return_value
        sent = channel.basic_publish.call_args.kwargs
        self.assertEqual(sent["exchange"], "business.events")
        self.assertEqual(sent["routing_key"], "listing_rejected")
        self.assertEqual(json.loads(sent["body"]), {
            "event": "listing_rejected", "recipient": "owner@example.test",
            "data": {"business_id": 7, "business_name": "Abeba Cafe",
                     "reason": "Address is incomplete"}})

    def test_a_broker_failure_never_breaks_the_request(self):
        with patch("apps.businesses.events.pika") as pika:
            pika.BlockingConnection.side_effect = OSError("broker down")
            publish_listing_event("listing_approved", "owner@example.test", 7, "Abeba Cafe")


class ListingEventTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        User = get_user_model()
        cls.owner = User.objects.create_user("owner", email="owner@example.test", password="x")
        cls.admin = User.objects.create_user("admin", password="x", is_staff=True)
        region = Region.objects.create(name="Addis Ababa")
        sub_city = SubCity.objects.create(name="Bole", region=region)
        category = Category.objects.create(name="Cafe")
        cls.payload = {
            "name": "Abeba Cafe", "category": category.id, "sub_city": sub_city.id,
            "address": "Bole Road", "phone": "+251911000000",
            "location": "SRID=4326;POINT(38.76 8.99)",
        }

    def call(self, user, method, url, data=None):
        self.client.force_authenticate(user)
        with self.captureOnCommitCallbacks(execute=True):
            return getattr(self.client, method)(url, data or {}, format="json")

    def register(self, payload=None):
        response = self.call(self.owner, "post", reverse("business-list-create"),
                             payload or self.payload)
        self.assertEqual(response.status_code, 201, response.content)
        return response.json()["id"]

    def test_registration_publishes_listing_submitted(self):
        with patch(PUBLISH) as publish:
            business_id = self.register()
        publish.assert_called_once_with(
            "listing_submitted", "owner@example.test", business_id, "Abeba Cafe", "")

    def test_approval_publishes_once(self):
        with patch(PUBLISH) as publish:
            business_id = self.register()
            publish.reset_mock()
            url = reverse("business-approve", args=[business_id])
            self.call(self.admin, "patch", url)
            self.call(self.admin, "patch", url)  # second click: no second e-mail
        publish.assert_called_once_with(
            "listing_approved", "owner@example.test", business_id, "Abeba Cafe", "")

    def test_rejection_publishes_the_reason(self):
        with patch(PUBLISH) as publish:
            business_id = self.register()
            publish.reset_mock()
            response = self.call(self.admin, "patch",
                                 reverse("business-reject", args=[business_id]),
                                 {"reason": "Address is incomplete"})
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(Business.objects.get(id=business_id).status, "rejected")
        publish.assert_called_once_with(
            "listing_rejected", "owner@example.test", business_id, "Abeba Cafe",
            "Address is incomplete")

    def test_owner_cannot_reject_a_listing(self):
        with patch(PUBLISH):
            business_id = self.register()
        response = self.call(self.owner, "patch", reverse("business-reject", args=[business_id]))
        self.assertEqual(response.status_code, 403)

    def test_owner_without_an_email_gets_no_event(self):
        self.owner.email = ""
        self.owner.save()
        with patch(PUBLISH) as publish:
            self.register()
        publish.assert_not_called()

    def test_missing_location_is_geocoded_from_the_address(self):
        payload = {k: v for k, v in self.payload.items() if k != "location"}
        with patch(PUBLISH), patch(GEOCODE, return_value=(8.99, 38.76)) as geocode:
            business_id = self.register(payload)
        geocode.assert_called_once_with("Bole Road, Bole, Addis Ababa, Ethiopia")
        location = Business.objects.get(id=business_id).location
        self.assertAlmostEqual(location.x, 38.76)
        self.assertAlmostEqual(location.y, 8.99)

    def test_registration_still_works_when_geocoding_fails(self):
        payload = {k: v for k, v in self.payload.items() if k != "location"}
        with patch(PUBLISH), patch(GEOCODE, return_value=None):
            business_id = self.register(payload)
        self.assertIsNone(Business.objects.get(id=business_id).location)

    def test_a_supplied_location_is_not_geocoded(self):
        with patch(PUBLISH), patch(GEOCODE) as geocode:
            self.register()
        geocode.assert_not_called()