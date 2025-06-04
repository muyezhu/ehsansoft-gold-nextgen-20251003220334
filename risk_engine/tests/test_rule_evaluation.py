"""
Risk Engine Rule Evaluation Tests

This module tests the risk rule evaluation functionality by simulating various
transaction scenarios that should trigger different rules.
"""

import unittest
import uuid
from decimal import Decimal
from datetime import datetime, timedelta

from risk_engine.models import RiskRule, RiskLevel, ActionType, RuleType
from risk_engine.rules.threshold_rules import VolumeThresholdRule, AbsoluteThresholdRule
from risk_engine.rules.percentage_rules import VolumeIncreaseRule
from risk_engine.rules.velocity_rules import TransactionVelocityRule, WithdrawalAfterDepositRule

class TestVolumeThresholdRule(unittest.TestCase):
    """Test volume threshold rule evaluation"""
    
    def setUp(self):
        """Set up test data"""
        self.rule = RiskRule(
            id=str(uuid.uuid4()),
            name="Test Volume Threshold Rule",
            description="Test rule",
            rule_type=RuleType.THRESHOLD,
            enabled=True,
            risk_level=RiskLevel.HIGH,
            action=ActionType.FLAG,
            parameters={
                "threshold": 10000,
                "currencies": ["USD", "XAU"],
                "window_hours": 24
            },
            scope={
                "user_types": ["individual"],
                "transaction_types": ["withdrawal"]
            }
        )
        
        self.evaluator = VolumeThresholdRule()
        
        # Create some test user data
        self.now = datetime.utcnow()
        self.user_data = {
            "id": "user123",
            "user_type": "individual",
            "created_at": (self.now - timedelta(days=90)).isoformat(),
            "transactions": [
                {
                    "id": f"tx-{i}",
                    "user_id": "user123",
                    "transaction_type": "withdrawal",
                    "amount": 1000,
                    "currency": "USD",
                    "created_at": (self.now - timedelta(hours=i)).isoformat()
                }
                for i in range(1, 5)  # 4 previous withdrawals of 1000 USD each
            ]
        }
    
    def test_below_threshold(self):
        """Test a transaction below the threshold"""
        # This transaction will bring the total to 9000 USD, below the 10000 threshold
        transaction_data = {
            "id": "tx-new",
            "user_id": "user123",
            "transaction_type": "withdrawal",
            "amount": 5000,
            "currency": "USD",
            "created_at": self.now.isoformat()
        }
        
        # Evaluate the rule
        alert = self.evaluator.evaluate(transaction_data, self.user_data, self.rule)
        
        # No alert should be generated
        self.assertIsNone(alert)
    
    def test_above_threshold(self):
        """Test a transaction that exceeds the threshold"""
        # This transaction will bring the total to 11000 USD, above the 10000 threshold
        transaction_data = {
            "id": "tx-new",
            "user_id": "user123",
            "transaction_type": "withdrawal",
            "amount": 7000,
            "currency": "USD",
            "created_at": self.now.isoformat()
        }
        
        # Evaluate the rule
        alert = self.evaluator.evaluate(transaction_data, self.user_data, self.rule)
        
        # An alert should be generated
        self.assertIsNotNone(alert)
        self.assertEqual(alert.risk_level, RiskLevel.HIGH)
        self.assertEqual(alert.user_id, "user123")
        self.assertEqual(alert.amount, Decimal("7000"))
        self.assertEqual(alert.currency, "USD")
        
        # Check the threshold values
        self.assertEqual(alert.threshold_value, Decimal("10000"))
        self.assertEqual(alert.actual_value, Decimal("11000"))  # 4000 (previous) + 7000 (current)
    
    def test_different_currency(self):
        """Test a transaction in a currency not being monitored"""
        # This transaction is in EUR, which is not in the monitored currencies list
        transaction_data = {
            "id": "tx-new",
            "user_id": "user123",
            "transaction_type": "withdrawal",
            "amount": 20000,
            "currency": "EUR",
            "created_at": self.now.isoformat()
        }
        
        # Evaluate the rule
        alert = self.evaluator.evaluate(transaction_data, self.user_data, self.rule)
        
        # No alert should be generated because EUR is not being monitored
        self.assertIsNone(alert)
    
    def test_different_transaction_type(self):
        """Test a transaction of a different type"""
        # This is a deposit, not a withdrawal
        transaction_data = {
            "id": "tx-new",
            "user_id": "user123",
            "transaction_type": "deposit",
            "amount": 20000,
            "currency": "USD",
            "created_at": self.now.isoformat()
        }
        
        # Evaluate the rule
        alert = self.evaluator.evaluate(transaction_data, self.user_data, self.rule)
        
        # No alert should be generated because it's not a withdrawal
        self.assertIsNone(alert)


