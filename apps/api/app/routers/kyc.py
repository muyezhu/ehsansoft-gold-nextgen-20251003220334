from fastapi import APIRouter, Depends, HTTPException, status, Response
from pydantic import BaseModel, Field as PydanticField
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional, TYPE_CHECKING
from datetime import datetime, timezone

from app.models.user import User
from app.models.kyc import KYCVerification, KYCVerificationStatus, SumSubLevelName
from app.services.auth import get_current_user
from app.database.session import get_db
from app.core.config import settings # For KYC_UPLOAD_DIR

# Additional imports for file handling
import shutil
import os
import uuid as uuid_pkg # Alias to avoid conflict with any 'uuid' field name
from pathlib import Path
from fastapi import File, UploadFile, Form # Added Form
from enum import Enum # To handle KYCVerificationStatus and SumSubLevelName if they are Enums

# Pydantic model for the API response
class KycStatusResponseData(BaseModel):
    status: str # Will hold the string value of the enum
    rejection_reason: Optional[str] = None
    last_updated: Optional[datetime] = None
    level_name: Optional[str] = None # Will hold the string value of the enum
    # applicant_id: Optional[str] = None # Example: if you want to return this

    class Config:
        orm_mode = True
        json_encoders = {
            # Ensure datetime objects are correctly serialized to ISO format strings
            datetime: lambda dt: dt.replace(tzinfo=timezone.utc).isoformat() if dt else None
        }

router = APIRouter(
    prefix="/kyc",
    tags=["KYC"],
    responses={404: {"description": "Not found"}}
)

@router.get("/status", response_model=KycStatusResponseData)
async def get_user_kyc_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> KycStatusResponseData:
    """
    Retrieve the KYC status for the authenticated user.
    """
    stmt = select(KYCVerification).where(KYCVerification.user_id == current_user.id)
    result = await db.execute(stmt)
    kyc_record = result.scalar_one_or_none()

    if kyc_record:
        # Convert Enum members to their string values for the Pydantic model
        status_value = kyc_record.status.value if isinstance(kyc_record.status, Enum) else str(kyc_record.status)
        level_name_value = None
        if kyc_record.level_name:
            level_name_value = kyc_record.level_name.value if isinstance(kyc_record.level_name, Enum) else str(kyc_record.level_name)

        return KycStatusResponseData(
            status=status_value,
            rejection_reason=kyc_record.rejection_reason,
            last_updated=kyc_record.updated_at, # Use updated_at from the KYC record
            level_name=level_name_value
            # applicant_id=kyc_record.applicant_id # If you choose to return it
        )
    else:
        # No KYC record found, this means the user hasn't started the KYC process
        # The Next.js proxy handles 204 and converts to {"status": "NOT_SUBMITTED"}
        # So, returning 204 here is appropriate if that's the agreed contract with the proxy.
        # However, the subtask description for the proxy implies it will convert 204 to a 200 with body.
        # Let's align with the proxy expectation and return a 200 with a "NOT_SUBMITTED" body.
        return KycStatusResponseData(status=KYCVerificationStatus.NOT_SUBMITTED.value)


# Helper function to save uploaded files
async def save_upload_file(upload_file: Optional[UploadFile], dest_folder: Path, file_prefix: str) -> Optional[str]:
    if not upload_file or not upload_file.filename:
        return None

    # Basic content type validation
    allowed_content_types = ["image/jpeg", "image/png", "application/pdf"]
    if upload_file.content_type not in allowed_content_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file type for {file_prefix}: {upload_file.content_type}. Allowed types: {', '.join(allowed_content_types)}"
        )

    # Basic size validation (e.g., 5MB)
    max_size = 5 * 1024 * 1024
    size = await upload_file.read() # Read to get size
    await upload_file.seek(0) # Reset cursor
    if len(size) > max_size:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File {file_prefix} exceeds maximum size of {max_size // (1024*1024)}MB."
        )

    # Generate unique filename
    # Sanitize filename to prevent directory traversal or other attacks
    safe_filename = "".join(c if c.isalnum() or c in ['.', '_'] else '_' for c in upload_file.filename)
    unique_id = uuid_pkg.uuid4().hex
    filename = f"{file_prefix}_{unique_id}_{safe_filename}"
    file_path = dest_folder / filename

    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(upload_file.file, buffer)
    except Exception as e:
        # Log error, cleanup potentially partially written file if necessary
        print(f"Error saving file {file_path}: {e}") # Replace with proper logging
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Could not save file: {file_prefix}")
    finally:
        await upload_file.close() # Ensure file is closed

    return str(file_path) # Store absolute path or relative path based on needs


