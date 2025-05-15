#!/usr/bin/env python3
"""
Environment Configuration Verification Script for MelliGold NextGen.

This script verifies that environment-specific settings are properly configured,
with a focus on security-sensitive settings that should differ between environments.
"""
import os
import sys
import json
import argparse
import logging
import re
from enum import Enum
from typing import Dict, List, Any, Optional, Tuple

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


class Environment(Enum):
    """Supported environments for verification."""
    DEVELOPMENT = "development"
    STAGING = "staging"
    PRODUCTION = "production"


class ConfigStatus(Enum):
    """Status of a configuration item."""
    OK = "OK"
    WARNING = "WARNING"
    ERROR = "ERROR"
    INFO = "INFO"


# Mapping of environment variables and their expected values for each environment
EXPECTED_ENV_VARS = {
    Environment.DEVELOPMENT: {
        "DEBUG": {"value": "true", "description": "Debug mode", "required": True},
        "ENVIRONMENT": {"value": "development", "description": "Environment name", "required": True},
        "CORS_ORIGINS": {"min_items": 1, "description": "CORS allowed origins", "required": True},
        "TRUSTED_HOSTS": {"min_items": 1, "description": "Trusted hosts", "required": False},
        "SECRET_KEY": {"min_length": 32, "description": "Secret key", "required": True},
        "NEXTAUTH_SECRET": {"min_length": 32, "description": "NextAuth secret key", "required": True},
    },
    Environment.STAGING: {
        "DEBUG": {"value": "false", "description": "Debug mode", "required": True},
        "ENVIRONMENT": {"value": "staging", "description": "Environment name", "required": True},
        "CORS_ORIGINS": {"min_items": 1, "description": "CORS allowed origins", "required": True},
        "TRUSTED_HOSTS": {"min_items": 1, "description": "Trusted hosts", "required": True},
        "SECRET_KEY": {"min_length": 32, "description": "Secret key", "required": True},
        "NEXTAUTH_SECRET": {"min_length": 32, "description": "NextAuth secret key", "required": True},
    },
    Environment.PRODUCTION: {
        "DEBUG": {"value": "false", "description": "Debug mode", "required": True},
        "ENVIRONMENT": {"value": "production", "description": "Environment name", "required": True},
        "CORS_ORIGINS": {"exact_items": [], "description": "CORS allowed origins (should be specific domains)", "required": True},
        "TRUSTED_HOSTS": {"min_items": 1, "description": "Trusted hosts", "required": True},
        "SECRET_KEY": {"min_length": 32, "description": "Secret key", "required": True},
        "NEXTAUTH_SECRET": {"min_length": 32, "description": "NextAuth secret key", "required": True},
    },
}

# Sensitive variables that should be kept secret
SENSITIVE_VARS = [
    "SECRET_KEY",
    "NEXTAUTH_SECRET",
    "DATABASE_URL",
    "DATABASE_PASSWORD",
    "REDIS_PASSWORD",
    "ENCRYPTION_KEY",
    "SIGNING_KEY",
    "JWT_SECRET",
    "API_KEY",
    "PASSWORD",
    "TOKEN",
]

# Security headers that should be present in production
REQUIRED_SECURITY_HEADERS = [
    "Content-Security-Policy",
    "X-Frame-Options",
    "X-Content-Type-Options",
    "Strict-Transport-Security",
    "Referrer-Policy",
]


def parse_args():
    """Parse command-line arguments."""
    parser = argparse.ArgumentParser(description="Verify environment-specific settings")
    parser.add_argument(
        "--env", "-e",
        choices=[e.value for e in Environment],
        default=Environment.DEVELOPMENT.value,
        help="Target environment to verify"
    )
    parser.add_argument(
        "--env-file", "-f",
        default=".env",
        help="Path to .env file (default: .env)"
    )
    parser.add_argument(
        "--api-url",
        help="URL to check API security headers"
    )
    parser.add_argument(
        "--web-url",
        help="URL to check web security headers"
    )
    parser.add_argument(
        "--cors-config",
        help="Path to CORS configuration file"
    )
    parser.add_argument(
        "--output", "-o",
        help="Output file for report (default: stdout)"
    )
    parser.add_argument(
        "--verbose", "-v",
        action="store_true",
        help="Enable verbose output"
    )
    parser.add_argument(
        "--check-exposed",
        action="store_true",
        help="Check for exposed secrets in repositories"
    )
    return parser.parse_args()


