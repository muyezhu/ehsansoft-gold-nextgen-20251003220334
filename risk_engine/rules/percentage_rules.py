"""
Percentage-based risk rules.

This module defines rules that detect anomalies based on percentage increases
compared to historical patterns.
"""

import uuid
from decimal import Decimal
from datetime import datetime, timedelta
from typing import Dict, Any, Optional, List

from risk_engine.models import RiskRule, RiskAlert, RiskLevel, ActionType, RuleType

class VolumeIncreaseRule:
    """
    Detects when a user's transaction volume increases by a significant percentage
    compared to their historical average.
    
    Rule parameters:
    - increase_threshold: Percentage increase that triggers the rule (e.g., 10 = 10x)
    - min_history_days: Minimum days of history required
    - min_transactions: Minimum number of previous transactions required
    - window_days: Number of days to look back for comparison
    """
    
    def evaluate(self, transaction_data: Dict[str, Any], user_data: Dict[str, Any], rule: RiskRule) -> Optional[RiskAlert]:
        """Evaluate transaction against percentage increase thresholds"""
        # Extract parameters
        increase_threshold = Decimal(str(rule.parameters.get("increase_threshold", 10)))  # Default to 10x increase
        min_history_days = int(rule.parameters.get("min_history_days", 7))
        min_transactions = int(rule.parameters.get("min_transactions", 3))
        window_days = int(rule.parameters.get("window_days", 30))
        
        # Extract current transaction data
        user_id = transaction_data.get("user_id")
        transaction_type = transaction_data.get("transaction_type")
        amount = Decimal(str(transaction_data.get("amount", 0)))
        currency = transaction_data.get("currency")
        
        # Validate required data is present
        if not all([user_id, transaction_type, amount, currency]):
            return None
        
        # Get user's history data
        user_history = self._get_user_history(
            user_data, currency, window_days, transaction_type
        )
        
        # Check if we have enough history
        account_age_days = user_history.get("account_age_days", 0)
        transaction_count = user_history.get("transaction_count", 0)
        
        # Skip if we don't have enough history
        if account_age_days < min_history_days or transaction_count < min_transactions:
            return None
        
        # Get average transaction amount
        avg_amount = user_history.get("average_amount", Decimal("0"))
        
        # Skip if average is zero (avoid division by zero)
        if avg_amount <= 0:
            return None
        
        # Calculate percentage increase
        increase_ratio = amount / avg_amount
        
        # Check if increase ratio exceeds threshold
        if increase_ratio >= increase_threshold:
            # Create alert
            return RiskAlert(
                id=str(uuid.uuid4()),
                user_id=user_id,
                rule_id=rule.id,
                transaction_id=transaction_data.get("id"),
                risk_level=rule.risk_level,
                activity_type=transaction_type,
                amount=amount,
                currency=currency,
                title=f"Unusual {transaction_type} increase detected",
                description=(
                    f"User initiated a {transaction_type} of {amount} {currency}, which is "
                    f"{increase_ratio:.1f}x their average of {avg_amount} {currency}"
                ),
                threshold_value=avg_amount * increase_threshold,
                actual_value=amount,
                metadata={
                    "average_amount": str(avg_amount),
                    "increase_ratio": str(increase_ratio),
                    "threshold_ratio": str(increase_threshold),
                    "transaction_count": transaction_count,
                    "account_age_days": account_age_days
                }
            )
            
        return None
    
    def _get_user_history(self, user_data: Dict[str, Any], currency: str, window_days: int, transaction_type: str) -> Dict[str, Any]:
        """Get user's transaction history metrics for analysis"""
        # In a real implementation, this would query the database
        # For this example, we'll use the user_data passed in
        
        # Get transactions within time window
        now = datetime.now()
        window_start = now - timedelta(days=window_days)
        
        # Filter to relevant transactions of the same type and currency
        transactions = user_data.get("transactions", [])
        relevant_txns = [
            txn for txn in transactions
            if txn.get("currency") == currency
            and txn.get("transaction_type") == transaction_type
            and datetime.fromisoformat(txn.get("created_at")) >= window_start
        ]
        
        # Calculate metrics
        transaction_count = len(relevant_txns)
        total_amount = sum(Decimal(str(txn.get("amount", 0))) for txn in relevant_txns)
        average_amount = total_amount / transaction_count if transaction_count > 0 else Decimal("0")
        
        # Calculate account age
        created_at = user_data.get("created_at")
        account_age_days = 0
        if created_at:
            account_created = datetime.fromisoformat(created_at)
            account_age_days = (now - account_created).days
        
        return {
            "transaction_count": transaction_count,
            "total_amount": total_amount,
            "average_amount": average_amount,
            "account_age_days": account_age_days
        } 