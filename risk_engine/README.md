# MelliGold Risk Engine

A fraud detection and risk management engine for the MelliGold trading platform.

## Overview

The Risk Engine is a modular system that evaluates financial transactions against a set of configurable risk rules. It can detect unusual or potentially fraudulent activity, generate alerts, and flag transactions for manual review.

## Features

- **Configurable Rules:** Define rules based on transaction thresholds, percentage increases, velocity, and more
- **Flexible Integration:** Can be used as a library imported directly into API code or as a standalone microservice
- **Admin Alerts:** Generates alerts for admin review when suspicious activity is detected
- **Risk Flags:** Adds risk flags to transactions requiring review
- **Comprehensive Testing:** Includes unit tests for rule evaluation

## Risk Detection Capabilities

- **Threshold Rules:** Detect transactions exceeding fixed thresholds
- **Percentage Rules:** Detect unusual increases in transaction volume compared to user history
- **Velocity Rules:** Detect rapid transaction sequences (e.g., many transactions in a short time)
- **Pattern Rules:** Detect suspicious patterns (e.g., withdrawal immediately after deposit)

## Integration Options

### As a Library

```python
from risk_engine.api import evaluate_transaction

# Evaluate a transaction
transaction_data = {
    "id": "tx-123",
    "user_id": "user-456",
    "transaction_type": "withdrawal",
    "amount": 5000,
    "currency": "USD"
}

result = evaluate_transaction(transaction_data)

# Check results
if result["risk_flag"]:
    # Transaction is risky, handle accordingly
    print(f"Transaction flagged for review: {result['alerts']}")
```

### As a Middleware in FastAPI

```python
from fastapi import Depends, HTTPException
from risk_engine.integration import risk_check_middleware, withdrawal_risk_check

@app.post("/api/withdrawals")
async def create_withdrawal(
    withdrawal_data: WithdrawalCreate,
    risk_check = Depends(withdrawal_risk_check),
    db: Session = Depends(get_db),
    background_tasks: BackgroundTasks = None,
    current_user: User = Depends(get_current_user)
):
    # Process withdrawal...
    
    # Check for risk
    risk_result = await risk_check(
        withdrawal_data.dict(), 
        db, 
        background_tasks, 
        current_user.dict()
    )
    
    if not risk_result["approved"]:
        raise HTTPException(status_code=400, detail=risk_result["message"])
    
    # Continue processing...
```

### As a Microservice

The Risk Engine can also be deployed as a standalone microservice with a REST API.

## Rule Configuration

Rules are defined with parameters that control when they trigger:

```python
rule = {
    "id": "rule-001",
    "name": "Large Daily Withdrawal Volume",
    "description": "Flags users who withdraw unusually large amounts in a day",
    "rule_type": "threshold",
    "enabled": True,
    "risk_level": "high",
    "action": "flag",
    "parameters": {
        "threshold": 10000,  # 10,000 units per day
        "currencies": ["XAU", "USD", "EUR", "IRT"],
        "window_hours": 24,
    },
    "scope": {
        "user_types": ["individual", "corporate"],
        "transaction_types": ["withdrawal"],
    }
}
```

## Development

### Running Tests

```
python -m unittest discover risk_engine/tests
```

### Adding New Rules

To add a new rule type:

1. Create a new rule class in the appropriate module (e.g., `risk_engine/rules/custom_rules.py`)
2. Implement the `evaluate` method that takes transaction data, user data, and a rule configuration
3. Register the rule evaluator in `risk_engine/engine.py`

## License

Copyright (c) 2025 MelliGold 