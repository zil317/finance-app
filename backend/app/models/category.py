from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class Category(Base):
    __tablename__ = "categories"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    slug = Column(String, unique=True, index=True)
    icon = Column(String, default="receipt")
    color = Column(String, default="#6366f1")  # Indigo
    
    # Parent category for hierarchical structure
    parent_id = Column(Integer, ForeignKey("categories.id"), nullable=True)
    
    # Plaid category mapping
    plaid_category = Column(String, nullable=True)
    
    # Relationships
    parent = relationship("Category", remote_side=[id], backref="subcategories")
    transactions = relationship("Transaction", back_populates="category", foreign_keys="Transaction.category_id")


# Default categories to seed
DEFAULT_CATEGORIES = [
    {"name": "Income", "slug": "income", "icon": "banknotes", "color": "#22c55e"},
    {"name": "Housing", "slug": "housing", "icon": "home", "color": "#8b5cf6"},
    {"name": "Transportation", "slug": "transportation", "icon": "car", "color": "#3b82f6"},
    {"name": "Food & Dining", "slug": "food-dining", "icon": "utensils", "color": "#f97316"},
    {"name": "Shopping", "slug": "shopping", "icon": "shopping-bag", "color": "#ec4899"},
    {"name": "Entertainment", "slug": "entertainment", "icon": "film", "color": "#a855f7"},
    {"name": "Health & Fitness", "slug": "health-fitness", "icon": "heart-pulse", "color": "#ef4444"},
    {"name": "Bills & Utilities", "slug": "bills-utilities", "icon": "file-text", "color": "#64748b"},
    {"name": "Travel", "slug": "travel", "icon": "plane", "color": "#0ea5e9"},
    {"name": "Personal Care", "slug": "personal-care", "icon": "sparkles", "color": "#d946ef"},
    {"name": "Education", "slug": "education", "icon": "graduation-cap", "color": "#0d9488"},
    {"name": "Subscriptions", "slug": "subscriptions", "icon": "repeat", "color": "#6366f1"},
    {"name": "Fees & Charges", "slug": "fees-charges", "icon": "alert-circle", "color": "#dc2626"},
    {"name": "Other", "slug": "other", "icon": "more-horizontal", "color": "#94a3b8"},
]

