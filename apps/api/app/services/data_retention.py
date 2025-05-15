"""
Service for managing data retention policies and automated data purging.
"""
import logging
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional, Tuple, Set
from uuid import UUID
from sqlmodel import Session, select, and_, or_, func
from fastapi import Depends, HTTPException

from app.database import get_session
from app.models.data_retention import (
    DataRetentionPolicy, DataRetentionTracking, DataDeletionLog,
    RetentionPeriod, RetentionType, RetentionStatus, EntityType,
    get_deletion_date
)

# Configure logger
logger = logging.getLogger(__name__)


class DataRetentionService:
    """Service for managing data retention policies and purging old data"""
    
    def __init__(self, session: Session = Depends(get_session)):
        self.session = session
    
    async def create_policy(self, policy_data: Dict[str, Any], created_by: str) -> DataRetentionPolicy:
        """
        Create a new data retention policy.
        
        Args:
            policy_data: Policy data
            created_by: ID of the user creating the policy
            
        Returns:
            Created policy
        """
        try:
            # Convert retention period to days if not provided
            if "retention_period" in policy_data and "keep_days" not in policy_data:
                period = RetentionPeriod(policy_data["retention_period"])
                from_date = datetime.utcnow()
                to_date = get_deletion_date(period, from_date)
                policy_data["keep_days"] = (to_date - from_date).days
            
            policy = DataRetentionPolicy(
                **policy_data,
                created_by=created_by
            )
            
            self.session.add(policy)
            self.session.commit()
            self.session.refresh(policy)
            return policy
        
        except Exception as e:
            self.session.rollback()
            logger.error(f"Error creating data retention policy: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to create data retention policy")
    
    async def get_policy(self, policy_id: UUID) -> Optional[DataRetentionPolicy]:
        """
        Get a data retention policy by ID.
        
        Args:
            policy_id: Policy ID
            
        Returns:
            Policy or None if not found
        """
        return self.session.exec(
            select(DataRetentionPolicy).where(DataRetentionPolicy.id == policy_id)
        ).first()
    
    async def get_policies(
        self, 
        entity_type: Optional[EntityType] = None,
        is_active: Optional[bool] = None
    ) -> List[DataRetentionPolicy]:
        """
        Get all data retention policies, optionally filtered.
        
        Args:
            entity_type: Filter by entity type
            is_active: Filter by active status
            
        Returns:
            List of policies
        """
        query = select(DataRetentionPolicy)
        if entity_type:
            query = query.where(DataRetentionPolicy.entity_type == entity_type)
        if is_active is not None:
            query = query.where(DataRetentionPolicy.is_active == is_active)
        
        return self.session.exec(query).all()
    
    async def update_policy(self, policy_id: UUID, policy_data: Dict[str, Any]) -> Optional[DataRetentionPolicy]:
        """
        Update a data retention policy.
        
        Args:
            policy_id: Policy ID
            policy_data: Updated policy data
            
        Returns:
            Updated policy or None if not found
        """
        try:
            policy = await self.get_policy(policy_id)
            if not policy:
                return None
            
            # Update fields
            for key, value in policy_data.items():
                if hasattr(policy, key):
                    setattr(policy, key, value)
            
            # Update timestamp
            policy.updated_at = datetime.utcnow()
            
            self.session.add(policy)
            self.session.commit()
            self.session.refresh(policy)
            return policy
        
        except Exception as e:
            self.session.rollback()
            logger.error(f"Error updating data retention policy: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to update data retention policy")
    
    async def delete_policy(self, policy_id: UUID) -> bool:
        """
        Delete a data retention policy.
        
        Args:
            policy_id: Policy ID
            
        Returns:
            True if deleted, False if not found
        """
        try:
            policy = await self.get_policy(policy_id)
            if not policy:
                return False
            
            self.session.delete(policy)
            self.session.commit()
            return True
        
        except Exception as e:
            self.session.rollback()
            logger.error(f"Error deleting data retention policy: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to delete data retention policy")
    
    async def track_entity(
        self, 
        policy_id: UUID,
        entity_type: EntityType,
        entity_id: str,
        entity_table: str,
        last_activity_date: Optional[datetime] = None,
        metadata: Optional[Dict[str, Any]] = None
    ) -> DataRetentionTracking:
        """
        Start tracking an entity for data retention.
        
        Args:
            policy_id: Policy ID
            entity_type: Entity type
            entity_id: Entity ID
            entity_table: Database table
            last_activity_date: Last activity date
            metadata: Additional metadata
            
        Returns:
            Created tracking record
        """
        try:
            # Check if already tracking
            existing = self.session.exec(
                select(DataRetentionTracking).where(
                    and_(
                        DataRetentionTracking.entity_type == entity_type,
                        DataRetentionTracking.entity_id == entity_id,
                        DataRetentionTracking.entity_table == entity_table
                    )
                )
            ).first()
            
            if existing:
                # Update existing tracking
                existing.policy_id = policy_id
                existing.last_activity_date = last_activity_date or datetime.utcnow()
                if metadata:
                    existing.metadata = metadata
                
                self.session.add(existing)
                self.session.commit()
                self.session.refresh(existing)
                return existing
            
            # Get policy for approval requirements
            policy = await self.get_policy(policy_id)
            if not policy:
                raise ValueError(f"Policy with ID {policy_id} not found")
            
            # Create new tracking record
            tracking = DataRetentionTracking(
                policy_id=policy_id,
                entity_type=entity_type,
                entity_id=entity_id,
                entity_table=entity_table,
                last_activity_date=last_activity_date or datetime.utcnow(),
                approval_required=policy.requires_approval,
                metadata=metadata
            )
            
            self.session.add(tracking)
            self.session.commit()
            self.session.refresh(tracking)
            return tracking
        
        except Exception as e:
            self.session.rollback()
            logger.error(f"Error tracking entity for data retention: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to track entity for data retention")
    
    async def schedule_deletion(
        self, 
        tracking_id: UUID,
        scheduled_deletion_date: Optional[datetime] = None
    ) -> Optional[DataRetentionTracking]:
        """
        Schedule an entity for deletion.
        
        Args:
            tracking_id: Tracking ID
            scheduled_deletion_date: When to delete the entity
            
        Returns:
            Updated tracking record or None if not found
        """
        try:
            tracking = self.session.exec(
                select(DataRetentionTracking).where(DataRetentionTracking.id == tracking_id)
            ).first()
            
            if not tracking:
                return None
            
            # Set status to scheduled for deletion
            tracking.status = RetentionStatus.SCHEDULED_FOR_DELETION
            tracking.scheduled_deletion_date = scheduled_deletion_date or datetime.utcnow()
            
            self.session.add(tracking)
            self.session.commit()
            self.session.refresh(tracking)
            return tracking
        
        except Exception as e:
            self.session.rollback()
            logger.error(f"Error scheduling entity for deletion: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to schedule entity for deletion")
    
    async def approve_deletion(
        self, 
        tracking_id: UUID,
        approved_by: str
    ) -> Optional[DataRetentionTracking]:
        """
        Approve an entity for deletion.
        
        Args:
            tracking_id: Tracking ID
            approved_by: ID of the user approving the deletion
            
        Returns:
            Updated tracking record or None if not found
        """
        try:
            tracking = self.session.exec(
                select(DataRetentionTracking).where(DataRetentionTracking.id == tracking_id)
            ).first()
            
            if not tracking:
                return None
            
            # Check if approval is required
            if not tracking.approval_required:
                logger.warning(f"Approval not required for tracking ID {tracking_id}")
            
            # Set status to approved for deletion
            tracking.status = RetentionStatus.DELETION_APPROVED
            tracking.approved_by = approved_by
            tracking.approval_date = datetime.utcnow()
            
            self.session.add(tracking)
            self.session.commit()
            self.session.refresh(tracking)
            return tracking
        
        except Exception as e:
            self.session.rollback()
            logger.error(f"Error approving entity for deletion: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to approve entity for deletion")
    
    async def place_legal_hold(
        self, 
        tracking_id: UUID,
        reason: str
    ) -> Optional[DataRetentionTracking]:
        """
        Place a legal hold on an entity to prevent deletion.
        
        Args:
            tracking_id: Tracking ID
            reason: Reason for the legal hold
            
        Returns:
            Updated tracking record or None if not found
        """
        try:
            tracking = self.session.exec(
                select(DataRetentionTracking).where(DataRetentionTracking.id == tracking_id)
            ).first()
            
            if not tracking:
                return None
            
            # Set status to legal hold
            tracking.status = RetentionStatus.LEGAL_HOLD
            tracking.legal_hold_reason = reason
            
            self.session.add(tracking)
            self.session.commit()
            self.session.refresh(tracking)
            return tracking
        
        except Exception as e:
            self.session.rollback()
            logger.error(f"Error placing legal hold on entity: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to place legal hold on entity")
    
    async def find_entities_for_deletion(
        self, 
        entity_type: Optional[EntityType] = None,
        cutoff_date: Optional[datetime] = None,
        limit: int = 100
    ) -> List[DataRetentionTracking]:
        """
        Find entities that are ready for deletion based on retention policies.
        
        Args:
            entity_type: Filter by entity type
            cutoff_date: Override the cutoff date
            limit: Maximum number of entities to return
            
        Returns:
            List of entities ready for deletion
        """
        now = datetime.utcnow()
        cutoff = cutoff_date or now
        
        # Find entities that are scheduled for deletion and past their deletion date
        scheduled_query = select(DataRetentionTracking).where(
            and_(
                DataRetentionTracking.status == RetentionStatus.SCHEDULED_FOR_DELETION,
                DataRetentionTracking.scheduled_deletion_date <= cutoff
            )
        )
        
        # Find entities that are approved for deletion
        approved_query = select(DataRetentionTracking).where(
            DataRetentionTracking.status == RetentionStatus.DELETION_APPROVED
        )
        
        # Combine queries
        query = select(DataRetentionTracking).where(
            or_(
                and_(
                    DataRetentionTracking.status == RetentionStatus.SCHEDULED_FOR_DELETION,
                    DataRetentionTracking.scheduled_deletion_date <= cutoff
                ),
                DataRetentionTracking.status == RetentionStatus.DELETION_APPROVED
            )
        )
        
        # Filter by entity type if provided
        if entity_type:
            query = query.where(DataRetentionTracking.entity_type == entity_type)
        
        # Apply limit
        query = query.limit(limit)
        
        return self.session.exec(query).all()
    
    async def find_inactive_entities(
        self, 
        policy_id: UUID,
        inactivity_days: int,
        limit: int = 100
    ) -> List[Tuple[str, str]]:
        """
        Find entities that should be scheduled for deletion based on inactivity.
        
        Args:
            policy_id: Policy ID
            inactivity_days: Number of days of inactivity
            limit: Maximum number of entities to return
            
        Returns:
            List of entity IDs and tables that are inactive
        """
        try:
            # Get policy
            policy = await self.get_policy(policy_id)
            if not policy:
                raise ValueError(f"Policy with ID {policy_id} not found")
            
            # Check if policy is active
            if not policy.is_active:
                logger.warning(f"Policy {policy_id} is not active")
                return []
            
            inactivity_cutoff = datetime.utcnow() - timedelta(days=inactivity_days)
            entity_ids = []
            
            # Process each table specified in the policy
            for table_name in policy.applies_to_tables:
                # This is a simplified approach - in a real implementation,
                # you would need to dynamically query each table
                # Here we're assuming each table has id and updated_at columns
                try:
                    # Using raw SQL since we need to dynamically select from tables
                    result = self.session.execute(
                        f"""
                        SELECT id FROM {table_name}
                        WHERE updated_at < :cutoff_date
                        LIMIT :limit
                        """,
                        {"cutoff_date": inactivity_cutoff, "limit": limit}
                    )
                    
                    for row in result:
                        entity_ids.append((str(row[0]), table_name))
                
                except Exception as table_error:
                    logger.error(f"Error querying table {table_name}: {str(table_error)}")
            
            return entity_ids
        
        except Exception as e:
            logger.error(f"Error finding inactive entities: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to find inactive entities")
    
    async def execute_deletion(
        self, 
        tracking_id: UUID,
        performed_by: str = "system"
    ) -> Optional[DataDeletionLog]:
        """
        Execute deletion of an entity based on its tracking record.
        
        Args:
            tracking_id: Tracking ID
            performed_by: ID of the user/system performing the deletion
            
        Returns:
            Deletion log or None if not deleted
        """
        try:
            # Get tracking record
            tracking = self.session.exec(
                select(DataRetentionTracking).where(DataRetentionTracking.id == tracking_id)
            ).first()
            
            if not tracking:
                logger.warning(f"Tracking record with ID {tracking_id} not found")
                return None
            
            # Check if entity can be deleted
            if tracking.status == RetentionStatus.LEGAL_HOLD:
                logger.warning(f"Entity {tracking.entity_id} is on legal hold, cannot delete")
                return None
            
            if tracking.approval_required and tracking.status != RetentionStatus.DELETION_APPROVED:
                logger.warning(f"Entity {tracking.entity_id} requires approval for deletion")
                return None
            
            # Get policy for deletion method
            policy = await self.get_policy(tracking.policy_id)
            if not policy:
                raise ValueError(f"Policy with ID {tracking.policy_id} not found")
            
            # Prepare deletion log
            deletion_log = DataDeletionLog(
                policy_id=tracking.policy_id,
                tracking_id=tracking.id,
                entity_type=tracking.entity_type,
                entity_id=tracking.entity_id,
                entity_table=tracking.entity_table,
                deletion_method=policy.retention_type,
                performed_by=performed_by,
                deletion_reason="Automated data retention policy",
                metadata=tracking.metadata
            )
            
            try:
                # Execute deletion based on retention type
                if policy.retention_type == RetentionType.SECURE:
                    # Secure deletion requires extra steps to overwrite data
                    # This is a placeholder for actual secure deletion implementation
                    logger.info(f"Performing secure deletion of {tracking.entity_table}/{tracking.entity_id}")
                    
                    # Here you would implement secure overwriting
                    # For example, updating sensitive columns with random data first
                    # before deleting the record
                    pass
                
                # Delete the record using raw SQL for dynamic table handling
                # In a real implementation, we'd use proper ORM models
                result = self.session.execute(
                    f"DELETE FROM {tracking.entity_table} WHERE id = :entity_id",
                    {"entity_id": tracking.entity_id}
                )
                
                if result.rowcount == 0:
                    logger.warning(f"No rows deleted for {tracking.entity_table}/{tracking.entity_id}")
                    deletion_log.success = False
                    deletion_log.error_message = f"Entity not found in {tracking.entity_table}"
                else:
                    logger.info(f"Successfully deleted {tracking.entity_table}/{tracking.entity_id}")
                
                # Update tracking record
                tracking.status = RetentionStatus.DELETED
                tracking.deletion_date = datetime.utcnow()
                
                # Save deletion log
                self.session.add(deletion_log)
                self.session.add(tracking)
                self.session.commit()
                self.session.refresh(deletion_log)
                
                return deletion_log
            
            except Exception as deletion_error:
                self.session.rollback()
                logger.error(f"Error executing deletion: {str(deletion_error)}")
                
                # Log the failed deletion attempt
                deletion_log.success = False
                deletion_log.error_message = str(deletion_error)
                self.session.add(deletion_log)
                self.session.commit()
                
                return deletion_log
        
        except Exception as e:
            self.session.rollback()
            logger.error(f"Error in execute_deletion: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to execute deletion")
    
    async def run_purge_job(
        self, 
        entity_types: Optional[List[EntityType]] = None,
        batch_size: int = 100,
        dry_run: bool = False
    ) -> Dict[str, Any]:
        """
        Run the purge job to delete data based on retention policies.
        
        Args:
            entity_types: Types of entities to purge
            batch_size: Maximum number of entities to delete in one run
            dry_run: If True, don't actually delete data
            
        Returns:
            Summary of purge operation
        """
        start_time = datetime.utcnow()
        results = {
            "started_at": start_time.isoformat(),
            "entity_types": entity_types,
            "dry_run": dry_run,
            "entities_processed": 0,
            "entities_deleted": 0,
            "entities_failed": 0,
            "entities_skipped": 0,
            "errors": []
        }
        
        try:
            # Get all active policies
            policies = await self.get_policies(is_active=True)
            if not policies:
                logger.info("No active retention policies found")
                results["message"] = "No active retention policies found"
                return results
            
            # Filter by entity type if specified
            if entity_types:
                policies = [p for p in policies if p.entity_type in entity_types]
            
            # Process each policy
            for policy in policies:
                logger.info(f"Processing policy: {policy.name} ({policy.id})")
                
                try:
                    # Find entities scheduled for deletion
                    entities = await self.find_entities_for_deletion(
                        entity_type=policy.entity_type,
                        limit=batch_size
                    )
                    
                    for entity in entities:
                        results["entities_processed"] += 1
                        
                        if dry_run:
                            logger.info(f"[DRY RUN] Would delete {entity.entity_table}/{entity.entity_id}")
                            results["entities_skipped"] += 1
                            continue
                        
                        # Execute deletion
                        deletion_log = await self.execute_deletion(entity.id)
                        
                        if deletion_log and deletion_log.success:
                            results["entities_deleted"] += 1
                        else:
                            results["entities_failed"] += 1
                            if deletion_log and deletion_log.error_message:
                                results["errors"].append({
                                    "entity_id": entity.entity_id,
                                    "entity_table": entity.entity_table,
                                    "error": deletion_log.error_message
                                })
                    
                    # Find inactive entities that should be scheduled for deletion
                    inactive_entities = await self.find_inactive_entities(
                        policy_id=policy.id,
                        inactivity_days=policy.keep_days,
                        limit=batch_size
                    )
                    
                    for entity_id, table_name in inactive_entities:
                        if dry_run:
                            logger.info(f"[DRY RUN] Would schedule {table_name}/{entity_id} for deletion")
                            continue
                        
                        # Track and schedule entity for deletion
                        tracking = await self.track_entity(
                            policy_id=policy.id,
                            entity_type=policy.entity_type,
                            entity_id=entity_id,
                            entity_table=table_name
                        )
                        
                        # Calculate deletion date
                        deletion_date = datetime.utcnow() + timedelta(days=7)  # 1 week grace period
                        
                        # Schedule for deletion
                        await self.schedule_deletion(tracking.id, deletion_date)
                
                except Exception as policy_error:
                    logger.error(f"Error processing policy {policy.id}: {str(policy_error)}")
                    results["errors"].append({
                        "policy_id": str(policy.id),
                        "policy_name": policy.name,
                        "error": str(policy_error)
                    })
            
            # Calculate duration
            end_time = datetime.utcnow()
            duration = (end_time - start_time).total_seconds()
            results["ended_at"] = end_time.isoformat()
            results["duration_seconds"] = duration
            
            logger.info(f"Purge job completed in {duration:.2f} seconds")
            return results
        
        except Exception as e:
            logger.error(f"Error running purge job: {str(e)}")
            end_time = datetime.utcnow()
            results["ended_at"] = end_time.isoformat()
            results["duration_seconds"] = (end_time - start_time).total_seconds()
            results["status"] = "failed"
            results["error"] = str(e)
            return results 