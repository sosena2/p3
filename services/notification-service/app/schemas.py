"""Message format agreed with core-api (docs/contracts/notification.asyncapi.yaml)."""
import json
from dataclasses import dataclass

EVENTS = ("listing_submitted", "listing_approved", "listing_rejected")


class InvalidMessage(ValueError):
    """The message does not follow the contract, so retrying cannot help."""


@dataclass(frozen=True)
class ListingEvent:
    event: str
    recipient: str
    business_id: int
    business_name: str
    reason: str = ""


def parse_message(body: bytes) -> ListingEvent:
    try:
        payload = json.loads(body)
        event = payload["event"]
        recipient = payload["recipient"]
        data = payload["data"]
        business_id = data["business_id"]
        business_name = data["business_name"]
        reason = data.get("reason") or ""
    except (ValueError, KeyError, TypeError, AttributeError) as exc:
        raise InvalidMessage(f"malformed message: {exc!r}") from exc

    if event not in EVENTS:
        raise InvalidMessage(f"unknown event: {event!r}")
    if (not isinstance(recipient, str) or "@" not in recipient
            or any(c in recipient for c in "\r\n,; ")):
        raise InvalidMessage("recipient must be a single e-mail address")
    if type(business_id) is not int:
        raise InvalidMessage("data.business_id must be an integer")
    if not isinstance(business_name, str) or not business_name.strip():
        raise InvalidMessage("data.business_name must be a non-empty string")
    if not isinstance(reason, str):
        raise InvalidMessage("data.reason must be a string")

    # Collapse whitespace so a name can never break the e-mail subject header.
    return ListingEvent(event, recipient, business_id,
                        " ".join(business_name.split()), reason.strip())