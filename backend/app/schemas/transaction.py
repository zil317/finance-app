from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional, List


class CategoryInfo(BaseModel):
    id: int
    name: str
    icon: str
    color: str

    class Config:
        from_attributes = True


class TransactionResponse(BaseModel):
    id: int
    account_id: int
    amount: float
    date: date
    name: str
    merchant_name: Optional[str]
    category: Optional[CategoryInfo]
    is_recurring: bool
    recurring_frequency: Optional[str]
    payment_channel: Optional[str]
    location_city: Optional[str]
    location_state: Optional[str]
    user_notes: Optional[str]

    class Config:
        from_attributes = True


class TransactionsResponse(BaseModel):
    transactions: List[TransactionResponse]
    total_count: int
    total_spending: float
    total_income: float


class TransactionUpdate(BaseModel):
    category_id: Optional[int] = None
    user_notes: Optional[str] = None
    is_hidden: Optional[bool] = None

