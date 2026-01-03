from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, case
from typing import Optional
from datetime import datetime, timedelta

from app.database import get_db
from app.routers.auth import get_current_user
from app.models.user import User
from app.models.account import Account
from app.models.transaction import Transaction
from app.models.category import Category
from app.schemas.transaction import TransactionResponse, TransactionsResponse, TransactionUpdate, CategoryInfo

router = APIRouter(prefix="/transactions", tags=["Transactions"])


@router.get("", response_model=TransactionsResponse)
async def get_transactions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    account_id: Optional[int] = Query(None, description="Filter by account"),
    category_id: Optional[int] = Query(None, description="Filter by category"),
    is_recurring: Optional[bool] = Query(None, description="Filter recurring transactions"),
    start_date: Optional[str] = Query(None, description="Start date (YYYY-MM-DD)"),
    end_date: Optional[str] = Query(None, description="End date (YYYY-MM-DD)"),
    search: Optional[str] = Query(None, description="Search by name or merchant"),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
):
    """Get transactions with optional filters."""
    # Get user's account IDs
    result = await db.execute(
        select(Account.id).where(Account.user_id == current_user.id)
    )
    account_ids = [row[0] for row in result.all()]
    
    if not account_ids:
        return TransactionsResponse(
            transactions=[],
            total_count=0,
            total_spending=0,
            total_income=0
        )
    
    # Build query
    query = select(Transaction).where(
        Transaction.account_id.in_(account_ids),
        Transaction.is_hidden == False
    )
    
    # Apply filters
    if account_id:
        if account_id not in account_ids:
            raise HTTPException(status_code=403, detail="Account not accessible")
        query = query.where(Transaction.account_id == account_id)
    
    if category_id:
        query = query.where(Transaction.category_id == category_id)
    
    if is_recurring is not None:
        query = query.where(Transaction.is_recurring == is_recurring)
    
    if start_date:
        try:
            start = datetime.strptime(start_date, "%Y-%m-%d").date()
            query = query.where(Transaction.date >= start)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid start_date format")
    
    if end_date:
        try:
            end = datetime.strptime(end_date, "%Y-%m-%d").date()
            query = query.where(Transaction.date <= end)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid end_date format")
    
    if search:
        search_pattern = f"%{search}%"
        query = query.where(
            (Transaction.name.ilike(search_pattern)) |
            (Transaction.merchant_name.ilike(search_pattern))
        )
    
    # Get total count
    count_query = select(func.count()).select_from(query.subquery())
    total_count = (await db.execute(count_query)).scalar()
    
    # Get totals
    totals_query = select(
        func.sum(case((Transaction.amount > 0, Transaction.amount), else_=0)).label("spending"),
        func.sum(case((Transaction.amount < 0, func.abs(Transaction.amount)), else_=0)).label("income")
    ).select_from(query.subquery())
    totals = (await db.execute(totals_query)).one()
    
    # Apply pagination and ordering
    query = query.order_by(Transaction.date.desc(), Transaction.id.desc())
    query = query.offset(offset).limit(limit)
    
    # Execute query with category join
    result = await db.execute(query)
    transactions = result.scalars().all()
    
    # Load categories
    transaction_responses = []
    for tx in transactions:
        # Get category if exists
        category = None
        if tx.category_id:
            cat_result = await db.execute(
                select(Category).where(Category.id == tx.category_id)
            )
            cat = cat_result.scalar_one_or_none()
            if cat:
                category = CategoryInfo(
                    id=cat.id,
                    name=cat.name,
                    icon=cat.icon,
                    color=cat.color
                )
        
        transaction_responses.append(TransactionResponse(
            id=tx.id,
            account_id=tx.account_id,
            amount=tx.amount,
            date=tx.date,
            name=tx.name,
            merchant_name=tx.merchant_name,
            category=category,
            is_recurring=tx.is_recurring,
            recurring_frequency=tx.recurring_frequency,
            payment_channel=tx.payment_channel,
            location_city=tx.location_city,
            location_state=tx.location_state,
            user_notes=tx.user_notes,
        ))
    
    return TransactionsResponse(
        transactions=transaction_responses,
        total_count=total_count,
        total_spending=totals.spending or 0,
        total_income=totals.income or 0,
    )


