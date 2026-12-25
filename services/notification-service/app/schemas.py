import json
from dataclasses import dataclass, field

EVENTS = ("listing_submitted", "listing_approved", "listing_rejected")
OTP_EVENTS = ("email_otp_requested",)
ALL_EVENTS = EVENTS + OTP_EVENTS


class InvalidMessage(ValueError):
    """The message does not follow the contract, so retrying cannot help."""


@dataclass(frozen=True)
class ListingEvent:
    event: str
    recipient: str
    business_id: int
    business_name: str
    reason: str = ""


@dataclass(frozen=True)
class OtpEvent:
    event: str
    recipient: str
    username: str
    code: str = field(repr=False) 
    expires_in_minutes: int


def _parse_listing(event: str, recipient: str, data) -> ListingEvent:
    try:
        business_id = data["business_id"]
        business_name = data["business_name"]
        reason = data.get("reason") or ""
    except (KeyError, TypeError, AttributeError) as exc:
        raise InvalidMessage(f"malformed message: {exc!r}") from exc

    if type(business_id) is not int:
        raise InvalidMessage("data.business_id must be an integer")
    if not isinstance(business_name, str) or not business_name.strip():
        raise InvalidMessage("data.business_name must be a non-empty string")
    if not isinstance(reason, str):
        raise InvalidMessage("data.reason must be a string")

    
    return ListingEvent(event, recipient, business_id,
                        " ".join(business_name.split()), reason.strip())


def _parse_otp(event: str, recipient: str, data) -> OtpEvent:
    try:
        username = data["username"]
        code = data["code"]
        expires = data["expires_in_minutes"]
    except (KeyError, TypeError, AttributeError) as exc:
        raise InvalidMessage(f"malformed message: {exc!r}") from exc

    if not isinstance(username, str) or not username.strip():
        raise InvalidMessage("data.username must be a non-empty string")
    if not isinstance(code, str) or len(code) != 6 or not code.isdigit():
        raise InvalidMessage("data.code must be a six-digit string")
    if type(expires) is not int or not 1 <= expires <= 60:
        raise InvalidMessage("data.expires_in_minutes must be an integer from 1 to 60")

    return OtpEvent(event, recipient, " ".join(username.split()), code, expires)


def parse_message(body: bytes):
    try:
        payload = json.loads(body)
        event = payload["event"]
        recipient = payload["recipient"]
        data = payload["data"]
    except (ValueError, KeyError, TypeError, AttributeError) as exc:
        raise InvalidMessage(f"malformed message: {exc!r}") from exc

    if event not in ALL_EVENTS:
        raise InvalidMessage(f"unknown event: {event!r}")
    if (not isinstance(recipient, str) or "@" not in recipient
            or any(c in recipient for c in "\r\n,; ")):
        raise InvalidMessage("recipient must be a single e-mail address")

    if event in OTP_EVENTS:
        return _parse_otp(event, recipient, data)
    return _parse_listing(event, recipient, data)