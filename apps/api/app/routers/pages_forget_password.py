
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/forget/password')
@router.get('/')
async def get():
    raise HTTPException(501)
