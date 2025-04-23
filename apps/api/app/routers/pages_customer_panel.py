
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/customer/panel')
@router.get('/')
async def get():
    raise HTTPException(501)
