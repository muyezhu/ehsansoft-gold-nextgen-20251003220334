
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/academy')
@router.get('/')
async def get():
    raise HTTPException(501)
