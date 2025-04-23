
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/customer/increase/inventory')
@router.get('/')
async def get():
    raise HTTPException(501)
