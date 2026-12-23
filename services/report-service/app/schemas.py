from typing import Dict, List, Optional

from pydantic import BaseModel

GROUP_FIELDS = ("category", "sub_city", "region")
FILE_TYPES = ("xlsx", "pdf", "csv")


def parse_group_by(raw: Optional[str]) -> List[str]:
    """'category,sub_city' -> ['category', 'sub_city']; rejects unknown or repeated fields."""
    fields = [f.strip() for f in (raw or "category").split(",") if f.strip()]
    if not fields or set(fields) - set(GROUP_FIELDS) or len(set(fields)) != len(fields):
        raise ValueError(f"group_by must be unique values from: {', '.join(GROUP_FIELDS)}")
    return fields


class SummaryRow(BaseModel):
    category: Optional[str] = None
    sub_city: Optional[str] = None
    region: Optional[str] = None
    count: int


class DirectoryReport(BaseModel):
    group_by: List[str]
    filters: Dict[str, str]
    total: int
    rows: List[SummaryRow]


class FilterOptions(BaseModel):
    category: List[str]
    sub_city: List[str]
    region: List[str]


class Health(BaseModel):
    status: str
    component: str
