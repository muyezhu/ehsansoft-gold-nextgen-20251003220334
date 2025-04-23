
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/customer/quick/purchase/packages')
@router.get('/')
async def get():
    raise HTTPException(501)