def read_env_file(env_file: str) -> Dict[str, str]:
    """
    Read environment variables from a .env file.
    
    Args:
        env_file: Path to .env file
        
    Returns:
        Dict of environment variables
    """
    env_vars = {}
    
    if not os.path.isfile(env_file):
        logger.warning(f"Environment file {env_file} not found")
        return env_vars
    
    try:
        with open(env_file, "r") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#"):
                    continue
                
                # Parse key-value pairs
                if "=" in line:
                    key, value = line.split("=", 1)
                    env_vars[key.strip()] = value.strip()
    except Exception as e:
        logger.error(f"Error reading environment file: {e}")
    
    return env_vars


def verify_env_vars(env_vars: Dict[str, str], target_env: Environment) -> List[Dict[str, Any]]:
    """
    Verify environment variables against expected values.
    
    Args:
        env_vars: Dict of environment variables
        target_env: Target environment to verify
        
    Returns:
        List of verification results
    """
    results = []
    expected_vars = EXPECTED_ENV_VARS.get(target_env, {})
    
    # Check each expected variable
    for var_name, expected in expected_vars.items():
        result = {
            "name": var_name,
            "description": expected.get("description", ""),
            "required": expected.get("required", False),
            "status": ConfigStatus.OK.value,
            "message": "Configuration is correct"
        }
        
        # Check if variable exists
        if var_name not in env_vars:
            if expected.get("required", False):
                result["status"] = ConfigStatus.ERROR.value
                result["message"] = f"Required variable {var_name} is missing"
            else:
                result["status"] = ConfigStatus.WARNING.value
                result["message"] = f"Optional variable {var_name} is missing"
            results.append(result)
            continue
        
        value = env_vars[var_name]
        
        # Check exact value
        if "value" in expected and value.lower() != expected["value"].lower():
            result["status"] = ConfigStatus.ERROR.value
            # For sensitive variables, don't show the actual value
            if var_name in SENSITIVE_VARS:
                result["message"] = f"Value is incorrect (should be '{expected['value']}')"
            else:
                result["message"] = f"Value is '{value}', should be '{expected['value']}'"
        
        # Check minimum length for strings
        elif "min_length" in expected and len(value) < expected["min_length"]:
            result["status"] = ConfigStatus.ERROR.value
            result["message"] = f"Value length is {len(value)}, should be at least {expected['min_length']} characters"
        
        # Check array values (comma-separated)
        elif "min_items" in expected or "exact_items" in expected:
            items = [item.strip() for item in value.split(",") if item.strip()]
            
            if "min_items" in expected and len(items) < expected["min_items"]:
                result["status"] = ConfigStatus.ERROR.value
                result["message"] = f"Has {len(items)} items, should have at least {expected['min_items']}"
            
            if "exact_items" in expected:
                if target_env == Environment.PRODUCTION and "*" in items:
                    result["status"] = ConfigStatus.ERROR.value
                    result["message"] = "Contains wildcard '*' which is not allowed in production"
        
        # Add to results
        results.append(result)
    
    # Check for unexpected environment variables
    for var_name in env_vars:
        if var_name not in expected_vars:
            results.append({
                "name": var_name,
                "description": "Unexpected variable",
                "required": False,
                "status": ConfigStatus.INFO.value,
                "message": "Variable is not in the expected list for this environment"
            })
    
    return results


