import json
from unittest.mock import MagicMock

import pytest

from app import consumer

VALID = {
    "event": "listing_approved",
    "recipient": "owner@example.com",
    "data": {"business_id": 12, "business_name": "Abeba Cafe"},
}


def deliver(body):
    channel = MagicMock()
    consumer.handle_message(channel, MagicMock(delivery_tag=1), None, body)
    return channel


def test_valid_message_is_sent_and_acknowledged(monkeypatch):
    send = MagicMock()
    monkeypatch.setattr(consumer, "send_email", send)

    channel = deliver(json.dumps(VALID).encode())

    send.assert_called_once()
    channel.basic_ack.assert_called_once_with(delivery_tag=1)


@pytest.mark.parametrize("body", [
    b"not json",
    b"[]",
    json.dumps({**VALID, "event": "listing_deleted"}).encode(),
    json.dumps({**VALID, "recipient": "a@x.com,b@x.com"}).encode(),
    json.dumps({**VALID, "data": {"business_id": "12"}}).encode(),
])
def test_invalid_message_is_rejected_without_sending(monkeypatch, body):
    send = MagicMock()
    monkeypatch.setattr(consumer, "send_email", send)

    channel = deliver(body)

    send.assert_not_called()
    channel.basic_reject.assert_called_once_with(delivery_tag=1, requeue=False)


def test_temporary_mail_failure_is_retried(monkeypatch):
    send = MagicMock(side_effect=[ConnectionRefusedError(), None])
    monkeypatch.setattr(consumer, "send_email", send)

    channel = deliver(json.dumps(VALID).encode())

    assert send.call_count == 2
    channel.basic_ack.assert_called_once_with(delivery_tag=1)


def test_gives_up_after_max_attempts(monkeypatch):
    send = MagicMock(side_effect=ConnectionRefusedError())
    monkeypatch.setattr(consumer, "send_email", send)

    channel = deliver(json.dumps(VALID).encode())

    assert send.call_count == consumer.MAX_ATTEMPTS
    channel.basic_ack.assert_not_called()
    channel.basic_reject.assert_called_once_with(delivery_tag=1, requeue=False)