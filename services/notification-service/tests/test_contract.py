import json
import os
from pathlib import Path

import yaml

from app.email_sender import build_email
from app.schemas import ALL_EVENTS, ListingEvent, parse_message


if "NOTIFICATION_CONTRACT_PATH" in os.environ:
    CONTRACT = Path(os.environ["NOTIFICATION_CONTRACT_PATH"])
else:
    CONTRACT = (
        Path(__file__).resolve().parents[3]
        / "docs"
        / "contracts"
        / "notification.asyncapi.yaml"
    )


def test_contract_and_consumer_agree():
    channels = yaml.safe_load(
        CONTRACT.read_text(encoding="utf-8-sig")
    )["channels"]

    assert set(channels) == set(ALL_EVENTS)

    for name, channel in channels.items():
        for example in channel["publish"]["message"]["examples"]:
            event = parse_message(
                json.dumps(example["payload"]).encode()
            )
            assert event.event == name
            message = build_email(event)
            if isinstance(event, ListingEvent):
                assert event.business_name in message["Subject"]
            else:
                body = message.get_body(("plain",)).get_content()
                assert event.code in body
                assert event.code not in message["Subject"]