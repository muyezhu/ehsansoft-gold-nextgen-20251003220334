
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/customer/automatic/buysell')
@router.get('/')
async def get():
    raise HTTPException(501)