def check_security_headers(url: Optional[str], target_env: Environment) -> List[Dict[str, Any]]:
    """
    Check security headers for a given URL.
    
    Args:
        url: URL to check
        target_env: Target environment to verify
        
    Returns:
        List of verification results
    """
    results = []
    
    if not url:
        return [{
            "name": "Security Headers",
            "description": "HTTP security headers",
            "required": target_env == Environment.PRODUCTION,
            "status": ConfigStatus.INFO.value,
            "message": "URL not provided, skipping security headers check"
        }]
    
    try:
        import requests
        response = requests.head(url, allow_redirects=True)
        headers = response.headers
        
        for header in REQUIRED_SECURITY_HEADERS:
            result = {
                "name": header,
                "description": "Security header",
                "required": target_env == Environment.PRODUCTION,
                "status": ConfigStatus.OK.value,
                "message": f"Header is present: {headers.get(header)}"
            }
            
            if header not in headers:
                if target_env == Environment.PRODUCTION:
                    result["status"] = ConfigStatus.ERROR.value
                    result["message"] = f"Required security header '{header}' is missing"
                else:
                    result["status"] = ConfigStatus.WARNING.value
                    result["message"] = f"Security header '{header}' is missing"
            
            results.append(result)
    
    except Exception as e:
        results.append({
            "name": "Security Headers",
            "description": "HTTP security headers",
            "required": target_env == Environment.PRODUCTION,
            "status": ConfigStatus.ERROR.value,
            "message": f"Failed to check security headers: {str(e)}"
        })
    
    return results


def check_cors_config(config_file: Optional[str], target_env: Environment) -> List[Dict[str, Any]]:
    """
    Check CORS configuration for security issues.
    
    Args:
        config_file: Path to CORS configuration file
        target_env: Target environment to verify
        
    Returns:
        List of verification results
    """
    results = []
    
    if not config_file or not os.path.isfile(config_file):
        return [{
            "name": "CORS Configuration",
            "description": "Cross-Origin Resource Sharing configuration",
            "required": target_env == Environment.PRODUCTION,
            "status": ConfigStatus.INFO.value,
            "message": "CORS configuration file not provided or not found"
        }]
    
    try:
        with open(config_file, "r") as f:
            if config_file.endswith(".json"):
                config = json.load(f)
            else:
                # Try to parse as JS/TS file
                content = f.read()
                # Extract origins from string like: origins: ['http://localhost:3000', 'https://example.com']
                origins_match = re.search(r"origins\s*:\s*\[(.*?)\]", content, re.DOTALL)
                if origins_match:
                    origins_str = origins_match.group(1)
                    # Extract quoted strings
                    origins = re.findall(r"['\"](.+?)['\"]", origins_str)
                    config = {"origins": origins}
                else:
                    config = {}
        
        # Check origins
        origins = config.get("origins", [])
        result = {
            "name": "CORS Origins",
            "description": "Allowed origins for CORS",
            "required": target_env == Environment.PRODUCTION,
            "status": ConfigStatus.OK.value,
            "message": f"CORS origins: {', '.join(origins)}"
        }
        
        if target_env == Environment.PRODUCTION:
            if "*" in origins:
                result["status"] = ConfigStatus.ERROR.value
                result["message"] = "CORS allows all origins ('*') in production"
            elif not origins:
                result["status"] = ConfigStatus.ERROR.value
                result["message"] = "No CORS origins specified"
            elif any(origin.startswith("http://") for origin in origins if not origin.startswith("http://localhost")):
                result["status"] = ConfigStatus.WARNING.value
                result["message"] = "CORS allows non-HTTPS origins in production"
        
        results.append(result)
        
        # Check other CORS settings
        for setting in ["methods", "allowedHeaders", "exposedHeaders", "credentials", "maxAge"]:
            if setting in config:
                value = config[setting]
                results.append({
                    "name": f"CORS {setting}",
                    "description": f"CORS {setting} setting",
                    "required": False,
                    "status": ConfigStatus.INFO.value,
                    "message": f"CORS {setting}: {value}"
                })
    
    except Exception as e:
        results.append({
            "name": "CORS Configuration",
            "description": "Cross-Origin Resource Sharing configuration",
            "required": target_env == Environment.PRODUCTION,
            "status": ConfigStatus.ERROR.value,
            "message": f"Failed to check CORS configuration: {str(e)}"
        })
    
    return results


