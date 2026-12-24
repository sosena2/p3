from django.db.models import Count

from apps.businesses.models import Business


GROUP_FIELDS = ("category", "sub_city", "region")
GROUP_LOOKUPS = {
    "category": "category__name",
    "sub_city": "sub_city__name",
    "region": "sub_city__region__name",
}
FILTER_FIELDS = ("category", "sub_city", "region", "status")
FILTER_LOOKUPS = {
    "category": "category__name__iexact",
    "sub_city": "sub_city__name__iexact",
    "region": "sub_city__region__name__iexact",
    "status": "status",
}


def summarize_businesses(*, group_by, filters):
    businesses = Business.objects.all()
    for field, value in filters.items():
        if value:
            businesses = businesses.filter(**{FILTER_LOOKUPS[field]: value})

    total = businesses.count()
    lookups = [GROUP_LOOKUPS[field] for field in group_by]
    grouped = (
        businesses.values(*lookups)
        .annotate(count=Count("pk"))
        .order_by(*lookups)
    )
    rows = [
        {
            **{field: row[lookup] for field, lookup in zip(group_by, lookups)},
            "count": row["count"],
        }
        for row in grouped
    ]
    return {
        "group_by": group_by,
        "filters": {field: value for field, value in filters.items() if value},
        "total": total,
        "rows": rows,
    }