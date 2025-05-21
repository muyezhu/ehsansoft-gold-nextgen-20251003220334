"""
Threshold-based risk rules.

This module defines rules that detect anomalies based on fixed thresholds.
"""

import uuid
from decimal import Decimal
from datetime import datetime, timedelta
from typing import Dict, Any, Optional, List

from risk_engine.models import RiskRule, RiskAlert, RiskLevel, ActionType, RuleType

class ThresholdRule:
    """Base class for threshold-based risk rules"""
    
    def evaluate(self, transaction_data: Dict[str, Any], user_data: Dict[str, Any], rule: RiskRule) -> Optional[RiskAlert]:
        """
        Evaluate a transaction against the rule
        
        Args:
            transaction_data: Transaction data to evaluate
            user_data: User data for context
            rule: Rule configuration
            
        Returns:
            RiskAlert if rule is triggered, None otherwise
        """
        # Implement in subclasses
        raise NotImplementedError("Subclasses must implement evaluate")

class VolumeThresholdRule(ThresholdRule):
    """
    Detects when a user's daily transaction volume exceeds a threshold.
    
    Rule parameters:
    - threshold: Maximum daily volume allowed per currency
    - currencies: List of currencies to monitor
    - window_hours: Lookback window in hours (default: 24)
    """
    
    def evaluate(self, transaction_data: Dict[str, Any], user_data: Dict[str, Any], rule: RiskRule) -> Optional[RiskAlert]:
        """Evaluate transaction volume against daily thresholds"""
        # Extract parameters
        threshold = Decimal(str(rule.parameters.get("threshold", 0)))
        currencies = rule.parameters.get("currencies", [])
        window_hours = int(rule.parameters.get("window_hours", 24))
        
        # Extract current transaction data
        user_id = transaction_data.get("user_id")
        transaction_type = transaction_data.get("transaction_type")
        amount = Decimal(str(transaction_data.get("amount", 0)))
        currency = transaction_data.get("currency")
        
        # Validate required data is present
        if not all([user_id, transaction_type, amount, currency]):
            return None
        
        # Skip if currency is not being monitored
        if currencies and currency not in currencies:
            return None
        
        # Get user's daily volume for this currency
        daily_volume = self._calculate_daily_volume(
            user_data, currency, window_hours
        )
        
        # Add current transaction amount
        new_volume = daily_volume + amount
        
        # Check if threshold is exceeded
        if new_volume > threshold:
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
                title=f"Daily {currency} volume threshold exceeded",
                description=(
                    f"User has exceeded the daily {currency} volume threshold of "
                    f"{threshold}. Current volume: {new_volume}"
                ),
                threshold_value=threshold,
                actual_value=new_volume,
                metadata={
                    "daily_volume": str(daily_volume),
                    "new_volume": str(new_volume),
                    "threshold": str(threshold),
                    "window_hours": window_hours
                }
            )
            
        return None
    
    def _calculate_daily_volume(self, user_data: Dict[str, Any], currency: str, window_hours: int) -> Decimal:
        """Calculate user's transaction volume for a given currency in the specified window"""
        # In a real implementation, this would query the database
        # For this example, we'll use the user_data passed in
        
        # Get transactions within time window
        now = datetime.now()
        window_start = now - timedelta(hours=window_hours)
        
        # Filter to relevant transactions
        transactions = user_data.get("transactions", [])
        relevant_txns = [
            txn for txn in transactions
            if txn.get("currency") == currency
            and datetime.fromisoformat(txn.get("created_at")) >= window_start
        ]
        
        # Sum amounts
        volume = sum(Decimal(str(txn.get("amount", 0))) for txn in relevant_txns)
        return volume


class AbsoluteThresholdRule(ThresholdRule):
    """
    Detects when a single transaction exceeds an absolute threshold.
    
    Rule parameters:
    - thresholds: Dict mapping currency to threshold amount
    - transaction_types: List of transaction types to check (withdrawal, deposit, etc.)
    """
    
    def evaluate(self, transaction_data: Dict[str, Any], user_data: Dict[str, Any], rule: RiskRule) -> Optional[RiskAlert]:
        """Evaluate single transaction against absolute thresholds"""
        # Extract parameters
        thresholds = rule.parameters.get("thresholds", {})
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
        
        # Get threshold for this currency
        threshold = Decimal(str(thresholds.get(currency, 0)))
        
        # Skip if no threshold defined
        if threshold <= 0:
            return None
        
        # Check if amount exceeds threshold
        if amount > threshold:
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
                title=f"Large {transaction_type} detected",
                description=(
                    f"User has initiated a {transaction_type} of {amount} {currency}, "
                    f"which exceeds the threshold of {threshold}"
                ),
                threshold_value=threshold,
                actual_value=amount,
                metadata={
                    "threshold": str(threshold),
                    "transaction_type": transaction_type
                }
            )
            
        return None 