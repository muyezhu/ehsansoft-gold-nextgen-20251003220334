from datetime import datetime
from typing import List, Optional, Dict, Any, Union
from fastapi import APIRouter, Depends, Query, HTTPException, status, Path
from pydantic import BaseModel, Field, validator
from sqlalchemy import select, update, or_, and_, desc, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.content_moderation import (
    ContentModerationItem, ContentReport, 
    ContentType, PriorityLevel, ModerationStatus, ModerationReason
)
from app.models.user import User
from app.auth.admin import get_current_admin_user, admin_permission
from app.utils.admin_audit import AdminAuditLogger


# API request/response models
class UserInfo(BaseModel):
    id: str
    name: Optional[str] = None
    email: Optional[str] = None


class ContentModerationItemCreate(BaseModel):
    content_type: ContentType
    content_id: str
    content_text: str
    content_metadata: Optional[Dict[str, Any]] = None
    user_id: Optional[str] = None
    priority: PriorityLevel = PriorityLevel.MEDIUM
    ai_confidence: Optional[float] = None
    ai_suggestion: Optional[str] = None


class ContentModerationItemResponse(BaseModel):
    id: str
    content_type: ContentType
    content_id: str
    content_text: str
    content_metadata: Optional[Dict[str, Any]] = None
    user_id: Optional[str] = None
    status: ModerationStatus
    priority: PriorityLevel
    ai_confidence: Optional[float] = None
    ai_suggestion: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    moderated_at: Optional[datetime] = None
    moderator_id: Optional[str] = None
    moderation_reason: Optional[ModerationReason] = None
    moderation_notes: Optional[str] = None
    moderation_history: Optional[List[Dict[str, Any]]] = None
    user: Optional[UserInfo] = None

    class Config:
        orm_mode = True


class ContentReportResponse(BaseModel):
    id: str
    content_type: ContentType
    content_id: str
    reporter_id: str
    reason: ModerationReason
    additional_info: Optional[str] = None
    status: ModerationStatus
    moderation_item_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None
    resolver_id: Optional[str] = None
    resolution_notes: Optional[str] = None
    reporter: Optional[UserInfo] = None

    class Config:
        orm_mode = True


class PaginationInfo(BaseModel):
    total: int
    limit: int
    offset: int
    page: int
    total_pages: int


class ModerationItemListResponse(BaseModel):
    items: List[ContentModerationItemResponse]
    pagination: PaginationInfo


class ModerationAction(BaseModel):
    item_id: str
    action: str = Field(..., description="Action to take: approve, reject, flag")
    reason: Optional[ModerationReason] = None
    notes: Optional[str] = None

    @validator('action')
    def validate_action(cls, v):
        valid_actions = ['approve', 'reject', 'flag']
        if v not in valid_actions:
            raise ValueError(f"action must be one of {valid_actions}")
        return v


# Create router with admin dependency
router = APIRouter(
    prefix="/admin/moderation",
    tags=["admin", "moderation"],
    dependencies=[Depends(admin_permission("admin:moderation"))],  # Require moderation permission
    responses={
        403: {"description": "Permission denied"},
        401: {"description": "Unauthorized"}
    },
)


