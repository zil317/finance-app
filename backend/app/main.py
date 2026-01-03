from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.database import init_db, async_session_maker
from app.routers import (
    auth_router,
    plaid_router,
    accounts_router,
    transactions_router,
    categories_router,
)
from app.services.categorization import CategorizationService


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Initialize database and seed categories
    await init_db()
    async with async_session_maker() as db:
        await CategorizationService.seed_categories(db)
    yield
    # Shutdown: Clean up resources if needed


app = FastAPI(
    title="Finance App API",
    description="Personal finance tracker with bank integration",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS middleware for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth_router)
app.include_router(plaid_router)
app.include_router(accounts_router)
app.include_router(transactions_router)
app.include_router(categories_router)


@app.get("/")
async def root():
    return {
        "message": "Finance App API",
        "docs": "/docs",
        "version": "1.0.0",
    }


@app.get("/health")
async def health():
    return {"status": "healthy"}

