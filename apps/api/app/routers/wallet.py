from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from pydantic import BaseModel

from app.db.session import get_db
from app.models.wallet import Wallet, CurrencyType
from app.models.user import User
from app.services.auth import get_current_user

router = APIRouter(
    prefix="/wallet",
    tags=["wallet"],
    responses={404: {"description": "Not found"}},
)


class WalletResponse(BaseModel):
    id: str
    currency: CurrencyType
    balance: float
    is_active: bool
    
    class Config:
        orm_mode = True


class WalletsResponse(BaseModel):
    wallets: List[WalletResponse]
    total_balance_usd: float


@router.get("", response_model=WalletsResponse)
async def get_wallet(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Retrieve the user's wallets.
    
    Returns all wallets belonging to the authenticated user.
    """
    query = select(Wallet).where(Wallet.user_id == current_user.id)
    result = await db.execute(query)
    wallets = result.scalars().all()
    
    if not wallets:
        # If user has no wallets, create default ones
        default_wallets = []
        for currency in [CurrencyType.XAU, CurrencyType.IRT, CurrencyType.USD]:
            wallet = Wallet(
                user_id=current_user.id,
                currency=currency,
                balance=0.0,
                is_active=True
            )
            db.add(wallet)
            default_wallets.append(wallet)
        
        await db.commit()
        # Refresh the wallets to get their IDs
        for wallet in default_wallets:
            await db.refresh(wallet)
        
        wallets = default_wallets
    
    # Calculate total balance in USD (simplified version)
    # In a real app, this would use current exchange rates from a service
    total_usd = 0.0
    for wallet in wallets:
        if wallet.currency == CurrencyType.USD:
            total_usd += wallet.balance
        elif wallet.currency == CurrencyType.XAU:
            # Simplified: assume 1g of gold is ~$65
            total_usd += wallet.balance * 65
        elif wallet.currency == CurrencyType.IRT:
            # Simplified: assume 42,000 IRT = $1
            total_usd += wallet.balance / 42000
    
    return WalletsResponse(wallets=wallets, total_balance_usd=total_usd) 