@router.get("/recurring", response_model=TransactionsResponse)
async def get_recurring_transactions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get all recurring transactions grouped by merchant."""
    # Get user's account IDs
    result = await db.execute(
        select(Account.id).where(Account.user_id == current_user.id)
    )
    account_ids = [row[0] for row in result.all()]
    
    if not account_ids:
        return TransactionsResponse(
            transactions=[],
            total_count=0,
            total_spending=0,
            total_income=0
        )
    
    # Get latest recurring transaction for each merchant/amount combo
    query = select(Transaction).where(
        Transaction.account_id.in_(account_ids),
        Transaction.is_recurring == True,
        Transaction.is_hidden == False
    ).order_by(Transaction.date.desc())
    
    result = await db.execute(query)
    transactions = result.scalars().all()
    
    # Deduplicate by merchant/amount
    seen = set()
    unique_transactions = []
    for tx in transactions:
        key = (tx.merchant_name or tx.name, round(tx.amount, 0))
        if key not in seen:
            seen.add(key)
            unique_transactions.append(tx)
    
    # Build response
    transaction_responses = []
    total_spending = 0
    
    for tx in unique_transactions:
        category = None
        if tx.category_id:
            cat_result = await db.execute(
                select(Category).where(Category.id == tx.category_id)
            )
            cat = cat_result.scalar_one_or_none()
            if cat:
                category = CategoryInfo(
                    id=cat.id,
                    name=cat.name,
                    icon=cat.icon,
                    color=cat.color
                )
        
        if tx.amount > 0:
            total_spending += tx.amount
        
        transaction_responses.append(TransactionResponse(
            id=tx.id,
            account_id=tx.account_id,
            amount=tx.amount,
            date=tx.date,
            name=tx.name,
            merchant_name=tx.merchant_name,
            category=category,
            is_recurring=tx.is_recurring,
            recurring_frequency=tx.recurring_frequency,
            payment_channel=tx.payment_channel,
            location_city=tx.location_city,
            location_state=tx.location_state,
            user_notes=tx.user_notes,
        ))
    
    return TransactionsResponse(
        transactions=transaction_responses,
        total_count=len(transaction_responses),
        total_spending=total_spending,
        total_income=0,
    )


@router.patch("/{transaction_id}", response_model=TransactionResponse)
async def update_transaction(
    transaction_id: int,
    data: TransactionUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a transaction (category, notes, visibility)."""
    # Get user's account IDs
    result = await db.execute(
        select(Account.id).where(Account.user_id == current_user.id)
    )
    account_ids = [row[0] for row in result.all()]
    
    # Get transaction
    result = await db.execute(
        select(Transaction).where(
            Transaction.id == transaction_id,
            Transaction.account_id.in_(account_ids)
        )
    )
    transaction = result.scalar_one_or_none()
    
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    # Update fields
    if data.category_id is not None:
        transaction.user_category_id = data.category_id
        transaction.category_id = data.category_id
    if data.user_notes is not None:
        transaction.user_notes = data.user_notes
    if data.is_hidden is not None:
        transaction.is_hidden = data.is_hidden
    
    await db.commit()
    await db.refresh(transaction)
    
    # Get category
    category = None
    if transaction.category_id:
        cat_result = await db.execute(
            select(Category).where(Category.id == transaction.category_id)
        )
        cat = cat_result.scalar_one_or_none()
        if cat:
            category = CategoryInfo(
                id=cat.id,
                name=cat.name,
                icon=cat.icon,
                color=cat.color
            )
    
    return TransactionResponse(
        id=transaction.id,
        account_id=transaction.account_id,
        amount=transaction.amount,
        date=transaction.date,
        name=transaction.name,
        merchant_name=transaction.merchant_name,
        category=category,
        is_recurring=transaction.is_recurring,
        recurring_frequency=transaction.recurring_frequency,
        payment_channel=transaction.payment_channel,
        location_city=transaction.location_city,
        location_state=transaction.location_state,
        user_notes=transaction.user_notes,
    )