@router.get("", response_model=ModerationItemListResponse)
async def get_moderation_items(
    limit: int = Query(20, ge=1, le=100, description="Number of items to return per page"),
    offset: int = Query(0, ge=0, description="Offset for pagination"),
    page: int = Query(1, ge=1, description="Page number (overrides offset if provided)"),
    search: Optional[str] = Query(None, description="Search term for filtering items"),
    status: Optional[ModerationStatus] = Query(None, description="Filter by moderation status"),
    priority: Optional[PriorityLevel] = Query(None, description="Filter by priority level"),
    content_type: Optional[ContentType] = Query(None, description="Filter by content type"),
    user_id: Optional[str] = Query(None, description="Filter by user ID"),
    sort_by: str = Query("created_at", description="Field to sort by"),
    sort_order: str = Query("desc", description="Sort order (asc or desc)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="LIST", resource_type="moderation_items"))
):
    """
    Retrieve content moderation items with filtering and pagination.
    
    This endpoint allows administrators to view and filter the content moderation queue.
    """
    try:
        # Calculate offset from page if provided
        if page > 1:
            offset = (page - 1) * limit

        # Build base query
        query = select(ContentModerationItem)
        count_query = select(func.count()).select_from(ContentModerationItem)
        
        # Apply filters
        filters = []
        
        if search:
            filters.append(
                or_(
                    ContentModerationItem.content_text.ilike(f"%{search}%"),
                    ContentModerationItem.content_id.ilike(f"%{search}%"),
                    ContentModerationItem.user_id.ilike(f"%{search}%")
                )
            )
        
        if status:
            filters.append(ContentModerationItem.status == status)
            
        if priority:
            filters.append(ContentModerationItem.priority == priority)
            
        if content_type:
            filters.append(ContentModerationItem.content_type == content_type)
            
        if user_id:
            filters.append(ContentModerationItem.user_id == user_id)
        
        # Apply filters to both queries
        if filters:
            filter_condition = and_(*filters)
            query = query.where(filter_condition)
            count_query = count_query.where(filter_condition)
        
        # Apply sorting
        if sort_order.lower() == "asc":
            query = query.order_by(getattr(ContentModerationItem, sort_by))
        else:
            query = query.order_by(desc(getattr(ContentModerationItem, sort_by)))
        
        # Get total count
        total_result = await db.execute(count_query)
        total = total_result.scalar_one()
        
        # Apply pagination
        query = query.offset(offset).limit(limit)
        
        # Execute query
        result = await db.execute(query)
        items = result.scalars().all()
        
        # Get user information for each item
        user_ids = [item.user_id for item in items if item.user_id]
        users = {}
        
        if user_ids:
            user_query = select(User).where(User.id.in_(user_ids))
            user_result = await db.execute(user_query)
            users = {user.id: user for user in user_result.scalars().all()}
        
        # Build response with user information
        item_responses = []
        for item in items:
            item_dict = {
                "id": item.id,
                "content_type": item.content_type,
                "content_id": item.content_id,
                "content_text": item.content_text,
                "content_metadata": item.content_metadata,
                "user_id": item.user_id,
                "status": item.status,
                "priority": item.priority,
                "ai_confidence": item.ai_confidence,
                "ai_suggestion": item.ai_suggestion,
                "created_at": item.created_at,
                "updated_at": item.updated_at,
                "moderated_at": item.moderated_at,
                "moderator_id": item.moderator_id,
                "moderation_reason": item.moderation_reason,
                "moderation_notes": item.moderation_notes,
                "moderation_history": item.moderation_history,
                "user": None
            }
            
            # Add user information if available
            if item.user_id and item.user_id in users:
                user = users[item.user_id]
                item_dict["user"] = {
                    "id": user.id,
                    "name": getattr(user, "name", None) or getattr(user, "full_name", None),
                    "email": user.email
                }
                
            item_responses.append(item_dict)
        
        # Calculate pagination info
        total_pages = (total + limit - 1) // limit  # Ceiling division
        
        # Log the audit action
        await audit["log_audit"](
            details={
                "filters": {
                    "search": search,
                    "status": status.value if status else None,
                    "priority": priority.value if priority else None,
                    "content_type": content_type.value if content_type else None,
                    "user_id": user_id,
                },
                "pagination": {
                    "limit": limit,
                    "offset": offset,
                    "total": total
                }
            }
        )
        
        # Return response
        return {
            "items": item_responses,
            "pagination": {
                "total": total,
                "limit": limit,
                "offset": offset,
                "page": page,
                "total_pages": total_pages
            }
        }
        
    except Exception as e:
        # Log the error
        await audit["log_audit"](
            success=False,
            details={"error": str(e)}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve moderation items: {str(e)}"
        )


@router.get("/{item_id}", response_model=ContentModerationItemResponse)
async def get_moderation_item(
    item_id: str = Path(..., description="ID of the moderation item to retrieve"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="VIEW", resource_type="moderation_item"))
):
    """
    Retrieve a single content moderation item by ID.
    """
    try:
        # Get the item
        item = await db.get(ContentModerationItem, item_id)
        
        if not item:
            await audit["log_audit"](
                resource_id=item_id,
                success=False,
                details={"error": "Moderation item not found"}
            )
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Moderation item not found"
            )
        
        # Get user information if available
        user = None
        if item.user_id:
            user_result = await db.execute(select(User).where(User.id == item.user_id))
            user = user_result.scalar_one_or_none()
        
        # Build response
        response = ContentModerationItemResponse.from_orm(item)
        
        # Add user information if available
        if user:
            response.user = UserInfo(
                id=user.id,
                name=getattr(user, "name", None) or getattr(user, "full_name", None),
                email=user.email
            )
        
        # Log the audit action
        await audit["log_audit"](
            resource_id=item_id,
            details={"status": item.status.value if hasattr(item.status, 'value') else item.status}
        )
        
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        # Log the error
        await audit["log_audit"](
            resource_id=item_id,
            success=False,
            details={"error": str(e)}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve moderation item: {str(e)}"
        )


