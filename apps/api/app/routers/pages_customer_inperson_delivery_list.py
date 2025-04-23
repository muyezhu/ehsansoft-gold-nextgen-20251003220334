
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/customer/inperson/delivery/list')
@router.get('/')
async def get():
    raise HTTPException(501)