@router.post("/submit", response_model=KycStatusResponseData)
async def submit_kyc_documents(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    id_front_file: UploadFile = File(..., alias="id_front_file"),
    # document_type_front: str = Form(...), # Example if metadata sent as form field
    id_back_file: Optional[UploadFile] = File(None, alias="id_back_file"),
    # document_type_back: Optional[str] = Form(None),
    selfie_file: UploadFile = File(..., alias="selfie_file")
    # document_type_selfie: str = Form(...)
):
    """
    Submit KYC documents for verification.
    """
    UPLOAD_DIR = Path(settings.KYC_UPLOAD_DIR) / str(current_user.id)
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

    saved_file_paths = {}

    # Save files
    # Note: If any of these fail due to validation, an HTTPException will be raised.
    saved_file_paths["front"] = await save_upload_file(id_front_file, UPLOAD_DIR, "id_front")
    if id_back_file and id_back_file.filename: # Check if optional file was provided
        saved_file_paths["back"] = await save_upload_file(id_back_file, UPLOAD_DIR, "id_back")
    else:
        saved_file_paths["back"] = None # Explicitly set to None if not provided

    saved_file_paths["selfie"] = await save_upload_file(selfie_file, UPLOAD_DIR, "selfie")

    if not saved_file_paths["front"] or not saved_file_paths["selfie"]:
        # This case should ideally be caught by File(...) being required,
        # but good for explicit check if save_upload_file returns None for other reasons.
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Required files (ID front and selfie) were not successfully processed.")

    async with db.begin():
        # Fetch existing KYC record or create a new one
        kyc_record_result = await db.execute(
            select(KYCVerification).where(KYCVerification.user_id == current_user.id)
        )
        kyc_record = kyc_record_result.scalar_one_or_none()

        current_time = datetime.now(timezone.utc)

        if kyc_record:
            # Update existing record
            kyc_record.status = KYCVerificationStatus.PENDING # Or PROCESSING
            kyc_record.document_front_path = saved_file_paths["front"]
            kyc_record.document_back_path = saved_file_paths.get("back")
            kyc_record.selfie_path = saved_file_paths["selfie"]
            kyc_record.updated_at = current_time
            kyc_record.rejection_reason = None # Clear previous rejection reason
            kyc_record.submitted_at = current_time # Assuming a submitted_at field, or use metadata
            # If using a JSONB field for submitted_documents:
            # kyc_record.submitted_documents = {
            #    **(kyc_record.submitted_documents or {}),
            #    "ID_CARD_FRONT": saved_file_paths["front"],
            #    "ID_CARD_BACK": saved_file_paths.get("back"),
            #    "SELFIE_WITH_ID": saved_file_paths["selfie"],
            # }
        else:
            # Create new record
            # Generate a new ID for KYCVerification if it's not auto-incrementing (e.g. UUID string)
            # The model has id = Column(String, primary_key=True), so needs explicit ID.
            kyc_record_id = str(uuid_pkg.uuid4())

            kyc_record = KYCVerification(
                id=kyc_record_id,
                user_id=current_user.id,
                status=KYCVerificationStatus.PENDING,
                document_front_path=saved_file_paths["front"],
                document_back_path=saved_file_paths.get("back"),
                selfie_path=saved_file_paths["selfie"],
                created_at=current_time,
                updated_at=current_time,
                # submitted_at=current_time # Assuming a submitted_at field
            )
            db.add(kyc_record)

        # Optionally update User model's denormalized KYC status fields
        current_user.has_completed_kyc = False # As it's now PENDING
        # If User model has a field like kyc_verification_status:
        # current_user.kyc_verification_status = kyc_record.status
        db.add(current_user) # Add user to session if modified

        # db.commit() will be called by `async with db.begin():`

    # Refresh to get any DB-generated values or defaults if not set above
    await db.refresh(kyc_record)
    if current_user in db.dirty: # Check if user was actually modified before refreshing
        await db.refresh(current_user)


    status_value = kyc_record.status.value if isinstance(kyc_record.status, Enum) else str(kyc_record.status)
    level_name_value = None
    if kyc_record.level_name:
        level_name_value = kyc_record.level_name.value if isinstance(kyc_record.level_name, Enum) else str(kyc_record.level_name)

    return KycStatusResponseData(
        status=status_value,
        rejection_reason=kyc_record.rejection_reason,
        last_updated=kyc_record.updated_at,
        level_name=level_name_value
    )