class TestVolumeIncreaseRule(unittest.TestCase):
    """Test volume increase rule evaluation"""
    
    def setUp(self):
        """Set up test data"""
        self.rule = RiskRule(
            id=str(uuid.uuid4()),
            name="Test Volume Increase Rule",
            description="Test rule",
            rule_type=RuleType.PERCENTAGE,
            enabled=True,
            risk_level=RiskLevel.MEDIUM,
            action=ActionType.FLAG,
            parameters={
                "increase_threshold": 5,  # 5x increase
                "min_history_days": 7,
                "min_transactions": 3,
                "window_days": 30
            },
            scope={
                "user_types": ["individual"],
                "transaction_types": ["withdrawal"]
            }
        )
        
        self.evaluator = VolumeIncreaseRule()
        
        # Create some test user data with transaction history
        self.now = datetime.utcnow()
        self.user_data = {
            "id": "user123",
            "user_type": "individual",
            "created_at": (self.now - timedelta(days=90)).isoformat(),
            "transactions": [
                {
                    "id": f"tx-{i}",
                    "user_id": "user123",
                    "transaction_type": "withdrawal",
                    "amount": 100,
                    "currency": "USD",
                    "created_at": (self.now - timedelta(days=i)).isoformat()
                }
                for i in range(1, 10)  # 9 previous withdrawals of 100 USD each
            ]
        }
    
    def test_normal_increase(self):
        """Test a transaction with a normal increase"""
        # This transaction is 2x the average (100 USD)
        transaction_data = {
            "id": "tx-new",
            "user_id": "user123",
            "transaction_type": "withdrawal",
            "amount": 200,
            "currency": "USD",
            "created_at": self.now.isoformat()
        }
        
        # Evaluate the rule
        alert = self.evaluator.evaluate(transaction_data, self.user_data, self.rule)
        
        # No alert should be generated for a 2x increase
        self.assertIsNone(alert)
    
    def test_large_increase(self):
        """Test a transaction with a large increase"""
        # This transaction is 10x the average (100 USD)
        transaction_data = {
            "id": "tx-new",
            "user_id": "user123",
            "transaction_type": "withdrawal",
            "amount": 1000,
            "currency": "USD",
            "created_at": self.now.isoformat()
        }
        
        # Evaluate the rule
        alert = self.evaluator.evaluate(transaction_data, self.user_data, self.rule)
        
        # An alert should be generated for a 10x increase
        self.assertIsNotNone(alert)
        self.assertEqual(alert.risk_level, RiskLevel.MEDIUM)
        self.assertEqual(alert.amount, Decimal("1000"))
        
        # Check metadata
        self.assertIn("increase_ratio", alert.metadata)
        self.assertEqual(Decimal(alert.metadata["increase_ratio"]), Decimal("10"))


