from datetime import datetime, timedelta
from typing import List, Optional
import plaid
from plaid.api import plaid_api
from plaid.model.link_token_create_request import LinkTokenCreateRequest
from plaid.model.link_token_create_request_user import LinkTokenCreateRequestUser
from plaid.model.item_public_token_exchange_request import ItemPublicTokenExchangeRequest
from plaid.model.accounts_get_request import AccountsGetRequest
from plaid.model.transactions_get_request import TransactionsGetRequest
from plaid.model.transactions_get_request_options import TransactionsGetRequestOptions
from plaid.model.products import Products
from plaid.model.country_code import CountryCode
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.config import get_settings
from app.models.account import Account
from app.models.transaction import Transaction

settings = get_settings()


class PlaidService:
    def __init__(self):
        configuration = plaid.Configuration(
            host=self._get_plaid_host(),
            api_key={
                'clientId': settings.plaid_client_id,
                'secret': settings.plaid_secret,
            }
        )
        api_client = plaid.ApiClient(configuration)
        self.client = plaid_api.PlaidApi(api_client)
    
    def _get_plaid_host(self) -> str:
        env_map = {
            'sandbox': plaid.Environment.Sandbox,
            'development': plaid.Environment.Development,
            'production': plaid.Environment.Production,
        }
        return env_map.get(settings.plaid_env, plaid.Environment.Sandbox)
    
    def create_link_token(self, user_id: int) -> dict:
        """Create a Plaid Link token for the user to connect their bank."""
        request = LinkTokenCreateRequest(
            user=LinkTokenCreateRequestUser(client_user_id=str(user_id)),
            client_name="Finance App",
            products=[Products("transactions")],
            country_codes=[CountryCode("US")],
            language="en",
        )
        response = self.client.link_token_create(request)
        return {
            "link_token": response.link_token,
            "expiration": response.expiration.isoformat(),
        }
    
    def exchange_public_token(self, public_token: str) -> dict:
        """Exchange public token for access token."""
        request = ItemPublicTokenExchangeRequest(public_token=public_token)
        response = self.client.item_public_token_exchange(request)
        return {
            "access_token": response.access_token,
            "item_id": response.item_id,
        }
    
    def get_accounts(self, access_token: str) -> List[dict]:
        """Get accounts for an access token."""
        request = AccountsGetRequest(access_token=access_token)
        response = self.client.accounts_get(request)
        
        accounts = []
        for account in response.accounts:
            accounts.append({
                "plaid_account_id": account.account_id,
                "name": account.name,
                "official_name": account.official_name,
                "type": account.type.value,
                "subtype": account.subtype.value if account.subtype else None,
                "current_balance": account.balances.current or 0,
                "available_balance": account.balances.available,
                "currency": account.balances.iso_currency_code or "USD",
            })
        
        institution = None
        if response.item.institution_id:
            institution = {
                "institution_id": response.item.institution_id,
            }
        
        return accounts, response.item.item_id, institution
    
    def get_transactions(
        self, 
        access_token: str, 
        start_date: datetime, 
        end_date: datetime,
        count: int = 500,
        offset: int = 0
    ) -> List[dict]:
        """Get transactions for an access token."""
        request = TransactionsGetRequest(
            access_token=access_token,
            start_date=start_date.date(),
            end_date=end_date.date(),
            options=TransactionsGetRequestOptions(
                count=count,
                offset=offset,
            )
        )
        response = self.client.transactions_get(request)
        
        transactions = []
        for tx in response.transactions:
            transactions.append({
                "plaid_transaction_id": tx.transaction_id,
                "amount": tx.amount,  # Positive = outflow, Negative = inflow
                "date": tx.date,
                "name": tx.name,
                "merchant_name": tx.merchant_name,
                "plaid_category": tx.category[0] if tx.category else None,
                "plaid_category_id": tx.category_id,
                "payment_channel": tx.payment_channel.value if tx.payment_channel else None,
                "location_city": tx.location.city if tx.location else None,
                "location_state": tx.location.region if tx.location else None,
                "pending": tx.pending,
            })
        
        return transactions, response.total_transactions
    
    async def sync_accounts(
        self, 
        db: AsyncSession, 
        user_id: int, 
        access_token: str,
        item_id: str,
        institution_name: str = None
    ) -> List[Account]:
        """Sync accounts from Plaid to database."""
        accounts_data, _, institution = self.get_accounts(access_token)
        
        synced_accounts = []
        for acc_data in accounts_data:
            # Check if account exists
            result = await db.execute(
                select(Account).where(Account.plaid_account_id == acc_data["plaid_account_id"])
            )
            existing = result.scalar_one_or_none()
            
            if existing:
                # Update existing account
                existing.current_balance = acc_data["current_balance"]
                existing.available_balance = acc_data["available_balance"]
                existing.last_synced_at = datetime.utcnow()
                synced_accounts.append(existing)
            else:
                # Create new account
                account = Account(
                    user_id=user_id,
                    plaid_account_id=acc_data["plaid_account_id"],
                    plaid_item_id=item_id,
                    access_token=access_token,
                    institution_id=institution["institution_id"] if institution else None,
                    institution_name=institution_name,
                    name=acc_data["name"],
                    official_name=acc_data["official_name"],
                    type=acc_data["type"],
                    subtype=acc_data["subtype"],
                    current_balance=acc_data["current_balance"],
                    available_balance=acc_data["available_balance"],
                    currency=acc_data["currency"],
                    last_synced_at=datetime.utcnow(),
                )
                db.add(account)
                synced_accounts.append(account)
        
        await db.commit()
        return synced_accounts
    
    async def sync_transactions(
        self,
        db: AsyncSession,
        account: Account,
        days_back: int = 90
    ) -> int:
        """Sync transactions from Plaid to database."""
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=days_back)
        
        transactions_data, total = self.get_transactions(
            account.access_token,
            start_date,
            end_date
        )
        
        synced_count = 0
        for tx_data in transactions_data:
            if tx_data["pending"]:
                continue  # Skip pending transactions
            
            # Check if transaction exists
            result = await db.execute(
                select(Transaction).where(
                    Transaction.plaid_transaction_id == tx_data["plaid_transaction_id"]
                )
            )
            existing = result.scalar_one_or_none()
            
            if not existing:
                transaction = Transaction(
                    account_id=account.id,
                    plaid_transaction_id=tx_data["plaid_transaction_id"],
                    amount=tx_data["amount"],
                    date=tx_data["date"],
                    name=tx_data["name"],
                    merchant_name=tx_data["merchant_name"],
                    plaid_category=tx_data["plaid_category"],
                    plaid_category_id=tx_data["plaid_category_id"],
                    payment_channel=tx_data["payment_channel"],
                    location_city=tx_data["location_city"],
                    location_state=tx_data["location_state"],
                )
                db.add(transaction)
                synced_count += 1
        
        await db.commit()
        return synced_count


# Singleton instance
plaid_service = PlaidService()

