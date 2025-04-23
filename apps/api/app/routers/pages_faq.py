
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/faq')
@router.get('/')
async def get():
    raise HTTPException(501)
