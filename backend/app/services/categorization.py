from typing import List, Optional, Dict
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from datetime import datetime, timedelta
from collections import defaultdict

from app.models.transaction import Transaction
from app.models.category import Category, DEFAULT_CATEGORIES


# Mapping from Plaid categories to our categories
PLAID_CATEGORY_MAP = {
    # Income
    "Payroll": "income",
    "Deposit": "income",
    "Transfer": "income",
    
    # Housing
    "Rent": "housing",
    "Mortgage": "housing",
    
    # Transportation
    "Gas Stations": "transportation",
    "Parking": "transportation",
    "Taxi": "transportation",
    "Ride Share": "transportation",
    "Public Transportation": "transportation",
    "Automotive": "transportation",
    
    # Food
    "Restaurants": "food-dining",
    "Fast Food": "food-dining",
    "Coffee Shop": "food-dining",
    "Groceries": "food-dining",
    "Food and Drink": "food-dining",
    
    # Shopping
    "Shops": "shopping",
    "Supermarkets and Groceries": "shopping",
    "General Merchandise": "shopping",
    "Clothing and Accessories": "shopping",
    "Electronics": "shopping",
    
    # Entertainment
    "Entertainment": "entertainment",
    "Recreation": "entertainment",
    "Arts and Entertainment": "entertainment",
    "Music": "entertainment",
    "Movies": "entertainment",
    "Gyms and Fitness Centers": "health-fitness",
    
    # Health
    "Healthcare": "health-fitness",
    "Pharmacies": "health-fitness",
    "Doctor": "health-fitness",
    
    # Bills
    "Utilities": "bills-utilities",
    "Phone": "bills-utilities",
    "Internet": "bills-utilities",
    "Cable": "bills-utilities",
    "Insurance": "bills-utilities",
    
    # Travel
    "Travel": "travel",
    "Airlines and Aviation Services": "travel",
    "Hotels and Motels": "travel",
    "Car Rental": "travel",
    
    # Subscriptions
    "Subscription": "subscriptions",
    "Digital Purchase": "subscriptions",
    "Streaming Services": "subscriptions",
    
    # Fees
    "Bank Fees": "fees-charges",
    "Interest": "fees-charges",
    "ATM": "fees-charges",
    "Late Fee": "fees-charges",
}


