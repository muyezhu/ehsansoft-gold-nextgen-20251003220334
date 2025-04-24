# MelliGold NextGen Scripts

This directory contains utility scripts for project management, deployment, and maintenance.

## Secret Management with HashiCorp Vault

The `vault_secrets.py` script is used to rotate secrets and manage `.env` files across applications in the MelliGold NextGen project. It uses HashiCorp Vault as a centralized secret manager.

### Prerequisites

- HashiCorp Vault server (running locally or remotely)
- Python 3.8+ with the following packages:
  - hvac (HashiCorp Vault client)
  - python-dotenv

Install the required packages:

```bash
pip install hvac python-dotenv
```

### Setup

1. Make sure you have a running Vault server and a valid token:

```bash
# Start a dev Vault server (for local development only)
vault server -dev

# In the output, note the Root Token
export VAULT_TOKEN=your-root-token
export VAULT_ADDR=http://127.0.0.1:8200
```

2. If you're using a production Vault server, get a token from your Vault administrator.

### Usage

To rotate secrets and populate `.env` files for development:

```bash
# Navigate to the project root
cd melligold-nextgen

# Set environment variables
export VAULT_TOKEN=your-vault-token
export VAULT_ADDR=your-vault-address  # Default: http://localhost:8200

# Run the script (development environment)
python scripts/vault_secrets.py --env development
```

For staging or production environments:

```bash
python scripts/vault_secrets.py --env staging
# or
python scripts/vault_secrets.py --env production
```

### What it does

The script performs the following operations:

1. Connects to HashiCorp Vault using the provided token
2. Reads existing secrets from Vault (if available)
3. Generates new secrets for selected sensitive values
4. Stores all secrets in Vault
5. Updates the local `.env` files for each application
   - `apps/api/.env`
   - `apps/web/.env`

### CI/CD Integration

For CI/CD pipelines, you should set up a Vault auth method (like approle or JWT) and retrieve the VAULT_TOKEN programmatically rather than setting it as an environment variable in your pipeline.

Example in GitHub Actions workflow:

```yaml
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Install HashiCorp Vault CLI
        uses: hashicorp/setup-vault@v2
        with:
          version: '1.12.0'
      
      - name: Get Vault Token
        id: vault-token
        run: |
          vault_token=$(vault write -field=token auth/approle/login role_id=${{ secrets.VAULT_ROLE_ID }} secret_id=${{ secrets.VAULT_SECRET_ID }})
          echo "::add-mask::$vault_token"
          echo "VAULT_TOKEN=$vault_token" >> $GITHUB_ENV
      
      - name: Rotate Secrets
        run: |
          pip install hvac python-dotenv
          python scripts/vault_secrets.py --env ${{ github.ref == 'refs/heads/main' && 'production' || 'staging' }}
        env:
          VAULT_ADDR: ${{ secrets.VAULT_ADDR }}
```

### Security Notes

- Never commit `.env` files to the repository
- Always use Vault or another secret manager for production secrets
- Regularly rotate secrets, especially after personnel changes
- Ensure your Vault server has proper access controls and policies 