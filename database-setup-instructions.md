# Database Setup and Configuration Instructions

## Environment Configuration

Create a `.env` file in the project root and the `apps/api` directory with the following content:

```dotenv
# MelliGold NextGen API - Environment Configuration

# Environment
ENVIRONMENT=dev

# API Settings
DEBUG=true
VERSION=0.1.0
API_V1_STR=/api/v1
SECRET_KEY=qwtqwubYA0pN1GMmKsFKHMw_WCbboJvdTAgM9Fq-UyM

# Server Settings
SERVER_HOST=http://localhost:8000

# Database Settings - PostgreSQL
DATABASE_URI=postgresql+psycopg://postgres:102030@localhost:5432/gold-nextgen
DATABASE_URL=postgresql://postgres:102030@localhost:5432/gold-nextgen?schema=public
DB_POOL_SIZE=5
DB_MAX_OVERFLOW=10
DB_ECHO=false
# DB_SSL_MODE=  # Uncomment and set if needed

# Redis Settings
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_DB=0
REDIS_PASSWORD=
REDIS_URL=redis://localhost
REDIS_MAX_CONNECTIONS=10

# JWT Configuration
JWT_SECRET_KEY=09d25e094faa6ca2556c818166b7a9563b93f7099f6f0f4caa6cf63b88e8d3e7
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=30
JWT_REFRESH_TOKEN_EXPIRE_DAYS=7

# CORS Settings
BACKEND_CORS_ORIGINS=["http://localhost:3000"]
ALLOW_CREDENTIALS=true
ALLOW_METHODS=["*"]
ALLOW_HEADERS=["*"]

# Rate Limiting Settings
RATE_LIMIT_PER_MINUTE=60
RATE_LIMIT_PER_HOUR=1000
RATE_LIMIT_PER_DAY=10000
RATE_LIMIT_BURST=10
RATE_LIMIT_TRUSTED_IPS=

# Documentation
DOCS_URL=/docs
OPENAPI_URL=/openapi.json
ENABLE_SWAGGER=true
ENABLE_METRICS=true

# Auth Settings
FIRST_SUPERUSER_EMAIL=admin@example.com
FIRST_SUPERUSER_PASSWORD=password  # Change in production

# Auth0 Configuration
AUTH0_DOMAIN=melligold-dev.auth0.com
AUTH0_API_AUDIENCE=https://api.melligold.com
AUTH0_CLIENT_ID=YOUR_CLIENT_ID  # Replace with actual value
AUTH0_CLIENT_SECRET=YOUR_CLIENT_SECRET  # Replace with actual value
FRONTEND_URL=http://localhost:3000

# Email Settings
SES_ACCESS_KEY=
SES_SECRET_KEY=
SES_REGION=
DEFAULT_FROM_EMAIL=api@example.com
DEFAULT_FROM_NAME=MelliGold API
EMAILS_ENABLED=false

# Price Feed APIs
PRIMARY_PRICE_API_URL=https://api.metals.dev/v1/spot
PRIMARY_PRICE_API_KEY=
SECONDARY_PRICE_API_URL=https://api.goldapi.io/api/XAU/USD
SECONDARY_PRICE_API_KEY=
TERTIARY_PRICE_API_URL=https://api.metalpriceapi.com/v1/latest
TERTIARY_PRICE_API_KEY=

# SumSub KYC Integration
SUMSUB_API_URL=https://api.sumsub.com
SUMSUB_APP_TOKEN=
SUMSUB_SECRET_KEY=
SUMSUB_WEBHOOK_SECRET=

# Security Settings
ENCRYPTION_KEY=default-dev-key-please-change-in-production
ENCRYPTION_KEY_ROTATION_DAYS=90

# Feature Flags
FEATURE_FLAG_API_V2=true
FEATURE_FLAG_ENHANCED_KYC=false
FEATURE_FLAG_NEW_TRADING_ENGINE=false
FEATURE_FLAG_WEBSOCKET_OPTIMIZATION=false
FEATURE_FLAG_ADVANCED_RISK_RULES=false

# Pagination
PAGINATION_PER_PAGE=20
```

## Installing Dependencies

1. Create a virtual environment:

```bash
# Windows
python -m venv .venv

# Linux/macOS
python3 -m venv .venv
```

2. Activate the virtual environment:

```bash
# Windows
.venv\Scripts\activate

# Linux/macOS
source .venv/bin/activate
```

3. Install dependencies:

```bash
# Using pip
pip install psycopg2-binary fastapi uvicorn sqlmodel alembic sentry-sdk pydantic-settings

# Using Poetry (if available)
poetry install
```

## Database Setup

### Using setup_db.py

We've created a direct database setup script that creates the necessary tables:

