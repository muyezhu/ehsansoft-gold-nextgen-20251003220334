
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/')
@router.get('/')
async def get():
    raise HTTPException(501)
