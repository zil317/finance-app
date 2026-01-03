from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, ForeignKey, Date
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base


class Transaction(Base):
    __tablename__ = "transactions"
    
    id = Column(Integer, primary_key=True, index=True)
    account_id = Column(Integer, ForeignKey("accounts.id"), nullable=False)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=True)
    
    # Plaid identifiers
    plaid_transaction_id = Column(String, unique=True, index=True)
    
    # Transaction details
    amount = Column(Float, nullable=False)  # Positive = outflow (spending), Negative = inflow (income)
    date = Column(Date, nullable=False)
    name = Column(String, nullable=False)  # Merchant name or description
    merchant_name = Column(String, nullable=True)
    
    # Plaid categorization
    plaid_category = Column(String, nullable=True)
    plaid_category_id = Column(String, nullable=True)
    
    # Payment details
    payment_channel = Column(String, nullable=True)  # online, in store, other
    
    # Recurring detection
    is_recurring = Column(Boolean, default=False)
    recurring_frequency = Column(String, nullable=True)  # weekly, monthly, yearly
    
    # Location (optional)
    location_city = Column(String, nullable=True)
    location_state = Column(String, nullable=True)
    
    # User overrides
    user_category_id = Column(Integer, ForeignKey("categories.id"), nullable=True)
    user_notes = Column(String, nullable=True)
    is_hidden = Column(Boolean, default=False)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    account = relationship("Account", back_populates="transactions")
    category = relationship("Category", foreign_keys=[category_id], back_populates="transactions")