def check_exposed_secrets(target_env: Environment) -> List[Dict[str, Any]]:
    """
    Check for exposed secrets in the repository.
    
    Args:
        target_env: Target environment to verify
        
    Returns:
        List of verification results
    """
    results = []
    
    # Only relevant for production
    if target_env != Environment.PRODUCTION:
        return [{
            "name": "Exposed Secrets",
            "description": "Check for secrets in repository",
            "required": False,
            "status": ConfigStatus.INFO.value,
            "message": "Skipping exposed secrets check for non-production environment"
        }]
    
    try:
        # Look for sensitive patterns in .env files and example files
        env_files = ['.env', '.env.example', '.env.sample', '.env.template', '.env.development']
        found_issues = []
        
        # Simple patterns to look for
        patterns = [
            (r'(SECRET_KEY|JWT_SECRET|API_KEY)\s*=\s*[\'\"][^\'\"\$][^\'\"\$]+[\'\"]', 'Hardcoded secret key'),
            (r'(PASSWORD|TOKEN)\s*=\s*[\'\"][^\'\"\$][^\'\"\$]{8,}[\'\"]', 'Hardcoded password'),
            (r'mongodb\+srv://[\w]+:[\w\@\.\-\+]+@', 'MongoDB connection string with credentials'),
            (r'postgres(ql)?://[\w]+:[\w\@\.\-\+]+@', 'PostgreSQL connection string with credentials'),
            (r'redis://[\w]+:[\w\@\.\-\+]+@', 'Redis connection string with credentials'),
        ]
        
        # Check each file
        for env_file in env_files:
            if not os.path.isfile(env_file):
                continue
            
            with open(env_file, 'r') as f:
                content = f.read()
                
                for pattern, description in patterns:
                    matches = re.findall(pattern, content)
                    if matches:
                        found_issues.append((env_file, description))
        
        if found_issues:
            issues_str = "\n".join([f"- {file}: {desc}" for file, desc in found_issues])
            results.append({
                "name": "Exposed Secrets",
                "description": "Potential secrets found in repository files",
                "required": True,
                "status": ConfigStatus.ERROR.value,
                "message": f"Found potential hardcoded secrets:\n{issues_str}"
            })
        else:
            results.append({
                "name": "Exposed Secrets",
                "description": "Check for secrets in repository",
                "required": True,
                "status": ConfigStatus.OK.value,
                "message": "No obvious exposed secrets found in common config files"
            })
    
    except Exception as e:
        results.append({
            "name": "Exposed Secrets",
            "description": "Check for secrets in repository",
            "required": True,
            "status": ConfigStatus.ERROR.value,
            "message": f"Failed to check for exposed secrets: {str(e)}"
        })
    
    return results


def summarize_results(results: List[Dict[str, Any]]) -> Tuple[int, int, int, int]:
    """
    Summarize verification results.
    
    Args:
        results: List of verification results
        
    Returns:
        Tuple of (error_count, warning_count, ok_count, info_count)
    """
    error_count = sum(1 for r in results if r["status"] == ConfigStatus.ERROR.value)
    warning_count = sum(1 for r in results if r["status"] == ConfigStatus.WARNING.value)
    ok_count = sum(1 for r in results if r["status"] == ConfigStatus.OK.value)
    info_count = sum(1 for r in results if r["status"] == ConfigStatus.INFO.value)
    
    return error_count, warning_count, ok_count, info_count


