"""
Main FastAPI application.
"""
from fastapi import FastAPI, Depends
from sqlalchemy import create_engine

from core.config import get_settings
from database.transaction_sharding import TransactionShardManager
from database.transaction_router import TransactionRouterMiddleware
from routers import transactions

# Get settings
settings = get_settings()

# Create app
app = FastAPI(
    title="Melligold API",
    description="API for Gold Trading Platform",
    version="1.0.0",
)

# Add the transaction router middleware
engine = create_engine(settings.DATABASE_URL)
shard_manager = TransactionShardManager(engine)
app.add_middleware(TransactionRouterMiddleware, shard_manager=shard_manager)

# Include routers
app.include_router(transactions.router)

@app.get("/")
async def read_root():
    return {"message": "Welcome to Melligold API"} 