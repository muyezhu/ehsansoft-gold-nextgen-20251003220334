
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/melligold/path')
@router.get('/')
async def get():
    raise HTTPException(501)
