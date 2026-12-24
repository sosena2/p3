from rest_framework.response import Response
from rest_framework.views import APIView

from .permissions import IsAdminRole
from .queries import FILTER_FIELDS, summarize_businesses
from .serializers import ReportSummaryQuerySerializer


class ReportSummaryView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        query = ReportSummaryQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        parameters = query.validated_data
        filters = {
            field: parameters.get(field, "")
            for field in FILTER_FIELDS
        }
        return Response(
            summarize_businesses(
                group_by=parameters["group_by"],
                filters=filters,
            )
        )