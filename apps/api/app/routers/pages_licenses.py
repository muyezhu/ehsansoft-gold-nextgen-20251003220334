
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/licenses')
@router.get('/')
async def get():
    raise HTTPException(501)
