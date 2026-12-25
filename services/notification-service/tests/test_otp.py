import json

import pytest

from app.email_sender import build_email
from app.schemas import InvalidMessage, OtpEvent, parse_message


def _body(**overrides):
    data = {"username": "newmember", "code": "123456", "expires_in_minutes": 5}
    data.update(overrides)
    return json.dumps({
        "event": "email_otp_requested",
        "recipient": "new.member@example.com",
        "data": data,
    }).encode()


def test_valid_otp_message_is_parsed():
    event = parse_message(_body())
    assert isinstance(event, OtpEvent)
    assert event.code == "123456"
    assert event.expires_in_minutes == 5


def test_otp_email_contains_code_but_not_in_subject():
    message = build_email(parse_message(_body()))
    assert "123456" not in message["Subject"]
    assert "123456" in message.get_body(("plain",)).get_content()
    assert "123456" in message.get_body(("html",)).get_content()


def test_otp_code_is_hidden_from_repr():
    assert "123456" not in repr(parse_message(_body()))


@pytest.mark.parametrize("bad", [
    {"code": "12345"}, {"code": "abcdef"}, {"code": 123456},
    {"expires_in_minutes": 0}, {"expires_in_minutes": "5"},
    {"username": "  "},
])
def test_invalid_otp_payloads_are_rejected(bad):
    with pytest.raises(InvalidMessage):
        parse_message(_body(**bad))


def test_html_in_username_is_escaped():
    message = build_email(parse_message(_body(username="<script>x</script>")))
    html = message.get_body(("html",)).get_content()
    assert "<script>" not in html