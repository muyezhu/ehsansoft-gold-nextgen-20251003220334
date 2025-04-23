
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/customer/notifications')
@router.get('/')
async def get():
    raise HTTPException(501)
