import hashlib
import hmac
import secrets

from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone

from .models import EmailOTP


OTP_EXPIRY_MINUTES = 5


def _hash_otp(code):
    """Hash the OTP using the Django secret key as a server-side secret."""
    return hmac.new(
        settings.SECRET_KEY.encode(),
        code.encode(),
        hashlib.sha256,
    ).hexdigest()


def issue_email_otp(user):
    """Invalidate previous codes, create a new OTP, and email it."""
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

    send_mail(
        subject="Verify your P3 Directory email",
        message=(
            f"Hello {user.username},\n\n"
            f"Your P3 verification code is: {code}\n\n"
            "This code expires in 5 minutes. "
            "If you did not request this code, ignore this email."
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )


def verify_otp_code(otp_record, submitted_code):
    """Compare the submitted OTP with the stored hash."""
    submitted_hash = _hash_otp(submitted_code)

    return hmac.compare_digest(
        otp_record.code_hash,
        submitted_hash,
    )