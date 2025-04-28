# Gold NextGen API

## Features

- **Pages API**: List, search, and retrieve content pages
- **WebSockets**: Real-time gold price streaming
- **FastAPI**: Modern, high-performance API framework
- **PostgreSQL**: Robust database with fuzzy text search via pg_trgm
- **SQLModel**: Type-safe ORM with SQLAlchemy core
- **Field-Level Encryption**: AES-256-GCM encryption for sensitive PII data

## Setup & Development

1. **Start the database**:
   ```bash
   cd ../../ # Go to monorepo root
   docker-compose up -d db pgadmin
   ```

2. **Install dependencies**:
   ```bash
   cd apps/api
   poetry install
   ```

3. **Initialize the database**:
   ```bash
   poetry run python app/scripts/setup_db.py
   ```

4. **Load scraped pages data**:
   ```bash
   poetry run python app/scripts/ingest_pages.py
   ```

5. **Run the API server**:
   ```bash
   poetry run python manage.py run-server
   ```

## API Endpoints

- **GET /api/v1/pages/** - List all pages (paginated)
- **GET /api/v1/pages/{slug}** - Get page by slug
- **GET /api/v1/pages/search/?q={query}** - Search pages
- **WebSocket /api/v1/ws/prices** - Streaming gold prices

## WebSocket Example

```javascript
// Client-side code to connect to the WebSocket price feed
const ws = new WebSocket('ws://localhost:8000/api/v1/ws/prices');

ws.onmessage = (event) => {
  const priceData = JSON.parse(event.data);
  console.log(`Current Gold Price: $${priceData.xau_usd}`);
};
```

# api




## Prerequisites

- `Python 3.9+`
- `Poetry 1.2+`
- `Postgresql 10+`


## Development

### `.env` example

```shell
DEBUG=True
SERVER_HOST=http://localhost:8000
SECRET_KEY=qwtqwubYA0pN1GMmKsFKHMw_WCbboJvdTAgM9Fq-UyM
SMTP_PORT=1025
SMTP_HOST=localhost
SMTP_TLS=False
BACKEND_CORS_ORIGINS=["http://localhost"]
DATABASE_URI=postgres://postgres:password@localhost/api
DEFAULT_FROM_EMAIL=api@gmail.com
REDIS_URL=redis://localhost
FIRST_SUPERUSER_EMAIL=admin@mail.com
FIRST_SUPERUSER_PASSWORD=admin
```

### Environment Variables

In addition to the variables shown in the `.env` example above, the following variables are required for the encryption system:

```shell
# Required for field-level encryption of sensitive data
ENCRYPTION_KEY=your-long-and-secure-encryption-key
ENCRYPTION_SALT=your-encryption-salt
```

The `ENCRYPTION_KEY` should be a long, random string used as the encryption key. It's recommended to generate a secure random key for production.

### Field-Level Encryption

Sensitive data (such as card numbers, national IDs, etc.) is encrypted using AES-256-GCM encryption. The encryption is handled automatically by the `EncryptedField` descriptor in `app/utils/encryption.py`.

Fields that are currently encrypted:
- BankCard: card_number, sheba, expiry_date
- KYCVerification: national_id, address, phone

To use the encrypted fields in your models:

```python
from app.utils.encryption import EncryptedField

class MyModel(TimeStampedModel):
    id = fields.UUIDField(pk=True)
    some_sensitive_field = fields.CharField(max_length=255)
    _some_sensitive_field = EncryptedField('some_sensitive_field')
```

Then in your code, use `model._some_sensitive_field` to get the decrypted value.

### Database setup

Create your first migration

```shell
aerich init-db
```

Adding new migrations.

```shell
aerich migrate --name <migration_name>
```

Upgrading the database when new migrations are created.

```shell
aerich upgrade
```

### Run the fastapi app

```shell
python manage.py work
```

### Cli

There is a manage.py file at the root of the project, it contains a basic cli to hopefully
help you manage your project more easily. To get all available commands type this:

```shell
python manage.py --help
```

## Credits

This package was created with [Cookiecutter](https://github.com/cookiecutter/cookiecutter) and the [cookiecutter-fastapi](https://github.com/tobi-de/cookiecutter-fastapi) project template.
