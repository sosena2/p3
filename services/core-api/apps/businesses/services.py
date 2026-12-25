import re

PHONE_PATTERN = re.compile(r"^(?:\+251[1-9]\d{8}|0[1-9]\d{8}|\+[1-9]\d{7,14})$")


def normalize_phone(phone: str) -> str:
    return re.sub(r"[\s()-]", "", (phone or "").strip())


def is_valid_phone(phone: str) -> bool:
    if not phone or not phone.strip():
        return True
    return bool(PHONE_PATTERN.match(normalize_phone(phone)))


def is_meaningful_address(address: str) -> bool:
    cleaned = " ".join((address or "").strip().split())
    if not cleaned:
        return False
    letters = re.findall(r"[^\W\d_]", cleaned, flags=re.UNICODE)
    return len(letters) >= 3


def build_geocoding_query(address: str, sub_city) -> str:
    cleaned = " ".join((address or "").strip().split())
    if not cleaned:
        return ""
    if sub_city is None:
        return f"{cleaned}, Ethiopia"
    return f"{cleaned}, {sub_city.name}, {sub_city.region.name}, Ethiopia"
