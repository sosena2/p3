from app import email_sender
from app.schemas import ListingEvent


def make_event(event="listing_approved", name="Abeba Cafe", reason=""):
    return ListingEvent(event, "owner@example.com", 12, name, reason)


def html_of(message):
    return message.get_body(preferencelist=("html",)).get_content()


def test_every_event_builds_an_email():
    for name in email_sender.SUBJECTS:
        message = email_sender.build_email(make_event(name))
        assert message["To"] == "owner@example.com"
        assert "Abeba Cafe" in message["Subject"]
        assert "Abeba Cafe" in html_of(message)


def test_rejection_shows_the_reason():
    message = email_sender.build_email(
        make_event("listing_rejected", reason="Address is incomplete"))
    assert "Address is incomplete" in html_of(message)


def test_business_name_is_escaped_in_html():
    message = email_sender.build_email(make_event(name="<script>x</script>"))
    assert "<script>" not in html_of(message)


def test_send_email_uses_configured_server(monkeypatch):
    sent = []

    class FakeSMTP:
        def __init__(self, host, port, timeout):
            self.address = (host, port)

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def send_message(self, message):
            sent.append((self.address, message["To"]))

    monkeypatch.setenv("SMTP_HOST", "mail.test")
    monkeypatch.setenv("SMTP_PORT", "2525")
    monkeypatch.setattr(email_sender.smtplib, "SMTP", FakeSMTP)

    email_sender.send_email(make_event())

    assert sent == [(("mail.test", 2525), "owner@example.com")]