def format_results(results: List[Dict[str, Any]], target_env: Environment, verbose: bool = False) -> str:
    """
    Format verification results as text.
    
    Args:
        results: List of verification results
        target_env: Target environment that was verified
        verbose: Whether to include verbose details
        
    Returns:
        Formatted results as text
    """
    error_count, warning_count, ok_count, info_count = summarize_results(results)
    
    output = [
        f"Environment Configuration Verification - {target_env.value.upper()}",
        "=" * 60,
        "",
        f"Total checks: {len(results)}",
        f"  ✓ OK: {ok_count}",
        f"  ⚠ Warning: {warning_count}",
        f"  ✗ Error: {error_count}",
        f"  ℹ Info: {info_count}",
        ""
    ]
    
    # Add errors first
    if error_count > 0:
        output.append("ERRORS:")
        output.append("-------")
        for result in [r for r in results if r["status"] == ConfigStatus.ERROR.value]:
            output.append(f"✗ {result['name']}: {result['message']}")
        output.append("")
    
    # Add warnings
    if warning_count > 0:
        output.append("WARNINGS:")
        output.append("---------")
        for result in [r for r in results if r["status"] == ConfigStatus.WARNING.value]:
            output.append(f"⚠ {result['name']}: {result['message']}")
        output.append("")
    
    # Add all details if verbose
    if verbose:
        output.append("ALL CHECKS:")
        output.append("-----------")
        
        # Group by status
        for status in [ConfigStatus.ERROR.value, ConfigStatus.WARNING.value, 
                       ConfigStatus.OK.value, ConfigStatus.INFO.value]:
            for result in [r for r in results if r["status"] == status]:
                status_symbol = {
                    ConfigStatus.ERROR.value: "✗",
                    ConfigStatus.WARNING.value: "⚠",
                    ConfigStatus.OK.value: "✓",
                    ConfigStatus.INFO.value: "ℹ"
                }.get(status, "•")
                
                output.append(f"{status_symbol} {result['name']} - {result['description']}")
                output.append(f"   {result['message']}")
                if result.get("required"):
                    output.append("   (Required for this environment)")
                output.append("")
    
    # Add summary and recommendations
    output.append("SUMMARY:")
    output.append("--------")
    if error_count > 0:
        output.append(f"✗ Found {error_count} configuration errors that must be fixed")
    if warning_count > 0:
        output.append(f"⚠ Found {warning_count} configuration warnings to review")
    if error_count == 0 and warning_count == 0:
        output.append("✓ All configuration checks passed!")
    
    output.append("")
    output.append("RECOMMENDATIONS:")
    output.append("----------------")
    if error_count > 0 or warning_count > 0:
        output.append("1. Fix all errors and review warnings")
        output.append("2. Run this verification tool again to confirm changes")
        output.append("3. Document any intentional deviations from recommendations")
    else:
        output.append("✓ Your environment configuration looks good!")
    
    return "\n".join(output)


def main():
    """Main function."""
    args = parse_args()
    target_env = Environment(args.env)
    
    logger.info(f"Verifying configuration for {target_env.value} environment")
    
    # Read environment variables
    env_vars = read_env_file(args.env_file)
    logger.info(f"Read {len(env_vars)} environment variables from {args.env_file}")
    
    # Verify environment variables
    env_results = verify_env_vars(env_vars, target_env)
    
    # Check security headers
    api_header_results = check_security_headers(args.api_url, target_env)
    web_header_results = check_security_headers(args.web_url, target_env)
    
    # Check CORS configuration
    cors_results = check_cors_config(args.cors_config, target_env)
    
    # Check for exposed secrets
    secrets_results = []
    if args.check_exposed:
        secrets_results = check_exposed_secrets(target_env)
    
    # Combine all results
    all_results = env_results + api_header_results + web_header_results + cors_results + secrets_results
    
    # Format results
    output = format_results(all_results, target_env, args.verbose)
    
    # Write to file or stdout
    if args.output:
        try:
            with open(args.output, "w") as f:
                f.write(output)
            logger.info(f"Results written to {args.output}")
        except Exception as e:
            logger.error(f"Error writing to output file: {e}")
            print(output)
    else:
        print(output)
    
    # Return error code based on results
    error_count, warning_count, _, _ = summarize_results(all_results)
    
    if error_count > 0:
        return 2
    elif warning_count > 0:
        return 1
    else:
        return 0


if __name__ == "__main__":
    sys.exit(main()) 