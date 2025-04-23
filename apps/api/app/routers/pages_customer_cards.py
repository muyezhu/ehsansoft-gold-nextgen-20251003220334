
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/customer/cards')
@router.get('/')
async def get():
    raise HTTPException(501)
