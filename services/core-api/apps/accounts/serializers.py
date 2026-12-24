
from django.contrib.auth import get_user_model
from rest_framework import serializers


User = get_user_model()


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8, style={"input_type": "password"})

    class Meta:
        model = User
        fields = ("id", "username", "email", "password", "role")
        read_only_fields = ("id", "role")

    def create(self, validated_data):
        password = validated_data.pop("password")
        return User.objects.create_user(password=password, role=User.Role.MEMBER, **validated_data)


class UserSerializer(serializers.ModelSerializer):
        class Meta:
            model = User
            fields = ("id", "username", "email", "password", "role")
            read_only_fields = ("id", "role")
            extra_kwargs = {"email": {"required": True, "allow_blank": False}}
