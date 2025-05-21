"""
Risk Engine Integration

This module provides middleware and dependencies for integrating the risk engine
with the main FastAPI application.
"""

import json
import logging
from typing import Dict, Any, Optional
from decimal import Decimal
from fastapi import Request, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session

from .api import evaluate_transaction
from .engine import RiskEngine
from .models import RiskAlert, AlertStatus

# Setup logging
logger = logging.getLogger("risk-engine-integration")

# Initialize the risk engine
risk_engine = RiskEngine()

async def check_transaction_risk(
    transaction_data: Dict[str, Any], 
    user_data: Optional[Dict[str, Any]],
    db: Session,
    background_tasks: BackgroundTasks,
) -> Dict[str, Any]:
    """
    Check a transaction for risk and handle alerts
    
    Args:
        transaction_data: Transaction data to evaluate
        user_data: User data for context
        db: Database session
        background_tasks: FastAPI background tasks
        
    Returns:
        Dict containing evaluation results:
        - approved: Boolean indicating if transaction is approved
        - risk_flag: Boolean indicating if transaction is flagged for review
        - message: Optional explanation message
    """
    # Evaluate the transaction
    result = evaluate_transaction(transaction_data, user_data)
    
    # Update the transaction in the database if needed
    if result["risk_flag"]:
        transaction_id = transaction_data.get("id")
        background_tasks.add_task(update_transaction_risk_flag, db, transaction_id, True)
        
        # If high risk, send notification to admins
        highest_risk = max([alert.get("risk_level", "low") for alert in result["alerts"]], default="low")
        if highest_risk in ["high", "critical"]:
            background_tasks.add_task(notify_admins_of_risk, db, transaction_id, result["alerts"])
    
    return result

async def update_transaction_risk_flag(db: Session, transaction_id: str, flagged: bool):
    """
    Update a transaction's risk flag in the database
    
    Args:
        db: Database session
        transaction_id: ID of the transaction to update
        flagged: Whether the transaction is flagged for risk
    """
    # In a real implementation, this would update the transaction in the database
    logger.info(f"Updating risk flag for transaction {transaction_id} to {flagged}")

async def notify_admins_of_risk(db: Session, transaction_id: str, alerts: list):
    """
    Send notifications to admins about high-risk transactions
    
    Args:
        db: Database session
        transaction_id: ID of the transaction
        alerts: List of risk alerts
    """
    # In a real implementation, this would send notifications
    logger.info(f"Notifying admins about high-risk transaction {transaction_id}")
    logger.info(f"Alerts: {len(alerts)}")

def risk_check_middleware(request: Request):
    """
    Middleware for checking transaction risk in API endpoints
    
    This function should be used as a dependency in FastAPI routes
    that process financial transactions.
    
    Args:
        request: FastAPI request object
    """
    # Example of how this would be used in a FastAPI route:
    #
    # @app.post("/api/v1/withdrawals")
    # async def create_withdrawal(
    #     withdrawal: WithdrawalCreate,
    #     risk_check = Depends(risk_check_middleware),
    #     db: Session = Depends(get_db),
    #     background_tasks: BackgroundTasks = None,
    #     current_user: User = Depends(get_current_user)
    # ):
    #     # Create the transaction
    #     transaction = create_withdrawal_transaction(db, current_user, withdrawal)
    #     
    #     # Check for risk
    #     transaction_data = transaction.dict()
    #     user_data = current_user.dict()
    #     risk_result = await check_transaction_risk(
    #         transaction_data, user_data, db, background_tasks
    #     )
    #     
    #     # If not approved, delete the transaction and return error
    #     if not risk_result["approved"]:
    #         db.delete(transaction)
    #         db.commit()
    #         raise HTTPException(
    #             status_code=status.HTTP_400_BAD_REQUEST,
    #             detail=risk_result["message"]
    #         )
    #     
    #     # Transaction is approved but flagged for review
    #     if risk_result["risk_flag"]:
    #         # Update the transaction status to "pending_review"
    #         transaction.status = "pending_review"
    #         db.commit()
    #         
    #         # Return response with warning about pending review
    #         return {
    #             "id": transaction.id,
    #             "status": "pending_review",
    #             "message": "Transaction is pending review by our team"
    #         }
    #     
    #     # Transaction is approved and not flagged
    #     return {"id": transaction.id, "status": "approved"}
    
    return request

class WithdrawalRiskCheck:
    """
    Dependency for checking withdrawal risk
    
    This class should be used as a dependency in FastAPI routes
    that process withdrawal transactions.
    """
    
    async def __call__(
        self,
        withdrawal_data: Dict[str, Any],
        db: Session,
        background_tasks: BackgroundTasks,
        user_data: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Check a withdrawal for risk
        
        Args:
            withdrawal_data: Withdrawal data to evaluate
            db: Database session
            background_tasks: FastAPI background tasks
            user_data: User data for context
            
        Returns:
            Dict containing evaluation results
        """
        # Convert withdrawal_data to transaction_data format
        transaction_data = {
            "id": withdrawal_data.get("id"),
            "user_id": user_data.get("id"),
            "transaction_type": "withdrawal",
            "amount": withdrawal_data.get("amount"),
            "currency": withdrawal_data.get("currency"),
            "created_at": withdrawal_data.get("created_at")
        }
        
        # Check for risk
        return await check_transaction_risk(transaction_data, user_data, db, background_tasks)

class DepositRiskCheck:
    """
    Dependency for checking deposit risk
    
    This class should be used as a dependency in FastAPI routes
    that process deposit transactions.
    """
    
    async def __call__(
        self,
        deposit_data: Dict[str, Any],
        db: Session,
        background_tasks: BackgroundTasks,
        user_data: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Check a deposit for risk
        
        Args:
            deposit_data: Deposit data to evaluate
            db: Database session
            background_tasks: FastAPI background tasks
            user_data: User data for context
            
        Returns:
            Dict containing evaluation results
        """
        # Convert deposit_data to transaction_data format
        transaction_data = {
            "id": deposit_data.get("id"),
            "user_id": user_data.get("id"),
            "transaction_type": "deposit",
            "amount": deposit_data.get("amount"),
            "currency": deposit_data.get("currency"),
            "created_at": deposit_data.get("created_at")
        }
        
        # Check for risk
        return await check_transaction_risk(transaction_data, user_data, db, background_tasks)

# Create singleton instances for use as dependencies
withdrawal_risk_check = WithdrawalRiskCheck()
deposit_risk_check = DepositRiskCheck() 