import io
import json
import unittest
from pathlib import Path
from unittest.mock import patch

import requests
from fastapi.testclient import TestClient
from jsonschema import Draft202012Validator
from openpyxl import load_workbook

from app.main import app
from app.schemas import parse_group_by

HERE = Path(__file__).resolve().parent
SCHEMA_FILE = HERE / "reports-summary.response.schema.json"
SCHEMA = json.loads(SCHEMA_FILE.read_text())

SUMMARY = {
    "group_by": ["category"], "filters": {}, "total": 5,
    "rows": [{"category": "cafe", "count": 2}, {"category": "restaurant", "count": 3}],
}
GET = "app.core_client.requests.get"


class FakeResponse:
    def __init__(self, status=200, body=None, bad_json=False):
        self.status_code, self._body, self._bad = status, body, bad_json

    def json(self):
        if self._bad:
            raise ValueError("not json")
        return self._body


def by_field(url, params, **kwargs):
    """Fake core-api: answers each group_by with matching rows."""
    field = params["group_by"].split(",")[0]
    names = {"category": ["cafe", "restaurant"], "sub_city": ["Bole", "Arada"], "region": ["Addis Ababa", "Sidama"]}[field]
    return FakeResponse(200, {"group_by": [field], "filters": {}, "total": 4,
                              "rows": [{field: n, "count": 2} for n in names]})


class Base(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)


class DirectoryTests(Base):
    @patch(GET)
    def test_returns_core_api_data(self, get):
        get.return_value = FakeResponse(200, SUMMARY)
        r = self.client.get("/reports/directory")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["total"], 5)
        self.assertEqual(r.json()["rows"][1], {"category": "restaurant", "count": 3})

    @patch(GET)
    def test_callers_token_and_filters_are_forwarded(self, get):
        get.return_value = FakeResponse(200, SUMMARY)
        self.client.get("/reports/directory", params={"group_by": "category,sub_city", "region": "Sidama"},
                        headers={"Authorization": "Bearer abc123"})
        args, kwargs = get.call_args
        self.assertTrue(args[0].endswith("/api/reports/summary"))
        self.assertEqual(kwargs["headers"], {"Authorization": "Bearer abc123"})
        self.assertEqual(kwargs["params"], {"group_by": "category,sub_city", "region": "Sidama"})

    @patch(GET)
    def test_no_token_means_no_authorization_header(self, get):
        get.return_value = FakeResponse(401, {"detail": "Authentication credentials were not provided."})
        self.client.get("/reports/directory")
        self.assertEqual(get.call_args.kwargs["headers"], {})

    @patch(GET)
    def test_core_api_refusals_are_relayed(self, get):
        for status in (401, 403):
            with self.subTest(status=status):
                get.return_value = FakeResponse(status, {"detail": "refused"})
                r = self.client.get("/reports/directory")
                self.assertEqual((r.status_code, r.json()), (status, {"detail": "refused"}))

    @patch(GET)
    def test_core_api_down_returns_502(self, get):
        get.side_effect = requests.ConnectionError("boom")
        self.assertEqual(self.client.get("/reports/directory").status_code, 502)

    @patch(GET)
    def test_core_api_timeout_returns_502(self, get):
        get.side_effect = requests.Timeout()
        self.assertEqual(self.client.get("/reports/directory").status_code, 502)

    @patch(GET)
    def test_non_json_answer_returns_502(self, get):
        get.return_value = FakeResponse(200, bad_json=True)
        self.assertEqual(self.client.get("/reports/directory").status_code, 502)

    @patch(GET)
    def test_invalid_group_by_is_rejected_without_calling_core_api(self, get):
        for bad in ("name", "category,category"):
            self.assertEqual(self.client.get("/reports/directory", params={"group_by": bad}).status_code, 400)
        get.assert_not_called()

    def test_parse_group_by(self):
        self.assertEqual(parse_group_by(None), ["category"])
        self.assertEqual(parse_group_by("region, sub_city"), ["region", "sub_city"])
        with self.assertRaises(ValueError):
            parse_group_by("name")


class StatusFilterTests(Base):
    @patch(GET)
    def test_status_filter_is_forwarded_to_core_api(self, get):
        get.return_value = FakeResponse(200, SUMMARY)
        self.client.get("/reports/directory", params={"status": "approved"}, headers={"Authorization": "Bearer t"})
        self.assertEqual(get.call_args.kwargs["params"], {"group_by": "category", "status": "approved"})

    @patch(GET)
    def test_status_filter_is_forwarded_for_exports_too(self, get):
        get.return_value = FakeResponse(200, SUMMARY)
        self.client.get("/reports/directory/export", params={"status": "pending", "file_type": "csv"})
        self.assertEqual(get.call_args.kwargs["params"]["status"], "pending")

    @patch(GET)
    def test_unknown_status_is_rejected_without_calling_core_api(self, get):
        self.assertEqual(self.client.get("/reports/directory", params={"status": "deleted"}).status_code, 400)
        get.assert_not_called()


