"""
Velocity-based risk rules.

This module defines rules that detect anomalies based on the velocity
of transactions (too many transactions in a short period).
"""

import uuid
from decimal import Decimal
from datetime import datetime, timedelta
from typing import Dict, Any, Optional, List

from risk_engine.models import RiskRule, RiskAlert, RiskLevel, ActionType, RuleType

class TransactionVelocityRule:
    """
    Detects when a user executes too many transactions in a short time period.
    
    Rule parameters:
    - max_count: Maximum number of transactions allowed in the window
    - window_minutes: Time window to consider in minutes
    - transaction_types: List of transaction types to monitor
    """
    
    def evaluate(self, transaction_data: Dict[str, Any], user_data: Dict[str, Any], rule: RiskRule) -> Optional[RiskAlert]:
        """Evaluate transaction velocity against thresholds"""
        # Extract parameters
        max_count = int(rule.parameters.get("max_count", 5))
        window_minutes = int(rule.parameters.get("window_minutes", 60))
        transaction_types = rule.parameters.get("transaction_types", [])
        
        # Extract current transaction data
        user_id = transaction_data.get("user_id")
        transaction_type = transaction_data.get("transaction_type")
        amount = Decimal(str(transaction_data.get("amount", 0)))
        currency = transaction_data.get("currency")
        
        # Validate required data is present
        if not all([user_id, transaction_type, amount, currency]):
            return None
        
        # Check if transaction type is being monitored
        if transaction_types and transaction_type not in transaction_types:
            return None
        
        # Count transactions within the time window
        transaction_count = self._count_recent_transactions(
            user_data, window_minutes, transaction_types
        )
        
        # Add current transaction
        current_count = transaction_count + 1
        
        # Check if count exceeds threshold
        if current_count > max_count:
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
                title=f"Transaction velocity threshold exceeded",
                description=(
                    f"User has executed {current_count} transactions in the last "
                    f"{window_minutes} minutes, exceeding the limit of {max_count}"
                ),
                threshold_value=Decimal(str(max_count)),
                actual_value=Decimal(str(current_count)),
                metadata={
                    "transaction_count": current_count,
                    "max_count": max_count,
                    "window_minutes": window_minutes,
                    "transaction_types": transaction_types
                }
            )
            
        return None
    
    def _count_recent_transactions(self, user_data: Dict[str, Any], window_minutes: int, transaction_types: List[str]) -> int:
        """Count user's transactions within the time window"""
        # In a real implementation, this would query the database
        # For this example, we'll use the user_data passed in
        
        # Get transactions within time window
        now = datetime.now()
        window_start = now - timedelta(minutes=window_minutes)
        
        # Filter to relevant transactions
        transactions = user_data.get("transactions", [])
        
        if transaction_types:
            # Filter to specified transaction types
            relevant_txns = [
                txn for txn in transactions
                if txn.get("transaction_type") in transaction_types
                and datetime.fromisoformat(txn.get("created_at")) >= window_start
            ]
        else:
            # All transaction types
            relevant_txns = [
                txn for txn in transactions
                if datetime.fromisoformat(txn.get("created_at")) >= window_start
            ]
        
        return len(relevant_txns)


class WithdrawalAfterDepositRule:
    """
    Detects when a withdrawal follows quickly after a large deposit,
    which could indicate money laundering or fraud.
    
    Rule parameters:
    - min_deposit_amount: Minimum deposit amount to trigger monitoring
    - window_hours: Time window to consider in hours
    - min_withdrawal_percentage: Minimum percentage of deposit amount withdrawn to trigger
    """
    
    def evaluate(self, transaction_data: Dict[str, Any], user_data: Dict[str, Any], rule: RiskRule) -> Optional[RiskAlert]:
        """Evaluate withdrawal after deposit patterns"""
        # Extract parameters
        min_deposit_amount = Decimal(str(rule.parameters.get("min_deposit_amount", 1000)))
        window_hours = int(rule.parameters.get("window_hours", 24))
        min_withdrawal_percentage = Decimal(str(rule.parameters.get("min_withdrawal_percentage", 70))) / 100
        
        # Extract current transaction data
        user_id = transaction_data.get("user_id")
        transaction_type = transaction_data.get("transaction_type")
        amount = Decimal(str(transaction_data.get("amount", 0)))
        currency = transaction_data.get("currency")
        
        # Validate required data is present
        if not all([user_id, transaction_type, amount, currency]):
            return None
        
        # Only process withdrawals
        if transaction_type != "withdrawal":
            return None
        
        # Find recent large deposits
        recent_deposits = self._find_recent_large_deposits(
            user_data, currency, window_hours, min_deposit_amount
        )
        
        # Skip if no recent large deposits
        if not recent_deposits:
            return None
        
        # Get the total recent deposit amount
        total_deposit = sum(Decimal(str(dep.get("amount", 0))) for dep in recent_deposits)
        
        # Calculate percentage being withdrawn
        withdrawal_percentage = amount / total_deposit
        
        # Check if withdrawal percentage exceeds threshold
        if withdrawal_percentage >= min_withdrawal_percentage:
            # Create alert
            largest_deposit = max(recent_deposits, key=lambda x: Decimal(str(x.get("amount", 0))))
            
            return RiskAlert(
                id=str(uuid.uuid4()),
                user_id=user_id,
                rule_id=rule.id,
                transaction_id=transaction_data.get("id"),
                risk_level=rule.risk_level,
                activity_type=transaction_type,
                amount=amount,
                currency=currency,
                title=f"Rapid withdrawal after deposit",
                description=(
                    f"User is withdrawing {amount} {currency} ({withdrawal_percentage:.1%} of recent deposits) "
                    f"within {window_hours} hours of making large deposits totaling {total_deposit} {currency}"
                ),
                threshold_value=total_deposit * min_withdrawal_percentage,
                actual_value=amount,
                metadata={
                    "total_deposit": str(total_deposit),
                    "withdrawal_percentage": str(withdrawal_percentage),
                    "min_withdrawal_percentage": str(min_withdrawal_percentage),
                    "window_hours": window_hours,
                    "largest_deposit_id": largest_deposit.get("id"),
                    "largest_deposit_amount": str(largest_deposit.get("amount")),
                    "largest_deposit_time": largest_deposit.get("created_at")
                }
            )
            
        return None
    
    def _find_recent_large_deposits(
        self, user_data: Dict[str, Any], currency: str, 
        window_hours: int, min_amount: Decimal
    ) -> List[Dict[str, Any]]:
        """Find recent large deposits for the user"""
        # In a real implementation, this would query the database
        # For this example, we'll use the user_data passed in
        
        # Get deposits within time window
        now = datetime.now()
        window_start = now - timedelta(hours=window_hours)
        
        # Filter to relevant deposits
        transactions = user_data.get("transactions", [])
        large_deposits = [
            txn for txn in transactions
            if txn.get("transaction_type") == "deposit"
            and txn.get("currency") == currency
            and Decimal(str(txn.get("amount", 0))) >= min_amount
            and datetime.fromisoformat(txn.get("created_at")) >= window_start
        ]
        
        return large_deposits 