from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

from .models import EmailOTP
from .otp_service import issue_email_otp, verify_otp_code
from .serializers import RegisterSerializer, UserSerializer
from django.contrib.auth import get_user_model

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class VerifyEmailOTPView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get("email", "").strip()
        code = request.data.get("code", "").strip()

        if not email or len(code) != 6 or not code.isdigit():
            return Response(
                {"detail": "Enter a valid email and six-digit code."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            user = User.objects.filter(
                email__iexact=email,
                is_active=False,
            ).first()

            if not user:
                return Response(
                    {"detail": "Invalid or expired verification code."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            otp = (
                EmailOTP.objects.select_for_update()
                .filter(user=user, is_used=False)
                .order_by("-created_at")
                .first()
            )

            if not otp:
                return Response(
                    {"detail": "Invalid or expired verification code."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if otp.expires_at <= timezone.now():
                otp.is_used = True
                otp.save(update_fields=["is_used"])

                return Response(
                    {"detail": "This code has expired. Request a new one."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if otp.attempts >= 5:
                otp.is_used = True
                otp.save(update_fields=["is_used"])

                return Response(
                    {"detail": "Too many attempts. Request a new code."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            otp.attempts += 1

            if not verify_otp_code(otp, code):
                otp.save(update_fields=["attempts"])

                return Response(
                    {"detail": "Incorrect verification code."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            otp.is_used = True
            otp.save(update_fields=["attempts", "is_used"])

            user.is_active = True
            user.is_email_verified = True
            user.save(
                update_fields=["is_active", "is_email_verified"]
            )

        return Response(
            {"detail": "Email verified successfully. You can now log in."},
            status=status.HTTP_200_OK,
        )


class ResendEmailOTPView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get("email", "").strip()

        if not email:
            return Response(
                {"detail": "Email is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(
            email__iexact=email,
            is_active=False,
        ).first()

        # Return the same response whether the account exists or not.
        if user:
            latest_otp = (
                EmailOTP.objects.filter(user=user)
                .order_by("-created_at")
                .first()
            )

            cooldown = timedelta(seconds=60)

            if (
                latest_otp
                and timezone.now() - latest_otp.created_at < cooldown
            ):
                return Response(
                    {"detail": "Please wait before requesting another code."},
                    status=status.HTTP_429_TOO_MANY_REQUESTS,
                )

            issue_email_otp(user)

        return Response(
            {"detail": "If the account requires verification, a code will be sent."},
            status=status.HTTP_200_OK,
        )


class LoginView(TokenObtainPairView):
    permission_classes = [permissions.AllowAny]


class RefreshView(TokenRefreshView):
    permission_classes = [permissions.AllowAny]


class CurrentUserView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)