
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/customer/buy/sell/currency/XAU18/buy')
@router.get('/')
async def get():
    raise HTTPException(501)
