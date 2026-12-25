import os
import smtplib
import ssl
from email.message import EmailMessage
from pathlib import Path

from jinja2 import Environment, FileSystemLoader

from .schemas import ListingEvent, OtpEvent


_templates = Environment(
    loader=FileSystemLoader(Path(__file__).parent / "templates"),
    autoescape=True,
)

SUBJECTS = {
    "listing_submitted": "We received your listing: {name}",
    "listing_approved": "Your listing was approved: {name}",
    "listing_rejected": "Your listing was not approved: {name}",
}
OTP_SUBJECT = "Your P3 Directory verification code"


def build_email(event: ListingEvent | OtpEvent) -> EmailMessage:
    message = EmailMessage()
    message["From"] = os.getenv("MAIL_FROM", "no-reply@directory.local")
    message["To"] = event.recipient

    if isinstance(event, OtpEvent):
        message["Subject"] = OTP_SUBJECT  
        message.set_content(
            f"Hello {event.username},\n\n"
            f"Your P3 verification code is: {event.code}\n\n"
            f"This code expires in {event.expires_in_minutes} minutes. "
            "If you did not request it, ignore this email.\n")
        message.add_alternative(
            _templates.get_template("email_otp_requested.html").render(
                username=event.username,
                code=event.code,
                expires_in_minutes=event.expires_in_minutes),
            subtype="html")
        return message

    message["Subject"] = SUBJECTS[event.event].format(name=event.business_name)

    text = (f"{message['Subject']}\n"
            + (f"Reason: {event.reason}\n" if event.reason else ""))
    message.set_content(text)

    html = _templates.get_template(f"{event.event}.html").render(
        business_name=event.business_name,
        reason=event.reason,
    )
    message.add_alternative(html, subtype="html")
    return message


def send_email(event: ListingEvent | OtpEvent) -> None:
    host = os.getenv("SMTP_HOST", "mailhog")
    port = int(os.getenv("SMTP_PORT", "1025"))
    user = os.getenv("SMTP_USER")
    password = os.getenv("SMTP_PASSWORD")

    with smtplib.SMTP(host, port, timeout=10) as smtp:
        if user:
            smtp.starttls(context=ssl.create_default_context())
            smtp.login(user, password)
        smtp.send_message(build_email(event))