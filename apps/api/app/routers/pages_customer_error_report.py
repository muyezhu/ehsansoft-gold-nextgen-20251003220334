
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/customer/error/report')
@router.get('/')
async def get():
    raise HTTPException(501)
