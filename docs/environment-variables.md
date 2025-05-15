# Environment Variables & Secrets Management

This document outlines the environment variables used in the MelliGold NextGen application and provides recommended practices for secrets management across different environments.

## Environment Variables

The application uses environment variables for configuration. These variables should be stored securely and never committed to the repository. Below is a list of required environment variables for each component.

### Core Application Variables

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `NODE_ENV` | Node.js environment | `production`, `development`, `test` | Yes |
| `ENVIRONMENT` | Application environment | `production`, `staging`, `development` | Yes |
| `DEBUG` | Enable debug mode | `true`, `false` | No (defaults to `false`) |
| `LOG_LEVEL` | Logging verbosity | `error`, `warn`, `info`, `debug` | No (defaults to `info`) |
| `PORT` | Application port | `3000` | No (defaults to `3000`) |

### Database Configuration

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `POSTGRES_USER` | PostgreSQL username | `postgres` | Yes |
| `POSTGRES_PASSWORD` | PostgreSQL password | `secure_password` | Yes |
| `POSTGRES_DB` | PostgreSQL database name | `melligold` | Yes |
| `POSTGRES_HOST` | PostgreSQL host | `db`, `localhost` | No (defaults to `db`) |
| `POSTGRES_PORT` | PostgreSQL port | `5432` | No (defaults to `5432`) |
| `DATABASE_URL` | Database connection string | `postgresql://user:password@host:port/db` | Yes |

### Redis Configuration

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `REDIS_URL` | Redis connection URL | `redis://redis:6379/0` | Yes |
| `REDIS_PASSWORD` | Redis password | `secure_password` | No |

### Authentication & Security

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `NEXTAUTH_URL` | Next.js URL for authentication | `https://app.melligold.com` | Yes |
| `NEXTAUTH_SECRET` | Secret for NextAuth.js | `random_secure_string` | Yes |
| `SECURITY_KEY` | Application security key | `random_secure_string` | Yes |
| `API_SECRET_KEY` | API security key | `random_secure_string` | Yes |
| `JWT_SECRET` | JWT signing secret | `random_secure_string` | Yes |

### Auth0 Configuration

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `AUTH0_DOMAIN` | Auth0 domain | `melligold.eu.auth0.com` | Yes |
| `AUTH0_CLIENT_ID` | Auth0 client ID | `client_id` | Yes |
| `AUTH0_CLIENT_SECRET` | Auth0 client secret | `client_secret` | Yes |
| `AUTH0_AUDIENCE` | Auth0 API audience | `https://api.melligold.com` | Yes |
| `AUTH0_SCOPE` | Auth0 scopes | `openid profile email` | Yes |

### Payment Gateway (Zarinpal)

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `ZARINPAL_MERCHANT_ID` | Zarinpal merchant ID | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` | Yes |
| `ZARINPAL_CALLBACK_URL` | Zarinpal callback URL | `https://app.melligold.com/api/deposit/callback` | Yes |
| `ZARINPAL_SANDBOX` | Use Zarinpal sandbox | `true`, `false` | No (defaults to `false`) |

### KYC Provider (SumSub)

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `SUMSUB_APP_TOKEN` | SumSub application token | `app_token` | Yes |
| `SUMSUB_SECRET_KEY` | SumSub secret key | `secret_key` | Yes |
| `SUMSUB_CALLBACK_URL` | SumSub webhook URL | `https://api.melligold.com/api/kyc/webhook` | Yes |
| `SUMSUB_BASE_URL` | SumSub API base URL | `https://api.sumsub.com` | No |

### Monitoring & Logging

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `SENTRY_DSN` | Sentry DSN | `https://xxx@xxx.ingest.sentry.io/xxx` | No |
| `PROMETHEUS_AUTH_TOKEN` | Prometheus metrics auth token | `secure_token` | No |
| `ELASTIC_PASSWORD` | Elasticsearch password | `secure_password` | No |
| `SLACK_WEBHOOK_URL` | Slack alerts webhook URL | `https://hooks.slack.com/services/xxx/xxx/xxx` | No |

### Backup & Storage

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `AWS_ACCESS_KEY_ID` | AWS access key for S3 backups | `access_key` | No |
| `AWS_SECRET_ACCESS_KEY` | AWS secret key for S3 backups | `secret_key` | No |
| `AWS_REGION` | AWS region for S3 backups | `us-east-1` | No |
| `S3_BACKUP_BUCKET` | S3 bucket for backups | `melligold-backups` | No |
| `S3_BACKUP_PREFIX` | S3 prefix for backups | `backups/production` | No |

## Secrets Management

### Development Environment

For local development:

1. Create a `.env` file in the root directory (included in `.gitignore`)
2. Use the `.env.sample` file as a template
3. Never commit sensitive credentials to version control

Example local `.env` file:
```
NODE_ENV=development
ENVIRONMENT=development
DEBUG=true
LOG_LEVEL=debug
DATABASE_URL=postgresql://postgres:password@localhost:5432/melligold
REDIS_URL=redis://localhost:6379/0
```

### Staging & Production Environments

For staging and production environments, we use external secrets management systems:

1. **AWS Secrets Manager**:
   - All production secrets are stored in AWS Secrets Manager
   - Accessed via IAM roles assigned to the application
   - Rotated regularly according to security policy

2. **Environment-specific Configuration**:
   - Create separate secret entries per environment (`melligold/production/*`, `melligold/staging/*`)
   - Use IAM policies to restrict access to the appropriate environment

3. **CI/CD Integration**:
   - GitHub Actions secrets for CI/CD pipelines
   - Use OIDC federation for secure access without long-lived credentials
   - Separate secrets for build, test, and deployment stages

Example secret reference in Docker Compose:
```yaml
environment:
  DATABASE_URL: ${DATABASE_URL}
  REDIS_URL: ${REDIS_URL}
  # ... other variables
```

## Secret Rotation Policy

1. **Automatic Rotation**:
   - Database credentials: Every 30 days
   - API keys and tokens: Every 90 days
   - JWT signing keys: Every 180 days

2. **Manual Rotation**:
   - After personnel changes
   - Upon suspected compromise
   - During major version upgrades

## Best Practices

1. **Principle of Least Privilege**:
   - Services should only have access to secrets they need
   - Use separate database users with appropriate permissions

2. **Secure Storage**:
   - Never store secrets in code or configuration files
   - Use environment variables or secure vaults only

3. **Monitoring**:
   - Log access to secrets (but not the secrets themselves)
   - Alert on unusual access patterns

4. **Documentation**:
   - Maintain this document with all required environment variables
   - Document the purpose and constraints of each variable

## Setup Instructions

1. Copy `.env.sample` to `.env` for local development
2. Fill in all required variables according to this document
3. For production deployment, ensure all variables are set in the appropriate secrets manager
4. Verify access using the health check endpoint

## Troubleshooting

If the application fails to start or behaves unexpectedly, check the following:

1. All required environment variables are set
2. Database and Redis connection strings are correct
3. Authentication provider credentials are valid
4. Permissions are properly configured

For environment-specific issues, check the corresponding logs. 