"""report-service: report data, filter options and PDF/Excel/CSV export. No database.

Gets grouped counts from core-api (GET /api/reports/summary, admin only), forwarding the caller's token.
core-api decides who is an admin; its 401 / 403 / 400 answers are relayed unchanged.
"""
import logging
from typing import Dict, Optional

from fastapi import FastAPI, Header, HTTPException, Query
from fastapi.responses import JSONResponse, Response

from . import core_client, export_excel, export_pdf
from .logging_config import setup_logging
from .schemas import FILE_TYPES, GROUP_FIELDS, DirectoryReport, FilterOptions, Health, parse_group_by

setup_logging()
log = logging.getLogger(__name__)

app = FastAPI(
    title="report-service API",
    version="1.0.0",
    description="Directory reports, filter options and PDF/Excel/CSV export. Calls core-api; admin only.",
)


STATUSES = ("approved", "pending", "rejected")


def _core_params(group_by: Optional[str], category: str, sub_city: str, region: str,
                 status: str = "") -> Dict[str, str]:
    try:
        fields = parse_group_by(group_by)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    if status and status not in STATUSES:
        raise HTTPException(status_code=400, detail=f"status must be one of: {', '.join(STATUSES)}")
    params = {"group_by": ",".join(fields)}
    for name, value in (("category", category), ("sub_city", sub_city), ("region", region), ("status", status)):
        if value:
            params[name] = value
    return params


def _fetch(params: Dict[str, str], authorization: Optional[str]):
    """Returns (data, None) or (None, error_response) to send back as-is."""
    try:
        resp = core_client.get_summary(params, authorization)
    except core_client.CoreApiUnavailable:
        return None, JSONResponse({"detail": "core-api is unavailable"}, status_code=502)
    if resp.status_code != 200:
        try:
            body = resp.json()
        except ValueError:
            body = {"detail": "core-api refused the request"}
        return None, JSONResponse(body, status_code=resp.status_code)
    try:
        return resp.json(), None
    except ValueError:
        log.error("core-api returned a non-JSON summary")
        return None, JSONResponse({"detail": "unexpected response from core-api"}, status_code=502)


@app.get("/health", response_model=Health, tags=["system"])
def health():
    return {"status": "ok", "component": "report-service"}


@app.get("/reports/directory", response_model=DirectoryReport, response_model_exclude_none=True, tags=["reports"],
         summary="Businesses grouped by category and/or area (admin only)")
def directory(group_by: Optional[str] = Query(None, description="Comma list of category, sub_city, region. Default: category"),
              category: str = "", sub_city: str = "", region: str = "",
              status: str = Query("", description="Optional: approved, pending or rejected (default: all)"),
              authorization: Optional[str] = Header(None)):
    params = _core_params(group_by, category, sub_city, region, status)
    data, error = _fetch(params, authorization)
    return error or data


@app.get("/reports/filters", response_model=FilterOptions, tags=["reports"],
         summary="Values for the dashboard filter dropdowns (admin only)")
def filters(authorization: Optional[str] = Header(None)):
    options = {}
    for field in GROUP_FIELDS:
        data, error = _fetch({"group_by": field}, authorization)
        if error:
            return error
        options[field] = sorted({row[field] for row in data["rows"] if row.get(field)})
    return options


@app.get("/reports/directory/export", tags=["reports"],
         summary="Download the report as Excel, PDF or CSV (admin only)",
         response_class=Response, responses={200: {"content": {"application/octet-stream": {}}}})
def export(group_by: Optional[str] = None, category: str = "", sub_city: str = "", region: str = "",
           status: str = "",
           file_type: str = Query("xlsx", description="xlsx (default), pdf or csv"),
           authorization: Optional[str] = Header(None)):
    if file_type not in FILE_TYPES:
        raise HTTPException(status_code=400, detail=f"file_type must be one of: {', '.join(FILE_TYPES)}")
    params = _core_params(group_by, category, sub_city, region, status)
    data, error = _fetch(params, authorization)
    if error:
        return error
    if file_type == "pdf":
        body, media = export_pdf.to_pdf(data), "application/pdf"
    elif file_type == "csv":
        body, media = export_excel.to_csv(data), "text/csv"
    else:
        body = export_excel.to_xlsx(data)
        media = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    return Response(content=body, media_type=media,
                    headers={"Content-Disposition": f'attachment; filename="directory_report.{file_type}"'})
