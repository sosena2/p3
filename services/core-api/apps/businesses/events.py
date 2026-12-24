import json
import logging
import os

import pika
from django.db import transaction

log = logging.getLogger("core_api.events")

EXCHANGE = "business.events"


def publish_listing_event(event, recipient, business_id, business_name, reason=""):
    data = {"business_id": business_id, "business_name": business_name}
    if reason:
        data["reason"] = reason
    body = {"event": event, "recipient": recipient, "data": data}
    try:
        connection = pika.BlockingConnection(pika.URLParameters(
            os.getenv("RABBITMQ_URL", "amqp://guest:guest@rabbitmq:5672/")))
        try:
            channel = connection.channel()
            channel.exchange_declare(exchange=EXCHANGE, exchange_type="topic", durable=True)
            channel.basic_publish(
                exchange=EXCHANGE,
                routing_key=event,
                body=json.dumps(body),
                properties=pika.BasicProperties(content_type="application/json", delivery_mode=2),
            )
        finally:
            connection.close()
        log.info("published %s for business %s", event, business_id)
    except Exception:
        log.exception("could not publish %s for business %s", event, business_id)


def notify_listing(event, business, reason=""):
    recipient = business.owner.email
    if not recipient:
        log.warning("owner of business %s has no e-mail; %s not sent", business.id, event)
        return
    business_id, business_name = business.id, business.name
    transaction.on_commit(lambda: publish_listing_event(
        event, recipient, business_id, business_name, reason))