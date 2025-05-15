# MelliGold NextGen API Tests

This directory contains tests for the MelliGold NextGen API. The tests are organized into different categories to ensure comprehensive coverage of the application's functionality.

## Test Structure

```
app/tests/
├── conftest.py                # Test configuration and fixtures
├── test_wallet_atomicity.py   # Tests for wallet operations atomicity
├── test_security.py           # Tests for authentication and security features
├── test_rbac.py               # Tests for role-based access control
├── test_orders_api.py         # Tests for order creation and management
├── test_profile_api.py        # Tests for user profile management
├── test_partitioning.py       # Tests for database partitioning
├── test_deadlock_prevention.py # Tests for deadlock prevention mechanisms
├── test_two_factor.py         # Tests for two-factor authentication
├── integration/               # Integration tests
│   └── test_end_to_end_flow.py # End-to-end user flow tests
```

## Test Categories

### Unit Tests

Unit tests focus on testing individual components and functions in isolation. These tests verify that each unit of code works as expected.

Key unit test files:
- `test_wallet_atomicity.py`: Tests for atomic wallet operations
- `test_security.py`: Tests for security token validation
- `test_rbac.py`: Tests for role-based access control logic

### Integration Tests

Integration tests verify that different components of the system work correctly together. These tests cover end-to-end scenarios and the interaction between multiple systems.

Key integration test files:
- `integration/test_end_to_end_flow.py`: Tests the complete user flow from signup to KYC to deposit to buy to withdraw.

## Running the Tests

### Prerequisites

Make sure you have all the required dependencies installed:

```bash
pip install -r requirements-dev.txt
```

### Running All Tests

To run all tests with coverage reporting:

```bash
pytest --cov=app
```

### Running Specific Test Categories

To run only unit tests:

```bash
pytest app/tests/ --ignore=app/tests/integration/
```

To run only integration tests:

```bash
pytest app/tests/integration/
```

To run a specific test file:

```bash
pytest app/tests/test_wallet_atomicity.py
```

### Test Coverage

We aim for at least 80% test coverage, with critical components like wallet operations and security features having higher coverage.

To generate an HTML coverage report:

```bash
pytest --cov=app --cov-report=html
```

The report will be available in the `htmlcov` directory.

## Test Environment

The tests use an in-memory SQLite database for faster execution and isolation. Key environment variables are automatically overridden for the test environment in `conftest.py`.

## Best Practices

When writing new tests, please follow these guidelines:

1. Use appropriate fixtures from `conftest.py`
2. Isolate tests to avoid dependencies between test cases
3. Use meaningful assertions that verify specific behaviors
4. Add docstrings to test functions explaining what they test
5. For API tests, use the AsyncClient from `conftest.py`
6. Ensure all database modifications are isolated in transactions
7. Use appropriate test decorators like `@pytest.mark.asyncio` for async tests

## Continuous Integration

These tests are part of the CI pipeline and must pass before code can be merged. The pipeline enforces the minimum coverage threshold of 80%. 