class TestWithdrawalAfterDepositRule(unittest.TestCase):
    """Test withdrawal after deposit rule evaluation"""
    
    def setUp(self):
        """Set up test data"""
        self.rule = RiskRule(
            id=str(uuid.uuid4()),
            name="Test Withdrawal After Deposit Rule",
            description="Test rule",
            rule_type=RuleType.VELOCITY,
            enabled=True,
            risk_level=RiskLevel.HIGH,
            action=ActionType.FLAG,
            parameters={
                "min_deposit_amount": 1000,
                "window_hours": 24,
                "min_withdrawal_percentage": 70  # 70%
            },
            scope={
                "user_types": ["individual"],
                "transaction_types": ["withdrawal"]
            }
        )
        
        self.evaluator = WithdrawalAfterDepositRule()
        
        # Create some test user data with a recent large deposit
        self.now = datetime.utcnow()
        self.user_data = {
            "id": "user123",
            "user_type": "individual",
            "created_at": (self.now - timedelta(days=90)).isoformat(),
            "transactions": [
                {
                    "id": "dep-1",
                    "user_id": "user123",
                    "transaction_type": "deposit",
                    "amount": 5000,
                    "currency": "USD",
                    "created_at": (self.now - timedelta(hours=2)).isoformat()
                }
            ]
        }
    
    def test_small_withdrawal(self):
        """Test a small withdrawal after a large deposit"""
        # This withdrawal is only 20% of the deposit
        transaction_data = {
            "id": "tx-new",
            "user_id": "user123",
            "transaction_type": "withdrawal",
            "amount": 1000,
            "currency": "USD",
            "created_at": self.now.isoformat()
        }
        
        # Evaluate the rule
        alert = self.evaluator.evaluate(transaction_data, self.user_data, self.rule)
        
        # No alert should be generated for a small withdrawal
        self.assertIsNone(alert)
    
    def test_large_withdrawal(self):
        """Test a large withdrawal after a deposit"""
        # This withdrawal is 80% of the deposit
        transaction_data = {
            "id": "tx-new",
            "user_id": "user123",
            "transaction_type": "withdrawal",
            "amount": 4000,
            "currency": "USD",
            "created_at": self.now.isoformat()
        }
        
        # Evaluate the rule
        alert = self.evaluator.evaluate(transaction_data, self.user_data, self.rule)
        
        # An alert should be generated
        self.assertIsNotNone(alert)
        self.assertEqual(alert.risk_level, RiskLevel.HIGH)
        self.assertEqual(alert.amount, Decimal("4000"))
        
        # Check metadata
        self.assertIn("withdrawal_percentage", alert.metadata)
        self.assertEqual(Decimal(alert.metadata["withdrawal_percentage"]), Decimal("0.8"))
    
    def test_different_currency(self):
        """Test a withdrawal in a different currency"""
        # This withdrawal is in EUR but the deposit was in USD
        transaction_data = {
            "id": "tx-new",
            "user_id": "user123",
            "transaction_type": "withdrawal",
            "amount": 4000,
            "currency": "EUR",
            "created_at": self.now.isoformat()
        }
        
        # Evaluate the rule
        alert = self.evaluator.evaluate(transaction_data, self.user_data, self.rule)
        
        # No alert should be generated for a different currency
        self.assertIsNone(alert)


class TestTransactionVelocityRule(unittest.TestCase):
    """Test transaction velocity rule evaluation"""

    def setUp(self):
        """Set up test data"""
        self.rule = RiskRule(
            id=str(uuid.uuid4()),
            name="Test Transaction Velocity Rule",
            description="Test rule",
            rule_type=RuleType.VELOCITY,
            enabled=True,
            risk_level=RiskLevel.MEDIUM,
            action=ActionType.FLAG,
            parameters={
                "max_count": 3,
                "window_minutes": 60,
                "transaction_types": ["withdrawal"]
            },
            scope={
                "user_types": ["individual"],
                "transaction_types": ["withdrawal"]
            }
        )

        self.evaluator = TransactionVelocityRule()

        self.now = datetime.utcnow()
        self.user_data = {
            "id": "user123",
            "user_type": "individual",
            "created_at": (self.now - timedelta(days=30)).isoformat(),
            "transactions": [
                {
                    "id": "tx-1",
                    "user_id": "user123",
                    "transaction_type": "withdrawal",
                    "amount": 100,
                    "currency": "USD",
                    "created_at": (self.now - timedelta(minutes=50)).isoformat(),
                },
                {
                    "id": "tx-2",
                    "user_id": "user123",
                    "transaction_type": "withdrawal",
                    "amount": 200,
                    "currency": "USD",
                    "created_at": (self.now - timedelta(minutes=30)).isoformat(),
                },
            ],
        }

    def test_below_threshold(self):
        """No alert when transaction count stays within limit"""
        transaction_data = {
            "id": "tx-new",
            "user_id": "user123",
            "transaction_type": "withdrawal",
            "amount": 50,
            "currency": "USD",
            "created_at": self.now.isoformat(),
        }

        alert = self.evaluator.evaluate(transaction_data, self.user_data, self.rule)

        self.assertIsNone(alert)

    def test_exceeds_threshold(self):
        """Alert generated when transaction count exceeds limit"""
        self.user_data["transactions"].append(
            {
                "id": "tx-3",
                "user_id": "user123",
                "transaction_type": "withdrawal",
                "amount": 75,
                "currency": "USD",
                "created_at": (self.now - timedelta(minutes=10)).isoformat(),
            }
        )

        transaction_data = {
            "id": "tx-new",
            "user_id": "user123",
            "transaction_type": "withdrawal",
            "amount": 50,
            "currency": "USD",
            "created_at": self.now.isoformat(),
        }

        alert = self.evaluator.evaluate(transaction_data, self.user_data, self.rule)

        self.assertIsNotNone(alert)
        self.assertEqual(alert.risk_level, RiskLevel.MEDIUM)
        self.assertEqual(alert.threshold_value, Decimal("3"))
        self.assertEqual(alert.actual_value, Decimal("4"))

if __name__ == "__main__":
    unittest.main() 