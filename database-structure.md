# MelliGold NextGen Database Structure

This document provides an overview of the database structure for the MelliGold NextGen application.

## Core Database Models

### User Model

The User model (`app/models/user.py`) stores user account information:

- **Primary fields**: `id`, `email`, `auth0_id`, `full_name`, `short_name`, `phone_number`
- **Profile information**: `profile_image`, `bio`
- **Security fields**: `is_active`, `is_verified`, `is_staff`, `is_superuser`
- **Timestamp fields**: `created_at`, `updated_at`, `last_login`
- **Relationships**: 
  - `payment_methods`
  - `orders` 
  - `auto_orders`
  - `transactions`
  - `user_roles`
  - `two_factor_auth`

### Sensitive Data Model

The UserSensitiveData model (`app/models/sensitive_data.py`) stores encrypted sensitive user information:

- **Primary fields**: `id`, `user_id`
- **Encrypted fields**: 
  - `encrypted_full_address`
  - `encrypted_phone_number`
  - `encrypted_card_number`
  - `encrypted_bank_account`
  - `encrypted_national_id`
  - `encrypted_tax_id`
- **Timestamp fields**: `created_at`, `updated_at`

### Audit Log Model

The AuditLog model (`app/models/audit.py`) tracks user actions and system events:

- **Primary fields**: `id`, `user_id`, `action`, `resource_type`, `resource_id`, `description`
- **Metadata fields**: `ip_address`, `user_agent`, `metadata`
- **Timestamp fields**: `created_at`

### Orders Model

The Orders model (`app/models/orders.py`) handles user orders:

- **Primary fields**: `id`, `user_id`, `asset`, `quantity`, `price`, `status`
- **Transaction fields**: `transaction_id`, `payment_method_id`
- **Metadata fields**: `metadata`
- **Timestamp fields**: `created_at`, `updated_at`, `completed_at`

### Auto Order Model

The AutoOrder model (`app/models/orders.py`) handles automated recurring orders:

- **Primary fields**: `id`, `user_id`, `asset`, `frequency`, `amount`
- **Schedule fields**: `start_date`, `end_date`, `next_execution`, `active`
- **Timestamp fields**: `created_at`, `updated_at`

### Page Model

The OriginalPage model (`app/models/page.py`) stores original HTML content:

- **Primary fields**: `id`, `slug`, `title`, `raw_html`
- **Timestamp fields**: `created_at`, `updated_at`

### Data Retention Policy Model

The DataRetentionPolicy model (`app/models/data_retention.py`) defines how long to keep data:

- **Primary fields**: `id`, `name`, `description`, `entity_type`, `retention_period`, `keep_days`
- **Configuration fields**: `retention_type`, `is_active`, `requires_approval`, `legal_basis`
- **Scope fields**: `applies_to_tables`, `applies_to_columns`, `metadata`
- **Timestamp fields**: `created_at`, `updated_at`, `created_by`

## TimescaleDB Hypertables

The application uses TimescaleDB to efficiently store time-series data:

### Balance Snapshots

The `balance_snapshots` hypertable (created in migration `01_create_balance_snapshots_hypertable.py`):

- **Primary fields**: `id`, `user_id`, `wallet_id`, `balance`, `balance_usd`
- **Timestamp field**: `timestamp` - This is the time dimension for the hypertable
- **Metadata field**: `metadata`
- **Foreign keys**:
  - `user_id` references `users.id`
  - `wallet_id` references `wallets.id`

## Database Connection Details

The database connection is configured with the following parameters:

- **Host**: localhost
- **Port**: 5432
- **Username**: postgres
- **Password**: 102030 (as specified in your connection string)
- **Database Name**: gold-nextgen
- **Schema**: public

These details are stored in the environment variables:
- `DATABASE_URI`: Used by SQLAlchemy/SQLModel (format: `postgresql+psycopg://postgres:102030@localhost:5432/gold-nextgen`)
- `DATABASE_URL`: Used by Prisma/other tools (format: `postgresql://postgres:102030@localhost:5432/gold-nextgen?schema=public`)

## Migration Systems

The application uses two migration systems:

1. **Alembic**: For SQLModel/SQLAlchemy migrations
   - Configuration in `alembic.ini` and `migrations/env.py`
   - Migration scripts in `migrations/versions/`

2. **Aerich**: For Tortoise ORM migrations
   - Configuration in `pyproject.toml` under `[tool.aerich]`
   - Managed through commands like `python manage.py migrate-db`

## Database Setup Scripts

For setting up the database, use one of the following scripts:

- **Windows**: `setup-database.ps1` (PowerShell)
- **Linux/macOS**: `setup-database.sh` (Bash)

These scripts handle:
1. Creating the `.env` file with appropriate configuration
2. Checking/installing Python dependencies via Poetry
3. Creating the database if it doesn't exist
4. Enabling the TimescaleDB extension
5. Creating tables using SQLModel
6. Running database migrations with Alembic

## Database Pool Configuration

The database connection pool is configured with:

- **Pool Size**: 5 (controlled by `DB_POOL_SIZE`)
- **Max Overflow**: 10 (controlled by `DB_MAX_OVERFLOW`)
- **Echo**: false (controlled by `DB_ECHO`) - This controls SQLAlchemy logging 