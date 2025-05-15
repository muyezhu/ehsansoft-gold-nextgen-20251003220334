# Environment Configuration Guidelines

This document provides guidelines for configuring environment-specific settings in the MelliGold NextGen application, with a focus on security and proper environment separation.

## Overview

MelliGold NextGen requires different configurations for development, staging, and production environments. Proper configuration is critical for security, especially in production.

## Environment Variables

### Required Variables

| Variable | Development | Staging | Production | Description |
| --- | --- | --- | --- | --- |
| `ENVIRONMENT` | `development` | `staging` | `production` | Environment name |
| `DEBUG` | `true` | `false` | `false` | Debug mode |
| `NODE_ENV` | `development` | `production` | `production` | Node.js environment |
| `SECRET_KEY` | Secure random (32+ chars) | Secure random (32+ chars) | Secure random (32+ chars) | App secret key |
| `NEXTAUTH_SECRET` | Secure random (32+ chars) | Secure random (32+ chars) | Secure random (32+ chars) | NextAuth secret key |
| `NEXTAUTH_URL` | `http://localhost:3000` | `https://staging.melligold.com` | `https://melligold.com` | NextAuth URL |
| `CORS_ORIGINS` | `http://localhost:3000,http://localhost:8000` | Specific domains only | Specific domains only, no wildcards | CORS allowed origins |
| `TRUSTED_HOSTS` | `localhost,127.0.0.1` | Specific hosts only | Specific hosts only | Trusted hosts |

### Database Configuration

| Variable | Development | Staging | Production | Description |
| --- | --- | --- | --- | --- |
| `DATABASE_TYPE` | `postgresql` | `postgresql` | `postgresql` | Database type |
| `DATABASE_HOST` | `localhost` | Staging DB host | Production DB host | Database host |
| `DATABASE_PORT` | `5432` | `5432` | `5432` | Database port |
| `DATABASE_NAME` | `melligold` | `melligold_staging` | `melligold_production` | Database name |
| `DATABASE_USER` | Local user | Staging DB user | Production DB user | Database user |
| `DATABASE_PASSWORD` | Local password | **Strong unique password** | **Strong unique password** | Database password |
| `DATABASE_URL` | Generated from above | Generated from above | Generated from above | Full database connection URL |

### Security Settings

| Variable | Development | Staging | Production | Description |
| --- | --- | --- | --- | --- |
| `ENCRYPTION_KEY` | Secure random | Secure random | Secure random | Key for data encryption |
| `SIGNING_KEY` | Secure random | Secure random | Secure random | Key for JWT signing |
| `ENABLE_RATE_LIMIT` | `true`/`false` | `true` | `true` | Enable rate limiting |
| `ENABLE_TWO_FACTOR` | `true`/`false` | `true` | `true` | Enable 2FA |

## Environment-Specific Requirements

### Development Environment

Development environments should:

1. Have debugging enabled for easier troubleshooting
2. Use local or development-specific services
3. Have relaxed security settings for convenience, but **never** using actual production secrets

```dotenv
# Example .env.development
ENVIRONMENT=development
DEBUG=true
NODE_ENV=development
SECRET_KEY=dev_only_secret_key_replace_in_prod_with_real_one
NEXTAUTH_SECRET=dev_only_nextauth_key_replace_in_prod
NEXTAUTH_URL=http://localhost:3000
CORS_ORIGINS=http://localhost:3000,http://localhost:8000
TRUSTED_HOSTS=localhost,127.0.0.1
```

### Staging Environment

Staging environments should:

1. Mirror production configuration as closely as possible
2. Use isolated databases and services
3. Have all security features enabled, but can use different secrets than production

```dotenv
# Example .env.staging
ENVIRONMENT=staging
DEBUG=false
NODE_ENV=production
SECRET_KEY=staging_only_secret_key_different_from_production
NEXTAUTH_SECRET=staging_only_nextauth_key_different_from_production
NEXTAUTH_URL=https://staging.melligold.com
CORS_ORIGINS=https://staging.melligold.com,https://api-staging.melligold.com
TRUSTED_HOSTS=staging.melligold.com,api-staging.melligold.com
```

### Production Environment

Production environments must:

1. Have debugging disabled
2. Use properly secured production services
3. Have strict security settings
4. Use unique, strong secrets not used elsewhere
5. Use specific CORS and trusted host configurations (no wildcards)

```dotenv
# Example .env.production
ENVIRONMENT=production
DEBUG=false
NODE_ENV=production
SECRET_KEY=very_long_random_production_only_secret_key
NEXTAUTH_SECRET=very_long_random_production_only_nextauth_key
NEXTAUTH_URL=https://melligold.com
CORS_ORIGINS=https://melligold.com,https://api.melligold.com
TRUSTED_HOSTS=melligold.com,api.melligold.com
```

## Security Headers

The following security headers should be set in production:

| Header | Value |
| --- | --- |
| `Content-Security-Policy` | Restrict sources of content |
| `X-Frame-Options` | `DENY` or `SAMEORIGIN` |
| `X-Content-Type-Options` | `nosniff` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |

## CORS Configuration

CORS settings should be restrictive, especially in production:

| Environment | Allowed Origins |
| --- | --- |
| Development | Local domains: `http://localhost:3000`, etc. |
| Staging | Specific staging domains only |
| Production | Specific production domains only, no wildcards |

## Secret Management

Secrets should be:

1. **Never** committed to source code
2. Different across environments
3. At least 32 characters long for cryptographic keys
4. Rotated periodically
5. Managed using a secure secrets manager in production

## Verification and Validation

Use the `scripts/verify_env_config.py` tool to automatically check your environment configuration:

```bash
# Check development environment
python scripts/verify_env_config.py -e development -f .env.development

# Check production environment
python scripts/verify_env_config.py -e production -f .env.production --check-exposed
```

## Best Practices

1. **Use environment-specific .env files**: Maintain separate .env files for different environments.

2. **Never use wildcard CORS in production**: Always specify exact origins instead of using `*`.

3. **Set appropriate HTTP security headers**: Implement all necessary headers using the SecurityHeadersMiddleware.

4. **Keep secrets out of the repository**: Use a proper secrets manager for production credentials.

5. **Verify configuration before deployment**: Run the verification script before deploying to any environment.

6. **Document intentional deviations**: If you need to deviate from these guidelines, document the reasons clearly.

7. **Use HTTPS everywhere in production**: All URLs should be HTTPS-only in production environments.

8. **Implement appropriate timeouts**: Set reasonable timeouts for session tokens and API requests.

9. **Rotate secrets periodically**: Change all secrets and keys on a regular schedule.

10. **Monitor for security issues**: Set up alerts for suspicious activity or configuration changes. 