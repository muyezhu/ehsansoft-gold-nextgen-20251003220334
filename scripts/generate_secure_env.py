#!/usr/bin/env python3
"""
Generate secure environment configuration values for MelliGold NextGen.

This script can generate secure random values for various environment settings
and create .env files for different environments (development, staging, production).
"""
import os
import sys
import json
import base64
import secrets
import argparse
import logging
from enum import Enum
from typing import Dict, Any
from datetime import datetime

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


class Environment(Enum):
    """Supported environments for configuration generation."""
    DEVELOPMENT = "development"
    STAGING = "staging"
    PRODUCTION = "production"


def parse_args():
    """Parse command-line arguments."""
    parser = argparse.ArgumentParser(description="Generate secure environment configuration")
    parser.add_argument(
        "--env", "-e",
        choices=[e.value for e in Environment],
        default=Environment.DEVELOPMENT.value,
        help="Target environment to generate configuration for"
    )
    parser.add_argument(
        "--output", "-o",
        default=".env.{env}",
        help="Output file template (default: .env.{env})"
    )
    parser.add_argument(
        "--template", "-t",
        help="Template .env file to use as base"
    )
    parser.add_argument(
        "--overwrite",
        action="store_true",
        help="Overwrite existing output file"
    )
    parser.add_argument(
        "--generate-all",
        action="store_true",
        help="Generate all secrets even if they exist in template"
    )
    return parser.parse_args()


def generate_secure_random(length: int = 32) -> str:
    """
    Generate a secure random string of specified length.
    
    Args:
        length: Length of the random string
        
    Returns:
        Secure random string
    """
    return base64.urlsafe_b64encode(secrets.token_bytes(length)).decode('utf-8')[:length]


def get_environment_defaults(env: Environment) -> Dict[str, Any]:
    """
    Get default values for the specified environment.
    
    Args:
        env: Target environment
        
    Returns:
        Dict of default values
    """
    common = {
        "SECRET_KEY": generate_secure_random(48),
        "NEXTAUTH_SECRET": generate_secure_random(48),
        "ENCRYPTION_KEY": generate_secure_random(32),
        "SIGNING_KEY": generate_secure_random(32),
        "DATABASE_PASSWORD": generate_secure_random(24),
        "REDIS_PASSWORD": generate_secure_random(24),
    }
    
    envs = {
        Environment.DEVELOPMENT: {
            "ENVIRONMENT": "development",
            "DEBUG": "true",
            "NODE_ENV": "development",
            "NEXTAUTH_URL": "http://localhost:3000",
            "CORS_ORIGINS": "http://localhost:3000,http://localhost:8000",
            "TRUSTED_HOSTS": "localhost,127.0.0.1",
            "HOST": "0.0.0.0",
            "PORT": "3000",
            "API_HOST": "0.0.0.0",
            "API_PORT": "8000",
            "DATABASE_TYPE": "postgresql",
            "DATABASE_HOST": "localhost",
            "DATABASE_PORT": "5432",
            "DATABASE_NAME": "melligold_dev",
            "DATABASE_USER": "melligold_user",
            "LOG_LEVEL": "debug",
            "ENABLE_METRICS": "true",
            "ENABLE_RATE_LIMIT": "false",
            "ENABLE_TWO_FACTOR": "true",
        },
        Environment.STAGING: {
            "ENVIRONMENT": "staging",
            "DEBUG": "false",
            "NODE_ENV": "production",
            "NEXTAUTH_URL": "https://staging.melligold.com",
            "CORS_ORIGINS": "https://staging.melligold.com,https://api-staging.melligold.com",
            "TRUSTED_HOSTS": "staging.melligold.com,api-staging.melligold.com",
            "HOST": "0.0.0.0",
            "PORT": "3000",
            "API_HOST": "0.0.0.0",
            "API_PORT": "8000",
            "DATABASE_TYPE": "postgresql",
            "DATABASE_HOST": "db.staging.melligold.com",
            "DATABASE_PORT": "5432",
            "DATABASE_NAME": "melligold_staging",
            "DATABASE_USER": "melligold_staging_user",
            "LOG_LEVEL": "info",
            "ENABLE_METRICS": "true",
            "ENABLE_RATE_LIMIT": "true",
            "ENABLE_TWO_FACTOR": "true",
        },
        Environment.PRODUCTION: {
            "ENVIRONMENT": "production",
            "DEBUG": "false",
            "NODE_ENV": "production",
            "NEXTAUTH_URL": "https://melligold.com",
            "CORS_ORIGINS": "https://melligold.com,https://api.melligold.com",
            "TRUSTED_HOSTS": "melligold.com,api.melligold.com",
            "HOST": "0.0.0.0",
            "PORT": "3000",
            "API_HOST": "0.0.0.0",
            "API_PORT": "8000",
            "DATABASE_TYPE": "postgresql",
            "DATABASE_HOST": "db.melligold.com",
            "DATABASE_PORT": "5432",
            "DATABASE_NAME": "melligold_production",
            "DATABASE_USER": "melligold_production_user",
            "LOG_LEVEL": "info",
            "ENABLE_METRICS": "true",
            "ENABLE_RATE_LIMIT": "true",
            "ENABLE_TWO_FACTOR": "true",
        },
    }
    
    # Merge common and environment-specific defaults
    return {**common, **envs.get(env, {})}


