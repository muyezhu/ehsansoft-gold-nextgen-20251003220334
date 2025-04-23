
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/melligold/media')
@router.get('/')
async def get():
    raise HTTPException(501)
