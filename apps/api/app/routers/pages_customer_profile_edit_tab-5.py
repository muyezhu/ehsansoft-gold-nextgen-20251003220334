
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/customer/profile/edit//tab=5')
@router.get('/')
async def get():
    raise HTTPException(501)
