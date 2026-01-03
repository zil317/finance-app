from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


class AccountResponse(BaseModel):
    id: int
    institution_name: Optional[str]
    name: Optional[str]
    official_name: Optional[str]
    type: Optional[str]
    subtype: Optional[str]
    current_balance: float
    available_balance: Optional[float]
    currency: str
    last_synced_at: Optional[datetime]

    class Config:
        from_attributes = True


class AccountsResponse(BaseModel):
    accounts: List[AccountResponse]
    total_balance: float

