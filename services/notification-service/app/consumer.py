"""RabbitMQ consumer: receives listing events from core-api and sends the e-mails."""
import logging
import os
import signal
import sys

import pika

from .email_sender import send_email
from .logging_config import configure_logging
from .schemas import ALL_EVENTS, InvalidMessage, OtpEvent, parse_message

log = logging.getLogger("notification")

EXCHANGE = "business.events"
QUEUE = "notification.listing-events"
FAILED_QUEUE = "notification.listing-events.failed"
MAX_ATTEMPTS = 3
RETRY_DELAY_SECONDS = 5


def declare_topology(channel) -> None:
    channel.exchange_declare(exchange=EXCHANGE, exchange_type="topic", durable=True)
    channel.queue_declare(queue=FAILED_QUEUE, durable=True)
    channel.queue_declare(queue=QUEUE, durable=True, arguments={
        "x-dead-letter-exchange": "",
        "x-dead-letter-routing-key": FAILED_QUEUE,
    })
    for event in ALL_EVENTS:
        channel.queue_bind(queue=QUEUE, exchange=EXCHANGE, routing_key=event)
    channel.basic_qos(prefetch_count=1)

def _ref(event) -> str:
    if isinstance(event, OtpEvent):
        return "otp"
    return f"business {event.business_id}"

def handle_message(channel, method, properties, body) -> None:
    try:
        event = parse_message(body)
    except InvalidMessage as exc:
        log.error("rejected invalid message (%s)", type(exc).__name__)
        channel.basic_reject(delivery_tag=method.delivery_tag, requeue=False)
        return

    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            send_email(event)
        except OSError as exc:  
            log.warning("send failed for %s, %s, attempt %s/%s (%s)",
                        event.event, _ref(event), attempt, MAX_ATTEMPTS,
                        type(exc).__name__)
            if attempt < MAX_ATTEMPTS:
                channel.connection.sleep(RETRY_DELAY_SECONDS)
        except Exception as exc: 
            log.error("unexpected error for %s, %s (%s)",
                      event.event, _ref(event), type(exc).__name__)
            break
        else:
            channel.basic_ack(delivery_tag=method.delivery_tag)
            log.info("sent %s e-mail for %s", event.event, _ref(event))
            return

    log.error("giving up on %s for %s", event.event, _ref(event))
    channel.basic_reject(delivery_tag=method.delivery_tag, requeue=False)


def connect() -> pika.BlockingConnection:
    params = pika.URLParameters(
        os.getenv("RABBITMQ_URL", "amqp://guest:guest@rabbitmq:5672/"))
    params.connection_attempts = 30
    params.retry_delay = 2
    return pika.BlockingConnection(params)


def main() -> None:
    configure_logging()
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))

    connection = connect()
    channel = connection.channel()
    declare_topology(channel)
    channel.basic_consume(queue=QUEUE, on_message_callback=handle_message)
    log.info("waiting for listing events on %s", QUEUE)
    try:
        channel.start_consuming()
    finally:
        if connection.is_open:
            connection.close()


if __name__ == "__main__":
    main()