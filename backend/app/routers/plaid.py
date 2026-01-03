from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.routers.auth import get_current_user
from app.models.user import User
from app.schemas.plaid import PlaidLinkToken, PlaidExchangeToken
from app.services.plaid_service import plaid_service
from app.services.categorization import CategorizationService

router = APIRouter(prefix="/plaid", tags=["Plaid"])


@router.post("/link-token", response_model=PlaidLinkToken)
async def create_link_token(current_user: User = Depends(get_current_user)):
    """Create a Plaid Link token for connecting a bank account."""
    try:
        result = plaid_service.create_link_token(current_user.id)
        return PlaidLinkToken(**result)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create link token: {str(e)}"
        )


@router.post("/exchange-token")
async def exchange_public_token(
    data: PlaidExchangeToken,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Exchange public token for access token and sync accounts."""
    try:
        # Exchange token
        result = plaid_service.exchange_public_token(data.public_token)
        access_token = result["access_token"]
        item_id = result["item_id"]
        
        # Sync accounts
        accounts = await plaid_service.sync_accounts(
            db=db,
            user_id=current_user.id,
            access_token=access_token,
            item_id=item_id,
            institution_name="Connected Bank"  # Plaid sandbox doesn't always return this
        )
        
        # Sync transactions for each account
        total_transactions = 0
        for account in accounts:
            count = await plaid_service.sync_transactions(db, account)
            total_transactions += count
            
            # Categorize transactions
            await CategorizationService.categorize_all_transactions(db, account.id)
        
        # Detect recurring transactions
        await CategorizationService.detect_recurring_transactions(db, current_user.id)
        
        return {
            "success": True,
            "accounts_synced": len(accounts),
            "transactions_synced": total_transactions,
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to exchange token: {str(e)}"
        )


@router.post("/sync")
async def sync_transactions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Manually sync all accounts and transactions."""
    from sqlalchemy import select
    from app.models.account import Account
    
    # Get all accounts for user
    result = await db.execute(
        select(Account).where(Account.user_id == current_user.id)
    )
    accounts = result.scalars().all()
    
    if not accounts:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No connected accounts found"
        )
    
    total_transactions = 0
    for account in accounts:
        # Sync account balances
        await plaid_service.sync_accounts(
            db=db,
            user_id=current_user.id,
            access_token=account.access_token,
            item_id=account.plaid_item_id,
            institution_name=account.institution_name
        )
        
        # Sync transactions
        count = await plaid_service.sync_transactions(db, account)
        total_transactions += count
        
        # Categorize new transactions
        await CategorizationService.categorize_all_transactions(db, account.id)
    
    # Re-detect recurring transactions
    await CategorizationService.detect_recurring_transactions(db, current_user.id)
    
    return {
        "success": True,
        "accounts_synced": len(accounts),
        "new_transactions": total_transactions,
    }