```bash
# Run from the project root
python setup_db.py
```

This script:
1. Creates the UUID extension
2. Sets up the users table with UUID primary keys
3. Creates products, orders, and order_items tables
4. Establishes proper foreign key relationships

### Issues Encountered

In our testing, we identified several issues:

1. **Environment Configuration Issues**: The original applications have strict validation for environment variables that can cause startup failures.

2. **Python Environment Issues**: Problems with `encodings` module suggests potential issues with Python executable paths or virtual environment setup.

3. **Database Schema Differences**: The existing models use UUID keys while the original script was using integers, causing foreign key conflicts.

4. **Server Stability**: The API server starts but then immediately shuts down after receiving a request, suggesting potential issues with:
   - How the process is managed by the shell
   - Middleware configuration
   - Event handlers
   - Signal handling

## Recommended Approach

For a stable development environment:

1. Use our simplified scripts:
   - `setup_db.py` for database initialization
   - `simple_app.py` for a working API with basic functionality
   - `minimal_app.py` for testing the server configuration

2. After confirming the basic functionality works, gradually integrate more complex features from the original codebase.

3. Run servers with explicit command invocation rather than using auto-reload features:
   ```bash
   python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
   ```

4. For debugging application issues, check the specific error messages in the logs and address them incrementally.

## PostgreSQL Setup

1. Ensure PostgreSQL is installed and running on your system
2. Make sure TimescaleDB extension is installed (for time-series data functionality)
3. Create a database:
   ```bash
   createdb gold-nextgen
   ```
   or use a PostgreSQL client to run:
   ```sql
   CREATE DATABASE "gold-nextgen";
   ```

## Python Dependencies Setup

The project uses Poetry for dependency management. Follow these steps to set up the Python environment:

1. Ensure you have Poetry installed. If not, install it by following instructions at [https://python-poetry.org/docs/#installation](https://python-poetry.org/docs/#installation)

2. Navigate to the API directory and install dependencies:
   ```bash
   cd apps/api
   poetry install
   ```

3. Activate the Poetry virtual environment:
   ```bash
   poetry shell
   ```

## Python Files to Run for Database Setup

Based on the codebase analysis, here are the Python files you need to run to set up the database:

### 1. Create Database Tables

Run the following command from the api directory:

```bash
cd apps/api
poetry run python app/scripts/setup_db.py
```

This script will:
- Enable PostgreSQL extensions
- Create all tables defined in the SQLModel models
- Create necessary indexes

### 2. Run Database Migrations

Run the Alembic migrations to ensure the database schema is up to date:

```bash
cd apps/api
poetry run alembic upgrade head
```

This will apply all pending migrations to the database.

### 3. Alternative Migration Method

The project also uses Aerich for migrations (configured in pyproject.toml):

```bash
cd apps/api
poetry run python manage.py migrate-db
```

This runs `aerich upgrade` to apply migrations.

## Database Models

The database schema includes the following main models:

1. **Users Model (`app/models/user.py`)**
   - User authentication and profile information

2. **Sensitive Data Model (`app/models/sensitive_data.py`)**
   - Encrypted user data like addresses, phone numbers, etc.

3. **Audit Log Model (`app/models/audit.py`)**
   - Tracks user actions and system events

4. **Orders Model (`app/models/orders.py`)**
   - Handles user orders and auto-orders

5. **Page Model (`app/models/page.py`)**
   - Stores page content

6. **Data Retention Policy Model (`app/models/data_retention.py`)**
   - Defines how long to keep various types of data

## Running the API Service

Once the database is set up, you can run the API service:

```bash
cd apps/api
poetry run uvicorn app.main:app --reload
```

## Troubleshooting

If you encounter database issues:

1. **Connection Issues**
   - Check that PostgreSQL is running
   - Verify your database credentials in the `.env` file
   - Make sure the database exists

2. **Migration Errors**
   - Try running `poetry run alembic history` to see the migration history
   - If migrations are out of sync, you may need to reset: `poetry run alembic downgrade base` then `poetry run alembic upgrade head`

3. **Schema Issues**
   - If there are conflicts between SQLModel models and the database schema, you might need to:
     - Drop and recreate affected tables
     - Create a new migration: `poetry run alembic revision --autogenerate -m "fix schema issues"`

4. **Python Dependencies**
   - If you encounter import errors, make sure all dependencies are installed: `poetry install`
   - Some packages might require system dependencies (e.g., psycopg might need PostgreSQL client libraries)

## TimescaleDB Extension

The project uses TimescaleDB for time-series data. Ensure this extension is installed in PostgreSQL:

```sql
CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;
```

This is handled in the `01_create_balance_snapshots_hypertable.py` migration but might need manual installation in PostgreSQL first. 