class FilterTests(Base):
    @patch(GET)
    def test_filter_options_are_built_from_core_api_summaries(self, get):
        get.side_effect = by_field
        r = self.client.get("/reports/filters", headers={"Authorization": "Bearer t"}).json()
        self.assertEqual(r, {"category": ["cafe", "restaurant"], "sub_city": ["Arada", "Bole"],
                             "region": ["Addis Ababa", "Sidama"]})
        self.assertEqual(get.call_count, 3)

    @patch(GET)
    def test_filter_options_relay_refusal(self, get):
        get.return_value = FakeResponse(403, {"detail": "no"})
        self.assertEqual(self.client.get("/reports/filters").status_code, 403)


class ExportTests(Base):
    @patch(GET)
    def test_xlsx_export_has_rows_and_total(self, get):
        get.return_value = FakeResponse(200, SUMMARY)
        r = self.client.get("/reports/directory/export")
        self.assertEqual(r.status_code, 200)
        self.assertIn("spreadsheetml", r.headers["content-type"])
        self.assertIn("directory_report.xlsx", r.headers["content-disposition"])
        ws = load_workbook(io.BytesIO(r.content))["Directory report"]
        values = [[c.value for c in row] for row in ws.iter_rows()]
        self.assertEqual(values[0], ["category", "count"])
        self.assertIn(["restaurant", 3], values)
        self.assertEqual(values[-1], ["TOTAL", 5])

    @patch(GET)
    def test_pdf_export_is_a_real_pdf(self, get):
        get.return_value = FakeResponse(200, SUMMARY)
        r = self.client.get("/reports/directory/export", params={"file_type": "pdf"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.headers["content-type"], "application/pdf")
        self.assertTrue(r.content.startswith(b"%PDF-"))
        self.assertTrue(r.content.rstrip().endswith(b"%%EOF"))
        self.assertGreater(len(r.content), 1000)

    @patch(GET)
    def test_csv_export(self, get):
        get.return_value = FakeResponse(200, SUMMARY)
        r = self.client.get("/reports/directory/export", params={"file_type": "csv"})
        lines = r.content.decode().strip().splitlines()
        self.assertEqual(lines[0], "category,count")
        self.assertIn("restaurant,3", lines)

    @patch(GET)
    def test_two_level_export_uses_all_columns(self, get):
        get.return_value = FakeResponse(200, {
            "group_by": ["category", "sub_city"], "filters": {"region": "Addis Ababa"}, "total": 3,
            "rows": [{"category": "cafe", "sub_city": "Bole", "count": 1},
                     {"category": "restaurant", "sub_city": "Bole", "count": 2}]})
        r = self.client.get("/reports/directory/export", params={"group_by": "category,sub_city", "region": "Addis Ababa"})
        wb = load_workbook(io.BytesIO(r.content))
        self.assertEqual([c.value for c in wb["Directory report"][1]], ["category", "sub_city", "count"])
        self.assertIn(["region", "Addis Ababa"], [[c.value for c in row] for row in wb["Filters"].iter_rows()])

    @patch(GET)
    def test_empty_report_still_exports(self, get):
        get.return_value = FakeResponse(200, {"group_by": ["category"], "filters": {"category": "garage"},
                                              "total": 0, "rows": []})
        for kind in ("xlsx", "pdf", "csv"):
            self.assertEqual(self.client.get("/reports/directory/export", params={"file_type": kind}).status_code, 200, kind)

    @patch(GET)
    def test_unsupported_file_type_is_rejected(self, get):
        self.assertEqual(self.client.get("/reports/directory/export", params={"file_type": "docx"}).status_code, 400)
        get.assert_not_called()

    @patch(GET)
    def test_no_file_is_produced_when_core_api_refuses(self, get):
        get.return_value = FakeResponse(403, {"detail": "no"})
        r = self.client.get("/reports/directory/export", params={"file_type": "pdf"})
        self.assertEqual(r.status_code, 403)
        self.assertNotEqual(r.headers["content-type"], "application/pdf")


class ContractTests(unittest.TestCase):
    """What this service expects from core-api must match the schema core-api is tested against."""

    def test_sample_summaries_match_the_schema(self):
        v = Draft202012Validator(SCHEMA)
        v.validate(SUMMARY)
        v.validate({"group_by": ["category", "sub_city"], "filters": {"region": "Sidama"}, "total": 1,
                    "rows": [{"category": "cafe", "sub_city": "Bole", "count": 1}]})

    def test_a_response_without_total_violates_the_schema(self):
        bad = {k: v for k, v in SUMMARY.items() if k != "total"}
        self.assertTrue(list(Draft202012Validator(SCHEMA).iter_errors(bad)))

    def test_unknown_group_field_violates_the_schema(self):
        self.assertTrue(list(Draft202012Validator(SCHEMA).iter_errors({**SUMMARY, "group_by": ["name"]})))

    def test_local_copy_matches_the_one_in_docs(self):
        """In a repo checkout, the copy used here must equal docs/contracts. Skipped inside the container."""
        canonical = next(
            (parent / "docs" / "contracts" / "reports-summary.response.schema.json"
             for parent in HERE.parents
             if (parent / "docs" / "contracts" / "reports-summary.response.schema.json").exists()),
            None,
        )
        if canonical is None:
            self.skipTest("docs/contracts is not available here")
        self.assertEqual(canonical.read_text(), SCHEMA_FILE.read_text())


class HealthTests(Base):
    def test_health(self):
        r = self.client.get("/health", headers={"Accept": "text/html,application/xhtml+xml,*/*;q=0.8"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json(), {"status": "ok", "component": "report-service"})


if __name__ == "__main__":
    unittest.main()
