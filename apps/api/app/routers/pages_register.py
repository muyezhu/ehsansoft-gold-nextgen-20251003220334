
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/register')
@router.get('/')
async def get():
    raise HTTPException(501)
