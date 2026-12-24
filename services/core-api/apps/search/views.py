from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from .queries import search_businesses
from .serializers import SearchQuerySerializer, SearchResultSerializer


class BusinessSearchView(APIView):
    # Public endpoint: ignore any Authorization header, so an expired or invalid token
    # (for example from a logged-in user) can never turn a public search into a 401.
    authentication_classes = []
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        query = SearchQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        parameters = query.validated_data
        businesses = search_businesses(
            latitude=parameters["latitude"],
            longitude=parameters["longitude"],
            radius_km=parameters["radius_km"],
            category=parameters.get("category"),
            limit=parameters["limit"],
        )
        return Response(SearchResultSerializer(businesses, many=True).data)
