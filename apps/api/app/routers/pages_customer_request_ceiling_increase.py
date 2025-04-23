
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/customer/request/ceiling/increase')
@router.get('/')
async def get():
    raise HTTPException(501)
