"""
Cards service for managing bank cards and payment methods.

This service provides endpoints for adding, updating, deleting, and retrieving bank cards.
It also handles setting default cards for payments.
"""

import re
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from tortoise.exceptions import DoesNotExist
from pydantic import BaseModel, Field, validator

from app.auth.dependencies import get_current_user
from app.models import BankCard
from app.services.notifications import create_notification


# Schemas
class BankCardCreate(BaseModel):
    bank_name: str = Field(..., min_length=2, max_length=100)
    card_number: str = Field(..., min_length=16, max_length=16)
    card_holder: str = Field(..., min_length=2, max_length=255)
    expiry_date: Optional[str] = Field(None, pattern=r"^\d{2}/\d{2}$")
    sheba: Optional[str] = Field(None, min_length=26, max_length=26)
    
    @validator("card_number")
    def validate_card_number(cls, v):
        if not v.isdigit() or len(v) != 16:
            raise ValueError("Card number must be 16 digits")
        return v
    
    @validator("sheba")
    def validate_sheba(cls, v):
        if v is not None and (not v.isdigit() or len(v) != 26 or not v.startswith("IR")):
            raise ValueError("SHEBA must be 26 characters starting with IR")
        return v


class BankCardResponse(BaseModel):
    id: str
    bank_name: str
    card_number: str
    card_holder: str
    expiry_date: Optional[str]
    sheba: Optional[str]
    is_default: bool


class BankCardsResponse(BaseModel):
    items: List[BankCardResponse]
    total: int


# Router
router = APIRouter(prefix="/cards", tags=["Cards"])


@router.post("/", response_model=BankCardResponse, status_code=status.HTTP_201_CREATED)
async def add_card(
    card_data: BankCardCreate,
    user: dict = Depends(get_current_user)
):
    """Add a new bank card to the user's account."""
    
    # Check card limit (max 5 cards per user)
    card_count = await BankCard.filter(user_id=user["id"]).count()
    if card_count >= 5:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum number of cards (5) reached. Please remove a card before adding a new one."
        )
    
    # Check if card already exists
    existing_card = await BankCard.filter(
        user_id=user["id"],
        card_number=card_data.card_number
    ).first()
    
    if existing_card:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This card is already registered in your account."
        )
    
    # Determine if this should be the default card
    is_default = card_count == 0
    
    # Create new card
    new_card = await BankCard.create(
        id=uuid.uuid4(),
        user_id=user["id"],
        bank_name=card_data.bank_name,
        card_number=card_data.card_number,
        card_holder=card_data.card_holder,
        expiry_date=card_data.expiry_date,
        sheba=card_data.sheba,
        is_default=is_default
    )
    
    # Create notification
    await create_notification(
        user_id=user["id"],
        title="Card Added",
        message=f"Your {card_data.bank_name} card ending in {card_data.card_number[-4:]} has been added to your account.",
        type="info"
    )
    
    return BankCardResponse(
        id=str(new_card.id),
        bank_name=new_card.bank_name,
        card_number=new_card.card_number,
        card_holder=new_card.card_holder,
        expiry_date=new_card.expiry_date,
        sheba=new_card.sheba,
        is_default=new_card.is_default
    )


@router.get("/", response_model=BankCardsResponse)
async def get_cards(
    user: dict = Depends(get_current_user),
    limit: int = Query(10, ge=1, le=50),
    offset: int = Query(0, ge=0)
):
    """Get all bank cards for the current user."""
    cards = await BankCard.filter(user_id=user["id"]).limit(limit).offset(offset).all()
    total = await BankCard.filter(user_id=user["id"]).count()
    
    result = []
    for card in cards:
        result.append(
            BankCardResponse(
                id=str(card.id),
                bank_name=card.bank_name,
                card_number=card.card_number,
                card_holder=card.card_holder,
                expiry_date=card.expiry_date,
                sheba=card.sheba,
                is_default=card.is_default
            )
        )
    
    return BankCardsResponse(items=result, total=total)


@router.put("/{card_id}/default", response_model=BankCardResponse)
async def set_default_card(
    card_id: str,
    user: dict = Depends(get_current_user)
):
    """Set a card as the default payment method."""
    # Find the card
    try:
        card = await BankCard.get(id=card_id, user_id=user["id"])
    except DoesNotExist:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Card not found."
        )
    
    # Reset all cards to non-default
    await BankCard.filter(user_id=user["id"]).update(is_default=False)
    
    # Set the selected card as default
    card.is_default = True
    await card.save()
    
    # Create notification
    await create_notification(
        user_id=user["id"],
        title="Default Card Updated",
        message=f"Your {card.bank_name} card ending in {card.card_number[-4:]} is now your default payment method.",
        type="info"
    )
    
    return BankCardResponse(
        id=str(card.id),
        bank_name=card.bank_name,
        card_number=card.card_number,
        card_holder=card.card_holder,
        expiry_date=card.expiry_date,
        sheba=card.sheba,
        is_default=card.is_default
    )


@router.delete("/{card_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_card(
    card_id: str,
    user: dict = Depends(get_current_user)
):
    """Delete a bank card."""
    # Find the card
    try:
        card = await BankCard.get(id=card_id, user_id=user["id"])
    except DoesNotExist:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Card not found."
        )
    
    was_default = card.is_default
    bank_name = card.bank_name
    card_last_digits = card.card_number[-4:]
    
    # Delete the card
    await card.delete()
    
    # If we deleted the default card, set a new default if available
    if was_default:
        remaining_card = await BankCard.filter(user_id=user["id"]).first()
        if remaining_card:
            remaining_card.is_default = True
            await remaining_card.save()
    
    # Create notification
    await create_notification(
        user_id=user["id"],
        title="Card Removed",
        message=f"Your {bank_name} card ending in {card_last_digits} has been removed from your account.",
        type="info"
    )
    
    return None


@router.get("/{card_id}", response_model=BankCardResponse)
async def get_card(
    card_id: str,
    user: dict = Depends(get_current_user)
):
    """Get details of a specific card."""
    try:
        card = await BankCard.get(id=card_id, user_id=user["id"])
    except DoesNotExist:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Card not found."
        )
    
    return BankCardResponse(
        id=str(card.id),
        bank_name=card.bank_name,
        card_number=card.card_number,
        card_holder=card.card_holder,
        expiry_date=card.expiry_date,
        sheba=card.sheba,
        is_default=card.is_default
    ) 