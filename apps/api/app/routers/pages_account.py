
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/account')
@router.get('/')
async def get():
    raise HTTPException(501)