@router.post("", response_model=ContentModerationItemResponse)
async def create_moderation_item(
    item: ContentModerationItemCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="CREATE", resource_type="moderation_item"))
):
    """
    Create a new content moderation item.
    
    This endpoint allows administrators to manually add content for moderation.
    """
    try:
        # Create a new moderation item
        moderation_item = ContentModerationItem(
            content_type=item.content_type,
            content_id=item.content_id,
            content_text=item.content_text,
            content_metadata=item.content_metadata,
            user_id=item.user_id,
            priority=item.priority,
            ai_confidence=item.ai_confidence,
            ai_suggestion=item.ai_suggestion,
            status=ModerationStatus.PENDING,
            moderation_history=[{
                "timestamp": datetime.utcnow().isoformat(),
                "user_id": current_user.id,
                "action": "create",
                "status": ModerationStatus.PENDING.value,
                "notes": "Created manually by admin"
            }]
        )
        
        # Add to database and commit
        db.add(moderation_item)
        await db.commit()
        await db.refresh(moderation_item)
        
        # Get user information if available
        user = None
        if moderation_item.user_id:
            user_result = await db.execute(select(User).where(User.id == moderation_item.user_id))
            user = user_result.scalar_one_or_none()
        
        # Build response
        response = ContentModerationItemResponse.from_orm(moderation_item)
        
        # Add user information if available
        if user:
            response.user = UserInfo(
                id=user.id,
                name=getattr(user, "name", None) or getattr(user, "full_name", None),
                email=user.email
            )
        
        # Log the audit action
        await audit["log_audit"](
            resource_id=moderation_item.id,
            details={
                "content_type": item.content_type.value,
                "content_id": item.content_id,
                "user_id": item.user_id
            }
        )
        
        return response
        
    except Exception as e:
        # Log the error
        await audit["log_audit"](
            success=False,
            details={"error": str(e), "item": item.dict()}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create moderation item: {str(e)}"
        )


