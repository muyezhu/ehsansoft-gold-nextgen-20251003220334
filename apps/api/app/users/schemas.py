from __future__ import annotations

from uuid import UUID

from fastapi_users import schemas
from pydantic import BaseModel


class BaseUser(BaseModel):
    short_name: str | None = None
    full_name: str | None = None


class UserRead(BaseUser, schemas.BaseUser[UUID]):
    pass


class UserCreate(BaseUser, schemas.BaseUserCreate):
    pass


class UserUpdate(BaseUser, schemas.BaseUserUpdate):
    phone_number: Optional[str] = None # Example: if phone can be updated
    profile_image: Optional[str] = None
    country: Optional[str] = None
    language: Optional[str] = None
    pass

# Enum definitions (assuming they are accessible, e.g., from models or a common enums file)
# If not, they might need to be defined here or imported appropriately.
# For placeholder purposes, we'll assume they can be imported or are simple strings for now.

class CurrencyType(str): # Placeholder, ideally import from models.wallet
    XAU = "XAU"
    IRT = "IRT"
    USD = "USD"

class KYCVerificationStatus(str): # Placeholder, ideally import from services.kyc or models.kyc
    NOT_SUBMITTED = "NOT_SUBMITTED"
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    EXPIRED = "EXPIRED"

class SumSubLevelName(str): # Placeholder, ideally import from services.kyc or models.kyc
    BASIC_KYC = "BASIC_KYC"
    ADVANCED_KYC = "ADVANCED_KYC"


# --- New Schemas for Admin User Detail View & Actions ---

class AdminWalletBalanceSchema(BaseModel):
    currency: CurrencyType
    balance: Decimal
    is_active: bool
    wallet_id: str # Wallet ID

    class Config:
        orm_mode = True
        json_encoders = {Decimal: lambda v: float(v)} # Ensure Decimal is JSON serializable

class AdminKYCVerificationSummarySchema(BaseModel):
    status: Optional[KYCVerificationStatus] = None
    level_name: Optional[SumSubLevelName] = None
    rejection_reason: Optional[str] = None
    applicant_id: Optional[str] = None
    # We might want to rename kyc_updated_at or similar to avoid confusion with user.updated_at
    kyc_updated_at: Optional[datetime] = Field(default=None, alias="updated_at")
    # Add other relevant KYC fields like 'expires_at' if needed
    expires_at: Optional[datetime] = None


    class Config:
        orm_mode = True

class AdminUserProfileSchema(BaseModel):
    # Decrypted PII fields relevant for admin view
    # These names should match the hybrid property names in UserProfile model
    user_profile_id: Optional[str] = Field(default=None, alias="id") # Renaming to avoid clash if User has id
    full_name: Optional[str] = None
    phone_number: Optional[str] = None
    national_id: Optional[str] = None
    date_of_birth: Optional[str] = None # Consider using date type if format is consistent
    address: Optional[str] = None
    city: Optional[str] = None
    postal_code: Optional[str] = None
    country: Optional[str] = None # This is non-encrypted in UserProfile

    # Financial details (decrypted)
    bank_account_number: Optional[str] = None
    bank_iban: Optional[str] = None

    # KYC flags from UserProfile (might be redundant if kyc_summary is comprehensive)
    # is_kyc_verified: Optional[bool] = None
    # kyc_level: Optional[int] = None

    profile_updated_at: Optional[datetime] = Field(default=None, alias="updated_at")

    class Config:
        orm_mode = True

class AdminUserDetailResponse(UserRead): # Inherits fields from UserRead
    # Fields directly from User model not in UserRead or needing emphasis for admin
    auth0_id: Optional[str] = None # Exposing Auth0 ID to admin
    has_completed_kyc: Optional[bool] = None # From User model
    kyc_level: Optional[int] = None # From User model (overall level)

    # Detailed related information
    profile: Optional[AdminUserProfileSchema] = None
    wallets: List[AdminWalletBalanceSchema] = []
    kyc_summary: Optional[AdminKYCVerificationSummarySchema] = None

    # User preferences (if admins need to see this)
    # preferences: Optional[Dict[str, Any]] = None

    # Timestamps from User model (already in UserRead if configured, ensure they are present)
    # created_at: datetime
    # updated_at: datetime
    # last_login: Optional[datetime] = None

    class Config:
        orm_mode = True # Important for SQLAlchemy model conversion

class AdminUserStatusUpdateRequest(BaseModel):
    is_active: bool

class AdminUserStatusUpdateResponse(BaseModel):
    message: str
    user_id: UUID
    new_status: bool
