
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/customer/wallet/irt')
@router.get('/')
async def get():
    raise HTTPException(501)