@router.post("/action", response_model=ContentModerationItemResponse)
async def take_moderation_action(
    action: ModerationAction,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="UPDATE", resource_type="moderation_item"))
):
    """
    Take an action on a moderation item.
    
    This endpoint allows administrators to approve, reject, or flag content for further review.
    """
    try:
        # Get the item
        item = await db.get(ContentModerationItem, action.item_id)
        
        if not item:
            await audit["log_audit"](
                resource_id=action.item_id,
                success=False,
                details={"error": "Moderation item not found"}
            )
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Moderation item not found"
            )
        
        # Update the moderation status based on the action
        if action.action == "approve":
            new_status = ModerationStatus.APPROVED
        elif action.action == "reject":
            new_status = ModerationStatus.REJECTED
            
            # For rejection, reason is required
            if not action.reason:
                await audit["log_audit"](
                    resource_id=action.item_id,
                    success=False,
                    details={"error": "Reason is required for rejection"}
                )
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Reason is required for rejection"
                )
        elif action.action == "flag":
            new_status = ModerationStatus.UNDER_REVIEW
        else:
            await audit["log_audit"](
                resource_id=action.item_id,
                success=False,
                details={"error": f"Invalid action: {action.action}"}
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid action: {action.action}"
            )
        
        # Create a history entry
        history_entry = {
            "timestamp": datetime.utcnow().isoformat(),
            "user_id": current_user.id,
            "action": action.action,
            "status": new_status.value,
            "previous_status": item.status.value if hasattr(item.status, 'value') else item.status,
            "reason": action.reason.value if action.reason and hasattr(action.reason, 'value') else action.reason,
            "notes": action.notes
        }
        
        # Append to existing history or create new history
        history = item.moderation_history or []
        history.append(history_entry)
        
        # Update the item
        update_values = {
            "status": new_status,
            "moderated_at": datetime.utcnow(),
            "moderator_id": current_user.id,
            "moderation_history": history
        }
        
        if action.action == "reject":
            update_values["moderation_reason"] = action.reason
            
        if action.notes:
            update_values["moderation_notes"] = action.notes
            
        # Execute the update
        await db.execute(
            update(ContentModerationItem)
            .where(ContentModerationItem.id == action.item_id)
            .values(**update_values)
        )
        
        # Commit the changes
        await db.commit()
        
        # Refresh the item
        await db.refresh(item)
        
        # Update related reports if any
        if action.action in ["approve", "reject"]:
            report_status = ModerationStatus.APPROVED if action.action == "approve" else ModerationStatus.REJECTED
            
            await db.execute(
                update(ContentReport)
                .where(
                    and_(
                        ContentReport.content_id == item.content_id,
                        ContentReport.content_type == item.content_type,
                        ContentReport.status == ModerationStatus.PENDING
                    )
                )
                .values(
                    status=report_status,
                    resolved_at=datetime.utcnow(),
                    resolver_id=current_user.id,
                    resolution_notes=f"Resolved via moderation action: {action.action}"
                )
            )
            
            await db.commit()
        
        # Get user information if available
        user = None
        if item.user_id:
            user_result = await db.execute(select(User).where(User.id == item.user_id))
            user = user_result.scalar_one_or_none()
        
        # Build response
        response = ContentModerationItemResponse.from_orm(item)
        
        # Add user information if available
        if user:
            response.user = UserInfo(
                id=user.id,
                name=getattr(user, "name", None) or getattr(user, "full_name", None),
                email=user.email
            )
        
        # Log the audit action
        await audit["log_audit"](
            resource_id=action.item_id,
            details={
                "action": action.action,
                "new_status": new_status.value,
                "reason": action.reason.value if action.reason and hasattr(action.reason, 'value') else action.reason
            }
        )
        
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        # Log the error
        await audit["log_audit"](
            resource_id=action.item_id,
            success=False,
            details={"error": str(e), "action": action.dict()}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to take moderation action: {str(e)}"
        )


@router.get("/reports", response_model=List[ContentReportResponse])
async def get_content_reports(
    limit: int = Query(20, ge=1, le=100, description="Number of reports to return"),
    offset: int = Query(0, ge=0, description="Offset for pagination"),
    status: Optional[ModerationStatus] = Query(None, description="Filter by report status"),
    content_type: Optional[ContentType] = Query(None, description="Filter by content type"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="LIST", resource_type="content_reports"))
):
    """
    Retrieve user-reported content with filtering and pagination.
    
    This endpoint allows administrators to view and manage content reported by users.
    """
    try:
        # Build base query
        query = select(ContentReport)
        
        # Apply filters
        filters = []
        
        if status:
            filters.append(ContentReport.status == status)
            
        if content_type:
            filters.append(ContentReport.content_type == content_type)
        
        # Apply filters to query
        if filters:
            filter_condition = and_(*filters)
            query = query.where(filter_condition)
        
        # Apply sorting and pagination
        query = query.order_by(desc(ContentReport.created_at)).offset(offset).limit(limit)
        
        # Execute query
        result = await db.execute(query)
        reports = result.scalars().all()
        
        # Get user information for reporters
        reporter_ids = [report.reporter_id for report in reports if report.reporter_id]
        users = {}
        
        if reporter_ids:
            user_query = select(User).where(User.id.in_(reporter_ids))
            user_result = await db.execute(user_query)
            users = {user.id: user for user in user_result.scalars().all()}
        
        # Build response with user information
        report_responses = []
        for report in reports:
            report_dict = ContentReportResponse.from_orm(report)
            
            # Add reporter information if available
            if report.reporter_id and report.reporter_id in users:
                user = users[report.reporter_id]
                report_dict.reporter = UserInfo(
                    id=user.id,
                    name=getattr(user, "name", None) or getattr(user, "full_name", None),
                    email=user.email
                )
                
            report_responses.append(report_dict)
        
        # Log the audit action
        await audit["log_audit"](
            details={
                "filters": {
                    "status": status.value if status else None,
                    "content_type": content_type.value if content_type else None,
                },
                "count": len(reports)
            }
        )
        
        return report_responses
        
    except Exception as e:
        # Log the error
        await audit["log_audit"](
            success=False,
            details={"error": str(e)}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve content reports: {str(e)}"
        ) 