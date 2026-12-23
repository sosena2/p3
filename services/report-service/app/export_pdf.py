"""PDF file from a report dict (reportlab)."""
import io
from datetime import datetime

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from .export_excel import headers

TITLE = "Ethiopian Business Directory: businesses report"


def to_pdf(report) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, title=TITLE, leftMargin=40, rightMargin=40, topMargin=40, bottomMargin=40)
    styles = getSampleStyleSheet()
    filters = ", ".join(f"{k} = {v}" for k, v in report["filters"].items()) or "none"
    story = [
        Paragraph(TITLE, styles["Title"]),
        Paragraph(f"Grouped by: {', '.join(report['group_by'])}", styles["Normal"]),
        Paragraph(f"Filters: {filters}", styles["Normal"]),
        Paragraph(f"Generated: {datetime.now():%Y-%m-%d %H:%M}", styles["Normal"]),
        Spacer(1, 14),
    ]
    cols = headers(report)
    data = [[c.replace("_", " ").title() for c in cols]]
    data += [[str(row[c]) for c in cols] for row in report["rows"]]
    data.append(["Total"] + [""] * (len(cols) - 2) + [str(report["total"])])
    table = Table(data, repeatRows=1)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E8E8E8")),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.grey),
        ("ALIGN", (-1, 0), (-1, -1), "RIGHT"),
    ]))
    story.append(table)
    doc.build(story)
    return buf.getvalue()
