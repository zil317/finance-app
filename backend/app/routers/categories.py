from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional
from datetime import datetime, timedelta

from app.database import get_db
from app.routers.auth import get_current_user
from app.models.user import User
from app.models.category import Category
from app.schemas.category import CategoryResponse, CategoriesResponse
from app.services.categorization import CategorizationService

router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("", response_model=CategoriesResponse)
async def get_categories(db: AsyncSession = Depends(get_db)):
    """Get all categories."""
    result = await db.execute(select(Category).order_by(Category.name))
    categories = result.scalars().all()
    
    return CategoriesResponse(
        categories=[CategoryResponse.model_validate(cat) for cat in categories]
    )


@router.get("/spending")
async def get_spending_by_category(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    start_date: Optional[str] = Query(None, description="Start date (YYYY-MM-DD)"),
    end_date: Optional[str] = Query(None, description="End date (YYYY-MM-DD)"),
):
    """Get spending breakdown by category."""
    start = None
    end = None
    
    if start_date:
        start = datetime.strptime(start_date, "%Y-%m-%d")
    if end_date:
        end = datetime.strptime(end_date, "%Y-%m-%d")
    
    spending = await CategorizationService.get_spending_by_category(
        db, current_user.id, start, end
    )
    
    return {"spending": spending}

