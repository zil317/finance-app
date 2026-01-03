from pydantic import BaseModel
from typing import Optional, List


class CategoryResponse(BaseModel):
    id: int
    name: str
    slug: str
    icon: str
    color: str
    parent_id: Optional[int]

    class Config:
        from_attributes = True


class CategoriesResponse(BaseModel):
    categories: List[CategoryResponse]


class SpendingByCategory(BaseModel):
    category: CategoryResponse
    total_amount: float
    transaction_count: int
    percentage: float

