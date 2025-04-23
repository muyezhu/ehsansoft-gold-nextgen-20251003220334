
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/application')
@router.get('/')
async def get():
    raise HTTPException(501)
