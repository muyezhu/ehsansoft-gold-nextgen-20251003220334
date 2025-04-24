#!/usr/bin/env python3
"""
Vault Secret Rotation and .env Management Script

This script manages the rotation of secrets and population of .env files
using HashiCorp Vault as the centralized secrets manager.

Usage:
    python vault_secrets.py --env [development|staging|production]
"""

import os
import sys
import argparse
import logging
import secrets
import string
import hvac
import dotenv
from pathlib import Path

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


class VaultSecretsManager:
    """Manages secret rotation and .env file population using HashiCorp Vault."""
    
    def __init__(self, environment="development"):
        """Initialize the Vault secrets manager.
        
        Args:
            environment: The environment to use (development, staging, production)
        """
        self.environment = environment
        self.vault_addr = os.environ.get("VAULT_ADDR", "http://localhost:8200")
        self.vault_token = os.environ.get("VAULT_TOKEN")
        
        if not self.vault_token:
            logger.error("VAULT_TOKEN environment variable must be set")
            sys.exit(1)
        
        self.client = self._get_vault_client()
        self.project_root = Path(__file__).resolve().parents[1]
        
        # Define secret paths based on environment
        self.secret_path = f"melligold-nextgen/{environment}"
        
        # Map of applications and their .env files
        self.app_env_files = {
            "api": {
                "path": self.project_root / "apps" / "api" / ".env",
                "template": self.project_root / "apps" / "api" / ".env.template",
                "vault_path": f"{self.secret_path}/api",
            },
            "web": {
                "path": self.project_root / "apps" / "web" / ".env",
                "template": self.project_root / "apps" / "web" / ".env.example",
                "vault_path": f"{self.secret_path}/web",
            },
        }
    
    def _get_vault_client(self):
        """Create and return a Vault client.
        
        Returns:
            hvac.Client: Authenticated Vault client
        """
        try:
            client = hvac.Client(url=self.vault_addr, token=self.vault_token)
            if not client.is_authenticated():
                logger.error("Failed to authenticate with Vault")
                sys.exit(1)
            logger.info(f"Successfully authenticated with Vault at {self.vault_addr}")
            return client
        except Exception as e:
            logger.error(f"Error connecting to Vault: {e}")
            sys.exit(1)
    
    def _generate_secret(self, length=32):
        """Generate a random secret.
        
        Args:
            length: Length of the secret to generate
            
        Returns:
            str: Random secret string
        """
        alphabet = string.ascii_letters + string.digits
        return ''.join(secrets.choice(alphabet) for _ in range(length))
    
    def _read_template_env(self, template_path):
        """Read a template .env file and parse its structure.
        
        Args:
            template_path: Path to the template .env file
            
        Returns:
            dict: Dictionary of keys from the template
        """
        env_vars = {}
        
        try:
            with open(template_path, 'r') as f:
                for line in f:
                    line = line.strip()
                    if not line or line.startswith('#'):
                        continue
                    
                    if '=' in line:
                        key, value = line.split('=', 1)
                        env_vars[key.strip()] = value.strip()
        except FileNotFoundError:
            logger.warning(f"Template file {template_path} not found")
        
        return env_vars
    
    def _read_current_secrets_from_vault(self, path):
        """Read current secrets from Vault.
        
        Args:
            path: Path in Vault to read secrets from
            
        Returns:
            dict: Dictionary of secrets from Vault
        """
        try:
            secrets_data = self.client.secrets.kv.v2.read_secret_version(
                path=path, mount_point="secret"
            )
            return secrets_data.get("data", {}).get("data", {})
        except Exception as e:
            logger.warning(f"No existing secrets found at {path}: {e}")
            return {}
    
    def _write_secrets_to_vault(self, path, secrets_dict):
        """Write secrets to Vault.
        
        Args:
            path: Path in Vault to write secrets to
            secrets_dict: Dictionary of secrets to write
            
        Returns:
            bool: True if successful, False otherwise
        """
        try:
            self.client.secrets.kv.v2.create_or_update_secret(
                path=path, secret=secrets_dict, mount_point="secret"
            )
            logger.info(f"Successfully wrote secrets to Vault at {path}")
            return True
        except Exception as e:
            logger.error(f"Error writing secrets to Vault at {path}: {e}")
            return False
    
    def _write_env_file(self, env_path, env_vars):
        """Write environment variables to a .env file.
        
        Args:
            env_path: Path to the .env file
            env_vars: Dictionary of environment variables
            
        Returns:
            bool: True if successful, False otherwise
        """
        try:
            with open(env_path, 'w') as f:
                for key, value in env_vars.items():
                    f.write(f"{key}={value}\n")
            logger.info(f"Successfully wrote .env file to {env_path}")
            return True
        except Exception as e:
            logger.error(f"Error writing .env file to {env_path}: {e}")
            return False
    
    def rotate_api_secrets(self):
        """Rotate secrets for the API application."""
        app_info = self.app_env_files["api"]
        template_vars = self._read_template_env(app_info["template"])
        current_secrets = self._read_current_secrets_from_vault(app_info["vault_path"])
        
        # Define secrets to rotate
        secrets_to_rotate = {
            "SECRET_KEY": self._generate_secret(50),
            "AUTH_TOKEN_LIFETIME_SECONDS": "86400",  # 24 hours
            "DATABASE_URI": current_secrets.get("DATABASE_URI", "postgresql+asyncpg://postgres:postgres@localhost/melligold"),
            "REDIS_URL": current_secrets.get("REDIS_URL", "redis://localhost:6379/0"),
            
            # SendGrid settings
            "SENDGRID_API_KEY": current_secrets.get("SENDGRID_API_KEY", ""),
            "SENDGRID_FROM_EMAIL": current_secrets.get("SENDGRID_FROM_EMAIL", "no-reply@example.com"),
            "SENDGRID_TO_EMAIL": current_secrets.get("SENDGRID_TO_EMAIL", "contact@example.com"),
            
            # Auth0 settings
            "AUTH0_DOMAIN": current_secrets.get("AUTH0_DOMAIN", ""),
            "AUTH0_CLIENT_ID": current_secrets.get("AUTH0_CLIENT_ID", ""),
            "AUTH0_CLIENT_SECRET": current_secrets.get("AUTH0_CLIENT_SECRET", ""),
            
            # SumSub settings
            "SUMSUB_APP_TOKEN": current_secrets.get("SUMSUB_APP_TOKEN", ""),
            "SUMSUB_SECRET_KEY": current_secrets.get("SUMSUB_SECRET_KEY", ""),
            
            # Sentry settings
            "SENTRY_DSN": current_secrets.get("SENTRY_DSN", ""),
            
            # Server settings
            "SERVER_HOST": current_secrets.get("SERVER_HOST", "0.0.0.0"),
            "DEBUG": self.environment == "development",
            "BACKEND_CORS_ORIGINS": current_secrets.get("BACKEND_CORS_ORIGINS", "http://localhost:3000,http://localhost:8000"),
        }
        
        # Write to Vault
        if self._write_secrets_to_vault(app_info["vault_path"], secrets_to_rotate):
            # Write to .env file
            self._write_env_file(app_info["path"], secrets_to_rotate)
    
    def rotate_web_secrets(self):
        """Rotate secrets for the Web application."""
        app_info = self.app_env_files["web"]
        template_vars = self._read_template_env(app_info["template"])
        current_secrets = self._read_current_secrets_from_vault(app_info["vault_path"])
        
        # Define secrets to rotate
        secrets_to_rotate = {
            "AUTH_SECRET": self._generate_secret(32),
            
            # Next Auth Discord Provider (to be replaced with Auth0)
            "AUTH_DISCORD_ID": current_secrets.get("AUTH_DISCORD_ID", ""),
            "AUTH_DISCORD_SECRET": current_secrets.get("AUTH_DISCORD_SECRET", ""),
            
            # Auth0 settings (for the new Auth0 integration)
            "AUTH0_SECRET": self._generate_secret(32),
            "AUTH0_BASE_URL": current_secrets.get("AUTH0_BASE_URL", "http://localhost:3000"),
            "AUTH0_ISSUER_BASE_URL": current_secrets.get("AUTH0_ISSUER_BASE_URL", ""),
            "AUTH0_CLIENT_ID": current_secrets.get("AUTH0_CLIENT_ID", ""),
            "AUTH0_CLIENT_SECRET": current_secrets.get("AUTH0_CLIENT_SECRET", ""),
            
            # API endpoint
            "NEXT_PUBLIC_API_URL": current_secrets.get("NEXT_PUBLIC_API_URL", "http://localhost:8000/api/v1"),
            
            # Sentry settings
            "SENTRY_DSN": current_secrets.get("SENTRY_DSN", ""),
        }
        
        # Write to Vault
        if self._write_secrets_to_vault(app_info["vault_path"], secrets_to_rotate):
            # Write to .env file
            self._write_env_file(app_info["path"], secrets_to_rotate)
    
    def rotate_all_secrets(self):
        """Rotate all secrets for all applications."""
        logger.info(f"Rotating secrets for environment: {self.environment}")
        
        # Create Vault secret engine and paths if they don't exist
        try:
            self.client.sys.enable_secrets_engine(
                backend_type="kv",
                path="secret",
                options={"version": 2},
            )
            logger.info("Enabled KV secrets engine in Vault")
        except Exception as e:
            # Secrets engine might already be enabled
            pass
        
        # Rotate secrets for each application
        self.rotate_api_secrets()
        self.rotate_web_secrets()
        
        logger.info("Secret rotation completed successfully")


def parse_args():
    """Parse command line arguments."""
    parser = argparse.ArgumentParser(description="Vault Secret Rotation Tool")
    parser.add_argument(
        "--env",
        choices=["development", "staging", "production"],
        default="development",
        help="Environment to use (default: development)",
    )
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    manager = VaultSecretsManager(environment=args.env)
    manager.rotate_all_secrets() 