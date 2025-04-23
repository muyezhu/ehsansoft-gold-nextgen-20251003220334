# Gold NextGen API

## Features

- **Pages API**: List, search, and retrieve content pages
- **WebSockets**: Real-time gold price streaming
- **FastAPI**: Modern, high-performance API framework
- **PostgreSQL**: Robust database with fuzzy text search via pg_trgm
- **SQLModel**: Type-safe ORM with SQLAlchemy core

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
