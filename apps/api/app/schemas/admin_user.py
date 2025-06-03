from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class UserStatusUpdate(BaseModel):
    is_active: bool


class UserBase(BaseModel):
    id: int
    email: str
    full_name: Optional[str] = None
    is_active: bool
    created_at: datetime
    last_login: Optional[datetime] = None


class UserListFilterParams(BaseModel):
    email: Optional[str] = None
    is_active: Optional[bool] = None


class UserListResponseItem(UserBase):
    pass


class UserListResponse(BaseModel):
    items: List[UserListResponseItem]
    total: int
    page: int
    size: int
    pages: int


class WalletSummarySchema(BaseModel):
    currency: str
    balance: float


class KYCSummarySchema(BaseModel):
    status: str
    level_name: Optional[str] = None


class UserProfileSummarySchema(BaseModel):
    country: Optional[str] = None
    phone_number: Optional[str] = None


class UserDetailResponse(UserBase):
    profile: Optional[UserProfileSummarySchema] = None
    wallets: List[WalletSummarySchema] = []
    kyc: Optional[KYCSummarySchema] = None
    has_completed_kyc: bool
    kyc_level: int
