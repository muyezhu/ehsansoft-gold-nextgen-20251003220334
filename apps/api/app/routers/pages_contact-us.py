
from fastapi import APIRouter, HTTPException
router = APIRouter(prefix='/contact-us')
@router.get('/')
async def get():
    raise HTTPException(501)