def read_env_template(template_file: str) -> Dict[str, str]:
    """
    Read environment variables from a template .env file.
    
    Args:
        template_file: Path to template .env file
        
    Returns:
        Dict of environment variables
    """
    env_vars = {}
    
    if not template_file or not os.path.isfile(template_file):
        return env_vars
    
    try:
        with open(template_file, "r") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#"):
                    continue
                
                # Parse key-value pairs
                if "=" in line:
                    key, value = line.split("=", 1)
                    env_vars[key.strip()] = value.strip()
    except Exception as e:
        logger.error(f"Error reading template file: {e}")
    
    return env_vars


def generate_env_file(env: Environment, output_file: str, template_file: str = None, 
                     overwrite: bool = False, generate_all: bool = False) -> bool:
    """
    Generate a .env file for the specified environment.
    
    Args:
        env: Target environment
        output_file: Output file path
        template_file: Template .env file to use as base
        overwrite: Whether to overwrite existing file
        generate_all: Whether to generate all secrets even if they exist in template
        
    Returns:
        True if successful, False otherwise
    """
    # Check if output file exists
    if os.path.exists(output_file) and not overwrite:
        logger.error(f"Output file {output_file} already exists. Use --overwrite to overwrite.")
        return False
    
    # Get default values for environment
    defaults = get_environment_defaults(env)
    
    # Read template if provided
    template_vars = {}
    if template_file:
        template_vars = read_env_template(template_file)
        logger.info(f"Read {len(template_vars)} variables from template {template_file}")
    
    # Combine template and defaults, with template taking precedence
    # except for secrets if generate_all is True
    combined_vars = {}
    for key, value in defaults.items():
        if key in template_vars and not (generate_all and key in [
            "SECRET_KEY", "NEXTAUTH_SECRET", "ENCRYPTION_KEY", 
            "SIGNING_KEY", "DATABASE_PASSWORD", "REDIS_PASSWORD"
        ]):
            combined_vars[key] = template_vars[key]
        else:
            combined_vars[key] = value
    
    # Add any additional variables from template
    for key, value in template_vars.items():
        if key not in combined_vars:
            combined_vars[key] = value
    
    # Generate derived values
    if all(key in combined_vars for key in ["DATABASE_USER", "DATABASE_PASSWORD", 
                                           "DATABASE_HOST", "DATABASE_PORT", "DATABASE_NAME"]):
        combined_vars["DATABASE_URL"] = (
            f"{combined_vars.get('DATABASE_TYPE', 'postgresql')}://"
            f"{combined_vars['DATABASE_USER']}:{combined_vars['DATABASE_PASSWORD']}@"
            f"{combined_vars['DATABASE_HOST']}:{combined_vars['DATABASE_PORT']}/"
            f"{combined_vars['DATABASE_NAME']}"
        )
    
    if all(key in combined_vars for key in ["REDIS_HOST", "REDIS_PORT", "REDIS_PASSWORD"]):
        combined_vars["REDIS_URL"] = (
            f"redis://:{combined_vars['REDIS_PASSWORD']}@"
            f"{combined_vars['REDIS_HOST']}:{combined_vars['REDIS_PORT']}/0"
        )
    
    # Write to output file
    try:
        with open(output_file, "w") as f:
            f.write(f"# MelliGold NextGen Environment Configuration for {env.value}\n")
            f.write(f"# Generated on {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
            f.write(f"# This file contains sensitive information - do not commit to version control\n\n")
            
            # Group variables by category
            categories = {
                "Application Settings": [
                    "ENVIRONMENT", "DEBUG", "NODE_ENV", "HOST", "PORT", 
                    "API_HOST", "API_PORT"
                ],
                "Security Settings": [
                    "SECRET_KEY", "NEXTAUTH_SECRET", "NEXTAUTH_URL", 
                    "ENCRYPTION_KEY", "SIGNING_KEY"
                ],
                "CORS and Host Settings": [
                    "CORS_ORIGINS", "TRUSTED_HOSTS"
                ],
                "Database Settings": [
                    "DATABASE_TYPE", "DATABASE_HOST", "DATABASE_PORT", 
                    "DATABASE_NAME", "DATABASE_USER", "DATABASE_PASSWORD", 
                    "DATABASE_URL"
                ],
                "Redis Settings": [
                    "REDIS_HOST", "REDIS_PORT", "REDIS_PASSWORD", "REDIS_URL"
                ],
                "Feature Flags": [
                    "ENABLE_TWO_FACTOR", "ENABLE_KYC", "ENABLE_WEBSOCKETS",
                    "ENABLE_RATE_LIMIT", "ENABLE_METRICS"
                ],
                "Logging and Monitoring": [
                    "LOG_LEVEL", "LOG_FORMAT", "SENTRY_DSN"
                ],
                "Authentication Settings": [
                    "AUTH_PROVIDER", "AUTH0_DOMAIN", "AUTH0_CLIENT_ID",
                    "AUTH0_CLIENT_SECRET", "AUTH0_AUDIENCE", "AUTH0_SCOPE"
                ],
                "Email Settings": [
                    "EMAIL_PROVIDER", "EMAIL_FROM", "SMTP_HOST", "SMTP_PORT",
                    "SMTP_USER", "SMTP_PASSWORD"
                ],
                "Payment Settings": [
                    "ZARINPAL_MERCHANT_ID", "ZARINPAL_CALLBACK_URL"
                ],
                "KYC Provider Settings": [
                    "SUMSUB_APP_TOKEN", "SUMSUB_SECRET_KEY", "SUMSUB_CALLBACK_URL"
                ],
                "Other Settings": []  # Catch-all for uncategorized variables
            }
            
            # Assign variables to categories
            categorized_vars = {category: {} for category in categories}
            for key, value in combined_vars.items():
                assigned = False
                for category, keys in categories.items():
                    if key in keys:
                        categorized_vars[category][key] = value
                        assigned = True
                        break
                
                if not assigned:
                    categorized_vars["Other Settings"][key] = value
            
            # Write variables by category
            for category, vars_dict in categorized_vars.items():
                if not vars_dict:
                    continue
                
                f.write(f"# {category}\n")
                for key, value in vars_dict.items():
                    f.write(f"{key}={value}\n")
                f.write("\n")
        
        logger.info(f"Generated {output_file} with {len(combined_vars)} variables")
        return True
    
    except Exception as e:
        logger.error(f"Error writing output file: {e}")
        return False


def main():
    """Main function."""
    args = parse_args()
    target_env = Environment(args.env)
    
    # Determine output file
    output_file = args.output.format(env=target_env.value)
    
    # Generate .env file
    success = generate_env_file(
        env=target_env,
        output_file=output_file,
        template_file=args.template,
        overwrite=args.overwrite,
        generate_all=args.generate_all
    )
    
    if success:
        logger.info(f"Successfully generated {output_file}")
        print(f"\nImportant security notes:")
        print(f"1. DO NOT commit the generated .env file to version control")
        print(f"2. For production, use a proper secrets manager or secure environment variables")
        print(f"3. Rotate secrets periodically for enhanced security")
        print(f"\nNext steps:")
        print(f"1. Review the generated configuration: {output_file}")
        print(f"2. Validate it with: python scripts/verify_env_config.py -e {target_env.value} -f {output_file}")
        return 0
    else:
        logger.error(f"Failed to generate {output_file}")
        return 1


if __name__ == "__main__":
    sys.exit(main()) 