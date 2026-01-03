from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base


class Account(Base):
    __tablename__ = "accounts"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Plaid identifiers
    plaid_account_id = Column(String, unique=True, index=True)
    plaid_item_id = Column(String, index=True)
    access_token = Column(String, nullable=False)  # Encrypted in production
    
    # Account info
    institution_id = Column(String)
    institution_name = Column(String)
    name = Column(String)
    official_name = Column(String, nullable=True)
    type = Column(String)  # depository, credit, loan, investment
    subtype = Column(String, nullable=True)  # checking, savings, credit card
    
    # Balance
    current_balance = Column(Float, default=0)
    available_balance = Column(Float, nullable=True)
    currency = Column(String, default="USD")
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_synced_at = Column(DateTime, nullable=True)
    
    # Relationships
    user = relationship("User", back_populates="accounts")
    transactions = relationship("Transaction", back_populates="account", cascade="all, delete-orphan")

