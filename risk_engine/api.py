"""
Risk Engine API

This module provides an API for integrating the risk engine with the main application.
It can be used either as a library imported directly, or as a microservice with REST endpoints.
"""

import json
import logging
from typing import Dict, Any, List, Optional, Tuple, Union
from fastapi import FastAPI, Request, Response, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .engine import RiskEngine
from .models import RiskLevel, AlertStatus, RiskAlert

# Setup logging
logger = logging.getLogger("risk-engine-api")

# Initialize the risk engine
risk_engine = RiskEngine()

# Initialize FastAPI app if being used as a microservice
app = FastAPI(
    title="Risk Engine API",
    description="API for the MelliGold Risk Engine",
    version="1.0.0",
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API Models
class TransactionEvaluationRequest(BaseModel):
    """Request model for evaluating a transaction"""
    transaction_data: Dict[str, Any] = Field(..., description="Transaction data to evaluate")
    user_data: Optional[Dict[str, Any]] = Field(None, description="Optional user data for context")

class TransactionEvaluationResponse(BaseModel):
    """Response model for transaction evaluation"""
    approved: bool = Field(..., description="Whether the transaction is approved")
    alerts: List[Dict[str, Any]] = Field(default_factory=list, description="List of risk alerts generated")
    risk_flag: bool = Field(..., description="Whether the transaction has been flagged for review")
    message: Optional[str] = Field(None, description="Explanation message if transaction is declined")

class AlertUpdateRequest(BaseModel):
    """Request model for updating an alert status"""
    status: AlertStatus = Field(..., description="New status for the alert")
    notes: str = Field(..., description="Resolution notes")
    admin_id: str = Field(..., description="ID of the admin making the update")

class AlertResponse(BaseModel):
    """Response model for a risk alert"""
    id: str = Field(..., description="Alert ID")
    user_id: str = Field(..., description="User ID")
    rule_id: str = Field(..., description="Rule ID that triggered the alert")
    transaction_id: Optional[str] = Field(None, description="Transaction ID")
    risk_level: str = Field(..., description="Risk level")
    status: str = Field(..., description="Alert status")
    activity_type: str = Field(..., description="Activity type that triggered the alert")
    amount: float = Field(..., description="Transaction amount")
    currency: str = Field(..., description="Transaction currency")
    title: str = Field(..., description="Alert title")
    description: str = Field(..., description="Alert description")
    created_at: str = Field(..., description="When the alert was created")
    
    class Config:
        from_attributes = True

# Library API functions
def evaluate_transaction(transaction_data: Dict[str, Any], user_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """
    Evaluate a transaction for risk
    
    Args:
        transaction_data: Transaction data to evaluate
        user_data: Optional user data for context
        
    Returns:
        Dict containing evaluation results:
        - approved: Boolean indicating if transaction is approved
        - alerts: List of risk alerts generated
        - risk_flag: Boolean indicating if transaction is flagged for review
        - message: Optional explanation message
    """
    logger.info(f"Evaluating transaction {transaction_data.get('id')}")
    
    # Run evaluation
    approved, alerts = risk_engine.evaluate_transaction(transaction_data, user_data)
    
    # Determine if transaction should be flagged for review
    risk_flag = any(alert.risk_level in ["high", "critical"] for alert in alerts)
    
    # Prepare response
    response = {
        "approved": approved,
        "alerts": [alert.dict() for alert in alerts],
        "risk_flag": risk_flag,
        "message": None
    }
    
    # Add message if transaction is declined
    if not approved:
        response["message"] = "Transaction declined due to risk assessment"
    
    return response

def get_risk_alerts(
    user_id: Optional[str] = None,
    risk_level: Optional[str] = None,
    status: Optional[str] = None,
    limit: int = 100,
    offset: int = 0
) -> List[Dict[str, Any]]:
    """
    Get risk alerts with optional filtering
    
    Args:
        user_id: Optional user ID to filter by
        risk_level: Optional risk level to filter by
        status: Optional status to filter by
        limit: Maximum number of alerts to return
        offset: Offset for pagination
        
    Returns:
        List of risk alerts
    """
    alerts = risk_engine.get_alerts(user_id, risk_level, status, limit, offset)
    return [alert.dict() for alert in alerts]

def update_alert_status(alert_id: str, status: AlertStatus, notes: str, admin_id: str) -> bool:
    """
    Update the status of a risk alert
    
    Args:
        alert_id: ID of the alert to update
        status: New status for the alert
        notes: Resolution notes
        admin_id: ID of the admin making the update
        
    Returns:
        True if successful, False otherwise
    """
    return risk_engine.update_alert_status(alert_id, status, notes, admin_id)

# REST API Endpoints (if used as a microservice)
@app.post("/evaluate", response_model=TransactionEvaluationResponse)
async def api_evaluate_transaction(request: TransactionEvaluationRequest):
    """Evaluate a transaction for risk"""
    result = evaluate_transaction(request.transaction_data, request.user_data)
    return result

@app.get("/alerts", response_model=List[AlertResponse])
async def api_get_alerts(
    user_id: Optional[str] = None,
    risk_level: Optional[str] = None,
    status: Optional[str] = None,
    limit: int = 100,
    offset: int = 0
):
    """Get risk alerts with optional filtering"""
    return get_risk_alerts(user_id, risk_level, status, limit, offset)

@app.put("/alerts/{alert_id}", response_model=dict)
async def api_update_alert(alert_id: str, request: AlertUpdateRequest):
    """Update the status of a risk alert"""
    success = update_alert_status(alert_id, request.status, request.notes, request.admin_id)
    if not success:
        raise HTTPException(status_code=404, detail="Alert not found")
    return {"success": True}

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "ok", "version": "1.0.0"} 