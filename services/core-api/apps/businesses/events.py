import json
import logging
import os

import pika
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction

log = logging.getLogger("core_api.events")

EXCHANGE = "business.events"
ALLOWED_EVENTS = ("listing_submitted", "listing_approved", "listing_rejected")


def is_valid_recipient_email(recipient: str) -> bool:
    cleaned = (recipient or "").strip()
    if not cleaned:
        return False
    try:
        validate_email(cleaned)
    except ValidationError:
        return False
    return True


def publish_listing_event(event, recipient, business_id, business_name, reason=""):
    if event not in ALLOWED_EVENTS:
        raise ValueError(f"Unsupported listing event: {event}")

    cleaned_recipient = (recipient or "").strip()
    if not is_valid_recipient_email(cleaned_recipient):
        log.warning("invalid owner e-mail for business %s; %s not sent", business_id, event)
        return False

    data = {"business_id": business_id, "business_name": business_name}
    if reason:
        data["reason"] = reason
    body = {"event": event, "recipient": cleaned_recipient, "data": data}
    try:
        connection = pika.BlockingConnection(
            pika.URLParameters(
                os.getenv("RABBITMQ_URL", "amqp://guest:guest@rabbitmq:5672/")
            )
        )
        try:
            channel = connection.channel()
            channel.exchange_declare(
                exchange=EXCHANGE, exchange_type="topic", durable=True
            )
            channel.basic_publish(
                exchange=EXCHANGE,
                routing_key=event,
                body=json.dumps(body),
                properties=pika.BasicProperties(
                    content_type="application/json",
                    delivery_mode=2,
                ),
            )
        finally:
            connection.close()
        log.info("published %s for business %s", event, business_id)
        return True
    except Exception:
        log.exception("could not publish %s for business %s", event, business_id)
        return False


def notify_listing(event, business, reason=""):
    recipient = getattr(business.owner, "email", "") or ""
    if not is_valid_recipient_email(recipient):
        log.warning(
            "owner of business %s has no valid e-mail; %s not sent",
            business.id,
            event,
        )
        return
    business_id, business_name = business.id, business.name
    cleaned_recipient = recipient.strip()
    transaction.on_commit(
        lambda: publish_listing_event(
            event, cleaned_recipient, business_id, business_name, reason
        )
    )
