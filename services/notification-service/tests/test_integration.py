import json
import os
import subprocess
import sys
import time
import uuid
from pathlib import Path
from urllib.request import urlopen

import pika
import pytest

from app import consumer

MAILHOG_URL = os.getenv("MAILHOG_URL")
SERVICE_DIR = Path(__file__).resolve().parents[1]

pytestmark = pytest.mark.skipif(not MAILHOG_URL, reason="needs RabbitMQ and MailHog")


def emails_to(address):
    with urlopen(f"{MAILHOG_URL}/api/v2/search?kind=to&query={address}", timeout=5) as r:
        return json.load(r)["total"]


def test_published_event_arrives_as_email():
    recipient = f"{uuid.uuid4().hex}@example.com"
    connection = pika.BlockingConnection(pika.URLParameters(os.environ["RABBITMQ_URL"]))
    channel = connection.channel()
    consumer.declare_topology(channel)
    channel.basic_publish(
        exchange=consumer.EXCHANGE,
        routing_key="listing_approved",
        body=json.dumps({
            "event": "listing_approved",
            "recipient": recipient,
            "data": {"business_id": 12, "business_name": "Abeba Cafe"},
        }),
        properties=pika.BasicProperties(delivery_mode=2),
    )
    connection.close()

    service = subprocess.Popen([sys.executable, "-m", "app.consumer"], cwd=SERVICE_DIR)
    try:
        deadline = time.time() + 20
        while emails_to(recipient) == 0 and time.time() < deadline:
            time.sleep(0.5)
        assert emails_to(recipient) == 1
    finally:
        service.terminate()
        service.wait(timeout=10)