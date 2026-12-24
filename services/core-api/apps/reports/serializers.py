from rest_framework import serializers

from .queries import GROUP_FIELDS


class ReportSummaryQuerySerializer(serializers.Serializer):
    group_by = serializers.CharField(required=False, allow_blank=True, default="category")
    category = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)
    sub_city = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)
    region = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)
    # Optional: restrict the report to one listing status (default: all statuses, as the contract says).
    status = serializers.ChoiceField(choices=["approved", "pending", "rejected"], required=False, allow_blank=True)

    def validate_group_by(self, value):
        fields = [field.strip() for field in (value or "category").split(",") if field.strip()]
        if (
            not fields
            or set(fields) - set(GROUP_FIELDS)
            or len(fields) != len(set(fields))
        ):
            allowed = ", ".join(GROUP_FIELDS)
            raise serializers.ValidationError(
                f"Must be unique comma-separated values from: {allowed}."
            )
        return fields