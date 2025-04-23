
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/customer/inperson/delivery')
@router.get('/')
async def get():
    raise HTTPException(501)
