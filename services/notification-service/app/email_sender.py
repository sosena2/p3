import os
import smtplib
from email.message import EmailMessage
from pathlib import Path

from jinja2 import Environment, FileSystemLoader

from .schemas import ListingEvent

# autoescape: business names are typed by users and must not become HTML.
_templates = Environment(
    loader=FileSystemLoader(Path(__file__).parent / "templates"),
    autoescape=True,
)

SUBJECTS = {
    "listing_submitted": "We received your listing: {name}",
    "listing_approved": "Your listing was approved: {name}",
    "listing_rejected": "Your listing was not approved: {name}",
}


def build_email(event: ListingEvent) -> EmailMessage:
    message = EmailMessage()
    message["From"] = os.getenv("MAIL_FROM", "no-reply@directory.local")
    message["To"] = event.recipient
    message["Subject"] = SUBJECTS[event.event].format(name=event.business_name)

    text = (f"{message['Subject']}\n\nListing ID: {event.business_id}\n"
            + (f"Reason: {event.reason}\n" if event.reason else ""))
    message.set_content(text)

    html = _templates.get_template(f"{event.event}.html").render(
        business_name=event.business_name,
        business_id=event.business_id,
        reason=event.reason,
    )
    message.add_alternative(html, subtype="html")
    return message


def send_email(event: ListingEvent) -> None:
    host = os.getenv("SMTP_HOST", "mailhog")
    port = int(os.getenv("SMTP_PORT", "1025"))
    with smtplib.SMTP(host, port, timeout=10) as smtp:
        smtp.send_message(build_email(event))