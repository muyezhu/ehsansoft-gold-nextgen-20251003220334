
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/customer/ticket')
@router.get('/')
async def get():
    raise HTTPException(501)
