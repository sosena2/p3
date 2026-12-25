import hashlib
import hmac
import secrets

from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone

from .models import EmailOTP
from .events import notify_email_otp

OTP_EXPIRY_MINUTES = 5


def _hash_otp(code):
    """Hash the OTP using the Django secret key as a server-side secret."""
    return hmac.new(
        settings.SECRET_KEY.encode(),
        code.encode(),
        hashlib.sha256,
    ).hexdigest()


def issue_email_otp(user):
    code = f"{secrets.randbelow(1_000_000):06d}"

    EmailOTP.objects.filter(
        user=user,
        is_used=False,
    ).update(is_used=True)

    EmailOTP.objects.create(
        user=user,
        code_hash=_hash_otp(code),
        expires_at=timezone.now()
        + timezone.timedelta(minutes=OTP_EXPIRY_MINUTES),
    )

    notify_email_otp(user, code, OTP_EXPIRY_MINUTES)


def verify_otp_code(otp_record, submitted_code):
    submitted_hash = _hash_otp(submitted_code)

    return hmac.compare_digest(
        otp_record.code_hash,
        submitted_hash,
    )