class CategorizationService:
    @staticmethod
    async def seed_categories(db: AsyncSession) -> None:
        """Seed default categories if they don't exist."""
        for cat_data in DEFAULT_CATEGORIES:
            result = await db.execute(
                select(Category).where(Category.slug == cat_data["slug"])
            )
            existing = result.scalar_one_or_none()
            
            if not existing:
                category = Category(**cat_data)
                db.add(category)
        
        await db.commit()
    
    @staticmethod
    async def get_category_by_slug(db: AsyncSession, slug: str) -> Optional[Category]:
        result = await db.execute(select(Category).where(Category.slug == slug))
        return result.scalar_one_or_none()
    
    @staticmethod
    async def categorize_transaction(db: AsyncSession, transaction: Transaction) -> Optional[int]:
        """Assign a category to a transaction based on Plaid category."""
        if not transaction.plaid_category:
            return None
        
        # Find matching category
        slug = PLAID_CATEGORY_MAP.get(transaction.plaid_category, "other")
        category = await CategorizationService.get_category_by_slug(db, slug)
        
        if category:
            transaction.category_id = category.id
            await db.commit()
            return category.id
        
        return None
    
    @staticmethod
    async def categorize_all_transactions(db: AsyncSession, account_id: int) -> int:
        """Categorize all uncategorized transactions for an account."""
        result = await db.execute(
            select(Transaction).where(
                Transaction.account_id == account_id,
                Transaction.category_id.is_(None)
            )
        )
        transactions = result.scalars().all()
        
        categorized_count = 0
        for tx in transactions:
            if await CategorizationService.categorize_transaction(db, tx):
                categorized_count += 1
        
        return categorized_count
    
    @staticmethod
    async def detect_recurring_transactions(db: AsyncSession, user_id: int) -> int:
        """Detect recurring transactions based on merchant and amount patterns."""
        from app.models.account import Account
        
        # Get all accounts for user
        result = await db.execute(
            select(Account).where(Account.user_id == user_id)
        )
        accounts = result.scalars().all()
        account_ids = [a.id for a in accounts]
        
        if not account_ids:
            return 0
        
        # Get transactions from last 90 days
        ninety_days_ago = datetime.utcnow().date() - timedelta(days=90)
        result = await db.execute(
            select(Transaction).where(
                Transaction.account_id.in_(account_ids),
                Transaction.date >= ninety_days_ago
            )
        )
        transactions = result.scalars().all()
        
        # Group by merchant and similar amount
        merchant_patterns: Dict[str, List[Transaction]] = defaultdict(list)
        for tx in transactions:
            key = (tx.merchant_name or tx.name, round(tx.amount, 0))
            merchant_patterns[key].append(tx)
        
        # Detect recurring: same merchant, similar amount, 2+ occurrences with regular interval
        recurring_count = 0
        for key, txs in merchant_patterns.items():
            if len(txs) >= 2:
                # Sort by date
                txs.sort(key=lambda t: t.date)
                
                # Check for monthly pattern (25-35 days apart)
                intervals = []
                for i in range(1, len(txs)):
                    days_diff = (txs[i].date - txs[i-1].date).days
                    intervals.append(days_diff)
                
                if not intervals:
                    continue
                
                avg_interval = sum(intervals) / len(intervals)
                
                # Determine frequency
                frequency = None
                if 6 <= avg_interval <= 8:
                    frequency = "weekly"
                elif 13 <= avg_interval <= 16:
                    frequency = "biweekly"
                elif 25 <= avg_interval <= 35:
                    frequency = "monthly"
                elif 85 <= avg_interval <= 95:
                    frequency = "quarterly"
                elif 355 <= avg_interval <= 375:
                    frequency = "yearly"
                
                if frequency:
                    for tx in txs:
                        if not tx.is_recurring:
                            tx.is_recurring = True
                            tx.recurring_frequency = frequency
                            recurring_count += 1
        
        await db.commit()
        return recurring_count
    
    @staticmethod
    async def get_spending_by_category(
        db: AsyncSession,
        user_id: int,
        start_date: datetime = None,
        end_date: datetime = None
    ) -> List[dict]:
        """Get spending breakdown by category."""
        from app.models.account import Account
        
        # Get all accounts for user
        result = await db.execute(
            select(Account).where(Account.user_id == user_id)
        )
        accounts = result.scalars().all()
        account_ids = [a.id for a in accounts]
        
        if not account_ids:
            return []
        
        # Default to last 30 days
        if not end_date:
            end_date = datetime.utcnow()
        if not start_date:
            start_date = end_date - timedelta(days=30)
        
        # Query spending by category
        result = await db.execute(
            select(
                Category,
                func.sum(Transaction.amount).label("total"),
                func.count(Transaction.id).label("count")
            )
            .join(Transaction, Transaction.category_id == Category.id)
            .where(
                Transaction.account_id.in_(account_ids),
                Transaction.date >= start_date.date(),
                Transaction.date <= end_date.date(),
                Transaction.amount > 0,  # Only spending (positive amounts)
                Transaction.is_hidden == False
            )
            .group_by(Category.id)
            .order_by(func.sum(Transaction.amount).desc())
        )
        
        rows = result.all()
        
        # Calculate total spending
        total_spending = sum(row.total for row in rows) if rows else 0
        
        spending = []
        for row in rows:
            spending.append({
                "category": {
                    "id": row.Category.id,
                    "name": row.Category.name,
                    "slug": row.Category.slug,
                    "icon": row.Category.icon,
                    "color": row.Category.color,
                },
                "total_amount": round(row.total, 2),
                "transaction_count": row.count,
                "percentage": round((row.total / total_spending) * 100, 1) if total_spending > 0 else 0,
            })
        
        return spending

