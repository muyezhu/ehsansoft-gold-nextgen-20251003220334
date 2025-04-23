
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/physical/delivery')
@router.get('/')
async def get():
    raise HTTPException(501)
