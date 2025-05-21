"""
Risk Engine Core

This module is the main entry point for the risk engine, coordinating
rule evaluation, alert generation, and integration with other systems.
"""

import os
import uuid
import logging
import json
from decimal import Decimal
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional, Tuple, Union

from .models import RiskRule, RiskAlert, UserRiskProfile
from .rules import (
    VolumeThresholdRule,
    AbsoluteThresholdRule,
    VolumeIncreaseRule,
    TransactionVelocityRule
)

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger("risk-engine")

class RiskEngine:
    """
    Core risk evaluation engine that processes transactions against defined rules.
    
    This engine evaluates financial transactions against a set of risk rules
    to detect potential fraud, money laundering, or other suspicious activities.
    """
    
    def __init__(self, db_connection=None, redis_connection=None):
        """Initialize the risk engine with optional database and Redis connections"""
        self.db = db_connection
        self.redis = redis_connection
        
        # Initialize rule evaluators
        self.rule_evaluators = {
            "threshold": {
                "volume": VolumeThresholdRule(),
                "absolute": AbsoluteThresholdRule(),
            },
            "percentage": {
                "volume_increase": VolumeIncreaseRule(),
            },
            "velocity": {
                "transaction_count": TransactionVelocityRule(),
            }
        }
        
        # Cache of active rules
        self._rules_cache = None
        self._rules_cache_expiry = None
        
        logger.info("Risk Engine initialized")
    
    def load_rules(self, force_refresh=False) -> List[RiskRule]:
        """
        Load active risk rules from the database
        
        Args:
            force_refresh: Force a refresh of the rules cache
            
        Returns:
            List of active risk rules
        """
        # Check if we have a valid cache
        now = datetime.utcnow()
        cache_valid = (
            self._rules_cache is not None
            and self._rules_cache_expiry is not None
            and now < self._rules_cache_expiry
            and not force_refresh
        )
        
        if cache_valid:
            return self._rules_cache
        
        # In a real implementation, this would load rules from the database
        # For this example, we'll return hardcoded rules
        
        rules = [
            # Volume threshold rule for large daily withdrawals
            RiskRule(
                id="rule-001",
                name="Large Daily Withdrawal Volume",
                description="Flags users who withdraw unusually large amounts in a day",
                rule_type="threshold",
                enabled=True,
                risk_level="high",
                action="flag",
                parameters={
                    "threshold": 10000,  # 10,000 units per day
                    "currencies": ["XAU", "USD", "EUR", "IRT"],
                    "window_hours": 24,
                },
                scope={
                    "user_types": ["individual", "corporate"],
                    "transaction_types": ["withdrawal"],
                }
            ),
            
            # Single large transaction rule
            RiskRule(
                id="rule-002",
                name="Single Large Transaction",
                description="Flags single transactions above absolute thresholds",
                rule_type="threshold",
                enabled=True,
                risk_level="medium",
                action="flag",
                parameters={
                    "thresholds": {
                        "XAU": 5,      # 5 troy ounces of gold
                        "USD": 10000,  # $10,000
                        "EUR": 10000,  # €10,000
                        "IRT": 1000000000  # 1B IRT
                    },
                    "transaction_types": ["withdrawal", "deposit", "trade"],
                },
                scope={
                    "user_types": ["individual", "corporate"],
                }
            ),
            
            # Percentage increase rule
            RiskRule(
                id="rule-003",
                name="Unusual Volume Increase",
                description="Detects when transaction volume increases significantly from user's history",
                rule_type="percentage",
                enabled=True,
                risk_level="high",
                action="flag",
                parameters={
                    "increase_threshold": 10,  # 10x increase
                    "min_history_days": 7,
                    "min_transactions": 3,
                    "window_days": 30
                },
                scope={
                    "user_types": ["individual", "corporate"],
                    "transaction_types": ["withdrawal"],
                }
            ),
            
            # Velocity rule
            RiskRule(
                id="rule-004",
                name="High Transaction Velocity",
                description="Detects when a user makes too many transactions in a short time",
                rule_type="velocity",
                enabled=True,
                risk_level="medium",
                action="throttle",
                parameters={
                    "max_count": 10,
                    "window_minutes": 60,
                    "transaction_types": ["withdrawal", "deposit"]
                },
                scope={
                    "user_types": ["individual"],
                }
            ),
        ]
        
        # Cache rules for 5 minutes
        self._rules_cache = rules
        self._rules_cache_expiry = now + timedelta(minutes=5)
        
        logger.info(f"Loaded {len(rules)} risk rules")
        return rules
    
    def evaluate_transaction(
        self, 
        transaction_data: Dict[str, Any],
        user_data: Optional[Dict[str, Any]] = None
    ) -> Tuple[bool, List[RiskAlert]]:
        """
        Evaluate a transaction against all active rules
        
        Args:
            transaction_data: Transaction data to evaluate
            user_data: Optional user data for context (will be fetched if not provided)
            
        Returns:
            Tuple of (is_approved, alerts)
            - is_approved: True if transaction is approved, False if it should be blocked
            - alerts: List of risk alerts generated by rules
        """
        # Validate transaction data
        if not self._validate_transaction_data(transaction_data):
            logger.error(f"Invalid transaction data: {transaction_data}")
            return False, []
        
        # Get user data if not provided
        if user_data is None:
            user_data = self._get_user_data(transaction_data.get("user_id"))
        
        # Load active rules
        rules = self.load_rules()
        
        # Evaluate all rules
        alerts = []
        blocks = []
        
        for rule in rules:
            if not rule.enabled:
                continue
                
            # Skip rules that don't apply to this user type
            user_type = user_data.get("user_type", "individual")
            scope_user_types = rule.scope.get("user_types", [])
            if scope_user_types and user_type not in scope_user_types:
                continue
                
            # Skip rules that don't apply to this transaction type
            transaction_type = transaction_data.get("transaction_type")
            scope_transaction_types = rule.scope.get("transaction_types", [])
            if scope_transaction_types and transaction_type not in scope_transaction_types:
                continue
            
            # Get the appropriate evaluator for this rule
            evaluator = self._get_rule_evaluator(rule)
            if not evaluator:
                logger.warning(f"No evaluator found for rule {rule.id} ({rule.rule_type})")
                continue
            
            # Evaluate the rule
            alert = evaluator.evaluate(transaction_data, user_data, rule)
            
            # Process alerts
            if alert:
                # Save the alert
                self._save_alert(alert)
                alerts.append(alert)
                
                # Check if this rule should block the transaction
                if rule.action == "block":
                    blocks.append(alert)
            
        # Determine if transaction should be approved
        is_approved = len(blocks) == 0
        
        if not is_approved:
            logger.warning(f"Transaction {transaction_data.get('id')} blocked due to risk alerts")
            for block in blocks:
                logger.warning(f"  - {block.title}: {block.description}")
        
        return is_approved, alerts
    
    def _validate_transaction_data(self, transaction_data: Dict[str, Any]) -> bool:
        """Validate that transaction data has all required fields"""
        required_fields = ["id", "user_id", "transaction_type", "amount", "currency"]
        return all(field in transaction_data for field in required_fields)
    
    def _get_user_data(self, user_id: str) -> Dict[str, Any]:
        """Get user data and risk profile"""
        # In a real implementation, this would query the database
        # For this example, we'll return placeholder data
        
        # Mock user data
        return {
            "id": user_id,
            "user_type": "individual",
            "created_at": (datetime.utcnow() - timedelta(days=90)).isoformat(),
            "transactions": [],  # Would contain transaction history
        }
    
    def _get_rule_evaluator(self, rule: RiskRule):
        """Get the appropriate evaluator for a rule"""
        rule_type = rule.rule_type
        rule_subtype = rule.parameters.get("subtype", "")
        
        # Try to get the specific evaluator for this rule type+subtype
        evaluator = None
        
        if rule_type in self.rule_evaluators:
            if rule_subtype and rule_subtype in self.rule_evaluators[rule_type]:
                evaluator = self.rule_evaluators[rule_type][rule_subtype]
            elif "volume" in self.rule_evaluators[rule_type]:
                # Default to volume evaluator for threshold rules
                evaluator = self.rule_evaluators[rule_type]["volume"]
            elif "volume_increase" in self.rule_evaluators[rule_type]:
                # Default to volume increase evaluator for percentage rules
                evaluator = self.rule_evaluators[rule_type]["volume_increase"]
            elif "transaction_count" in self.rule_evaluators[rule_type]:
                # Default to transaction count evaluator for velocity rules
                evaluator = self.rule_evaluators[rule_type]["transaction_count"]
            
        return evaluator
    
    def _save_alert(self, alert: RiskAlert):
        """Save a risk alert to the database"""
        # In a real implementation, this would save to the database
        # For this example, we'll just log it
        logger.info(f"ALERT: {alert.risk_level.upper()} - {alert.title}")
        logger.info(f"  {alert.description}")
        
        # In a real implementation:
        # - Save to database
        # - Send notifications
        # - Update dashboards
    
    def get_user_risk_profile(self, user_id: str) -> UserRiskProfile:
        """Get a user's risk profile"""
        # In a real implementation, this would query the database
        # For this example, we'll return a new profile
        
        return UserRiskProfile(
            user_id=user_id,
            risk_score=0.0,
            average_daily_volume={},
            average_transaction_amount={},
            last_transaction_amounts={},
            daily_withdrawal_limit={},
            daily_withdrawal_used={},
            daily_deposit_limit={},
            daily_deposit_used={},
            is_flagged=False,
            flagged_reason=None,
            last_updated=datetime.utcnow()
        )
    
    def update_user_risk_profile(self, user_id: str, transaction_data: Dict[str, Any]):
        """Update a user's risk profile based on a new transaction"""
        # In a real implementation, this would update the database
        # For this example, we'll log it
        logger.info(f"Updating risk profile for user {user_id}")
        
        # In a real implementation:
        # - Get current profile
        # - Update metrics
        # - Save updated profile
    
    def get_alerts(
        self, 
        user_id: Optional[str] = None, 
        risk_level: Optional[str] = None,
        status: Optional[str] = None,
        limit: int = 100,
        offset: int = 0
    ) -> List[RiskAlert]:
        """Get risk alerts with optional filtering"""
        # In a real implementation, this would query the database
        # For this example, we'll return an empty list
        return []
    
    def update_alert_status(self, alert_id: str, status: str, notes: str, admin_id: str) -> bool:
        """Update the status of a risk alert"""
        # In a real implementation, this would update the database
        # For this example, we'll log it and return success
        logger.info(f"Updating alert {alert_id} to {status} by admin {admin_id}")
        logger.info(f"  Notes: {notes}")
        return True 