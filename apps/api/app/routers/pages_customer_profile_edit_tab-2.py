
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/customer/profile/edit//tab=2')
@router.get('/')
async def get():
    raise HTTPException(501)
