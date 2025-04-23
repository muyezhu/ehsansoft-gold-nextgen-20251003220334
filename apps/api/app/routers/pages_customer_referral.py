
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/customer/referral')
@router.get('/')
async def get():
    raise HTTPException(501)
