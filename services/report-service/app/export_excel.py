"""Excel and CSV files from a report dict. No database, no network."""
import csv
import io

from openpyxl import Workbook
from openpyxl.styles import Font


def headers(report):
    return list(report["group_by"]) + ["count"]


def to_xlsx(report) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.title = "Directory report"
    cols = headers(report)
    ws.append(cols)
    for cell in ws[1]:
        cell.font = Font(bold=True)
    for row in report["rows"]:
        ws.append([row[c] for c in cols])
    ws.append([])
    ws.append(["TOTAL"] + [""] * (len(cols) - 2) + [report["total"]])
    ws.cell(row=ws.max_row, column=1).font = Font(bold=True)
    meta = wb.create_sheet("Filters")
    meta.append(["filter", "value"])
    for key, value in (report["filters"] or {"(none)": ""}).items():
        meta.append([key, value])
    for col in ws.columns:
        ws.column_dimensions[col[0].column_letter].width = 22
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def to_csv(report) -> str:
    out = io.StringIO()
    writer = csv.writer(out)
    cols = headers(report)
    writer.writerow(cols)
    for row in report["rows"]:
        writer.writerow([row[c] for c in cols])
    return out.getvalue()
