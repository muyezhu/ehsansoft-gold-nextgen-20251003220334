"""
Admin router for managing data retention policies.
"""
import logging
from typing import List, Optional, Dict, Any
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status, Query, Path

from app.models.user import User
from app.models.data_retention import (
    DataRetentionPolicy, DataRetentionTracking, DataDeletionLog,
    RetentionPeriod, RetentionType, RetentionStatus, EntityType
)
from app.services.data_retention import DataRetentionService
from app.services.auth import get_current_admin

# Configure logger
logger = logging.getLogger(__name__)

# Create router
router = APIRouter(
    prefix="/data-retention",
    tags=["admin", "data-retention"],
    responses={
        401: {"description": "Unauthorized"},
        403: {"description": "Forbidden"},
        404: {"description": "Not found"}
    }
)


@router.get("/policies", response_model=List[DataRetentionPolicy])
async def list_policies(
    entity_type: Optional[EntityType] = None,
    is_active: Optional[bool] = None,
    current_admin: User = Depends(get_current_admin),
    retention_service: DataRetentionService = Depends()
):
    """
    List all data retention policies with optional filtering.
    Admin only.
    """
    return await retention_service.get_policies(entity_type=entity_type, is_active=is_active)


@router.post("/policies", response_model=DataRetentionPolicy, status_code=status.HTTP_201_CREATED)
async def create_policy(
    policy_data: Dict[str, Any],
    current_admin: User = Depends(get_current_admin),
    retention_service: DataRetentionService = Depends()
):
    """
    Create a new data retention policy.
    Admin only.
    """
    return await retention_service.create_policy(policy_data, created_by=current_admin.id)


@router.get("/policies/{policy_id}", response_model=DataRetentionPolicy)
async def get_policy(
    policy_id: UUID = Path(..., description="The ID of the policy"),
    current_admin: User = Depends(get_current_admin),
    retention_service: DataRetentionService = Depends()
):
    """
    Get a specific data retention policy by ID.
    Admin only.
    """
    policy = await retention_service.get_policy(policy_id)
    if not policy:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Policy with ID {policy_id} not found"
        )
    return policy


@router.put("/policies/{policy_id}", response_model=DataRetentionPolicy)
async def update_policy(
    policy_data: Dict[str, Any],
    policy_id: UUID = Path(..., description="The ID of the policy"),
    current_admin: User = Depends(get_current_admin),
    retention_service: DataRetentionService = Depends()
):
    """
    Update a data retention policy.
    Admin only.
    """
    policy = await retention_service.update_policy(policy_id, policy_data)
    if not policy:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Policy with ID {policy_id} not found"
        )
    return policy


@router.delete("/policies/{policy_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_policy(
    policy_id: UUID = Path(..., description="The ID of the policy"),
    current_admin: User = Depends(get_current_admin),
    retention_service: DataRetentionService = Depends()
):
    """
    Delete a data retention policy.
    Admin only.
    """
    success = await retention_service.delete_policy(policy_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Policy with ID {policy_id} not found"
        )
    return None


@router.get("/tracking", response_model=List[DataRetentionTracking])
async def list_tracked_entities(
    entity_type: Optional[EntityType] = None,
    entity_id: Optional[str] = None,
    status: Optional[RetentionStatus] = None,
    limit: int = Query(100, ge=1, le=1000),
    current_admin: User = Depends(get_current_admin),
    retention_service: DataRetentionService = Depends()
):
    """
    List entities being tracked for retention.
    Admin only.
    """
    # Implement query logic for tracked entities
    from sqlmodel import select, and_
    
    query = select(DataRetentionTracking)
    conditions = []
    
    if entity_type:
        conditions.append(DataRetentionTracking.entity_type == entity_type)
    if entity_id:
        conditions.append(DataRetentionTracking.entity_id == entity_id)
    if status:
        conditions.append(DataRetentionTracking.status == status)
    
    if conditions:
        query = query.where(and_(*conditions))
    
    query = query.limit(limit)
    
    return retention_service.session.exec(query).all()


@router.post("/tracking/{tracking_id}/approve", response_model=DataRetentionTracking)
async def approve_deletion(
    tracking_id: UUID = Path(..., description="The ID of the tracking record"),
    current_admin: User = Depends(get_current_admin),
    retention_service: DataRetentionService = Depends()
):
    """
    Approve an entity for deletion.
    Admin only.
    """
    tracking = await retention_service.approve_deletion(tracking_id, approved_by=current_admin.id)
    if not tracking:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Tracking record with ID {tracking_id} not found"
        )
    return tracking


@router.post("/tracking/{tracking_id}/legal-hold", response_model=DataRetentionTracking)
async def place_legal_hold(
    reason: str,
    tracking_id: UUID = Path(..., description="The ID of the tracking record"),
    current_admin: User = Depends(get_current_admin),
    retention_service: DataRetentionService = Depends()
):
    """
    Place a legal hold on an entity to prevent deletion.
    Admin only.
    """
    tracking = await retention_service.place_legal_hold(tracking_id, reason=reason)
    if not tracking:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Tracking record with ID {tracking_id} not found"
        )
    return tracking


@router.post("/run-purge", response_model=Dict[str, Any])
async def run_purge_job(
    entity_types: Optional[List[EntityType]] = None,
    batch_size: int = Query(100, ge=1, le=1000),
    dry_run: bool = Query(False),
    current_admin: User = Depends(get_current_admin),
    retention_service: DataRetentionService = Depends()
):
    """
    Manually trigger the data purge job.
    Admin only.
    """
    results = await retention_service.run_purge_job(
        entity_types=entity_types,
        batch_size=batch_size,
        dry_run=dry_run
    )
    return results


@router.get("/deletion-logs", response_model=List[DataDeletionLog])
async def list_deletion_logs(
    entity_type: Optional[EntityType] = None,
    entity_id: Optional[str] = None,
    success: Optional[bool] = None,
    limit: int = Query(100, ge=1, le=1000),
    current_admin: User = Depends(get_current_admin),
    retention_service: DataRetentionService = Depends()
):
    """
    List deletion logs.
    Admin only.
    """
    # Implement query logic for deletion logs
    from sqlmodel import select, and_
    
    query = select(DataDeletionLog)
    conditions = []
    
    if entity_type:
        conditions.append(DataDeletionLog.entity_type == entity_type)
    if entity_id:
        conditions.append(DataDeletionLog.entity_id == entity_id)
    if success is not None:
        conditions.append(DataDeletionLog.success == success)
    
    if conditions:
        query = query.where(and_(*conditions))
    
    query = query.limit(limit)
    
    return retention_service.session.exec(query).all() 