#!/usr/bin/env python3
"""
API Keys and Secrets Security Audit Tool

This script scans the codebase to verify:
1. API keys and secrets are not hardcoded in source code
2. Secrets are only used server-side and not exposed to clients
3. Environment variables are properly validated
4. Client-side bundles don't contain sensitive information

Usage:
  python api_keys_audit.py [--path PATH] [--report REPORT_FILE] [--fix]
"""

import os
import re
import sys
import json
import argparse
import logging
from pathlib import Path
from typing import Dict, List, Set, Tuple, Any, Optional

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

# Sensitive terms to search for
SENSITIVE_PATTERNS = [
    r'api[_\-]?key',
    r'auth[_\-]?token',
    r'access[_\-]?token',
    r'secret[_\-]?key',
    r'private[_\-]?key',
    r'client[_\-]?secret',
    r'password',
    r'passphrase',
    r'credentials',
    r'conn(?:ection)?[_\-]?string',
    r'AUTH0_',
    r'ZARINPAL_',
    r'SUMSUB_',
    r'AWS_',
    r'SENTRY_',
    r'JWT_',
    r'NEXTAUTH_SECRET',
    r'DATABASE_URL',
    r'REDIS_URL'
]

# Files or directories to ignore
IGNORE_PATHS = [
    '.git',
    'node_modules',
    'dist',
    '.next',
    'build',
    '.env',
    '.env.sample',
    'docs/environment-variables.md',
    'scripts/security',
    '.venv',
    'coverage',
    '__pycache__',
    '.turbo',
    '.zap',
]

# Files that should be treated as client-side code
CLIENT_SIDE_PATTERNS = [
    r'apps/web/(?!server|api).*\.(js|jsx|ts|tsx)$',
    r'apps/web/app/.*(?<!route|layout)\.(js|jsx|ts|tsx)$',
    r'apps/web/components/.*\.(js|jsx|ts|tsx)$',
    r'apps/web/hooks/.*\.(js|jsx|ts|tsx)$',
    r'apps/web/contexts/.*\.(js|jsx|ts|tsx)$',
]

class Finding:
    """Represents a security finding."""
    
    def __init__(
        self, 
        file_path: str, 
        line_num: int, 
        pattern: str, 
        line_content: str, 
        severity: str,
        context: str = None
    ):
        self.file_path = file_path
        self.line_num = line_num
        self.pattern = pattern
        self.line_content = line_content
        self.severity = severity  # HIGH, MEDIUM, LOW
        self.context = context
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary."""
        return {
            "file_path": self.file_path,
            "line_num": self.line_num,
            "pattern": self.pattern,
            "line_content": self.sanitize_content(self.line_content),
            "severity": self.severity,
            "context": self.context,
        }
    
    def sanitize_content(self, content: str) -> str:
        """Remove actual sensitive values from line content."""
        if content is None:
            return None
            
        # Redact potential sensitive values
        content = re.sub(r'(["\'`])(?:\w*(?:key|secret|password|token)\w*)(["\'`])\s*(?::|=)\s*(["\'`])([^"\'`]*)(["\'`])',
                        r'\1\2\3[REDACTED]\5', content)
        
        return content
    
    @property
    def summary(self) -> str:
        """Get a summary of the finding."""
        return f"[{self.severity}] {self.file_path}:{self.line_num} - {self.pattern}"


def is_ignored_path(path: str) -> bool:
    """Check if a path should be ignored."""
    for ignore in IGNORE_PATHS:
        if ignore in path:
            return True
    return False


def is_client_side_file(file_path: str) -> bool:
    """Check if a file is client-side code."""
    for pattern in CLIENT_SIDE_PATTERNS:
        if re.search(pattern, file_path):
            return True
    return False


def scan_file(file_path: str, patterns: List[str]) -> List[Finding]:
    """Scan a file for sensitive patterns."""
    findings = []
    
    try:
        with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
            lines = f.readlines()
            
        is_client = is_client_side_file(file_path)
        
        for i, line in enumerate(lines):
            for pattern in patterns:
                if re.search(pattern, line, re.IGNORECASE):
                    # Skip comments
                    if re.match(r'^\s*(?://|#|<!--|/\*)', line):
                        continue
                    
                    # Check for uses of process.env which are okay
                    if 'process.env' in line or 'import.meta.env' in line:
                        if is_client:
                            # Get immediate context (few lines before and after)
                            context_lines = lines[max(0, i-2):min(len(lines), i+3)]
                            context = ''.join(context_lines).strip()
                            
                            findings.append(Finding(
                                file_path=file_path,
                                line_num=i + 1,
                                pattern=pattern,
                                line_content=line.strip(),
                                severity="HIGH",
                                context=context
                            ))
                        continue
                    
                    # Check for potential hardcoded secrets
                    if re.search(r'(["\'`])([a-zA-Z0-9_\-]{16,})(["\'`])', line):
                        findings.append(Finding(
                            file_path=file_path,
                            line_num=i + 1,
                            pattern="Potential hardcoded secret or API key",
                            line_content=line.strip(),
                            severity="HIGH"
                        ))
                        continue
                    
                    # Check for sensitive data in client-side code
                    if is_client:
                        findings.append(Finding(
                            file_path=file_path,
                            line_num=i + 1,
                            pattern=pattern,
                            line_content=line.strip(),
                            severity="HIGH"
                        ))
                    else:
                        # Server-side direct references might still be problematic
                        if re.search(r'const\s+\w+\s*=\s*["\'][\w\-\.]+["\']', line):
                            findings.append(Finding(
                                file_path=file_path,
                                line_num=i + 1,
                                pattern=pattern,
                                line_content=line.strip(),
                                severity="MEDIUM"
                            ))
                        
    except Exception as e:
        logger.warning(f"Error scanning file {file_path}: {e}")
        
    return findings


def scan_directory(directory: str, patterns: List[str]) -> List[Finding]:
    """Recursively scan a directory for sensitive patterns."""
    findings = []
    
    for root, dirs, files in os.walk(directory):
        # Skip ignored directories
        dirs[:] = [d for d in dirs if not is_ignored_path(os.path.join(root, d))]
        
        for file in files:
            if file.endswith(('.js', '.jsx', '.ts', '.tsx', '.py', '.json')):
                file_path = os.path.join(root, file)
                
                # Skip ignored files
                if is_ignored_path(file_path):
                    continue
                
                file_findings = scan_file(file_path, patterns)
                findings.extend(file_findings)
                
    return findings


def check_next_config(findings: List[Finding]) -> List[Finding]:
    """Check Next.js config for environment variables."""
    next_config_paths = [
        'apps/web/next.config.js', 
        'apps/web/next.config.mjs',
        'next.config.js',
        'next.config.mjs'
    ]
    
    for path in next_config_paths:
        if not os.path.exists(path):
            continue
            
        try:
            with open(path, 'r', encoding='utf-8') as f:
                content = f.read()
                
            # Check for env section
            if 'env:' in content or 'env=' in content:
                # Check for sensitive variables
                for pattern in SENSITIVE_PATTERNS:
                    if re.search(pattern, content, re.IGNORECASE):
                        findings.append(Finding(
                            file_path=path,
                            line_num=0,  # Need to scan for exact line
                            pattern=f"Sensitive env var {pattern} in Next.js config",
                            line_content="Sensitive environment variables should not be in Next.js config",
                            severity="HIGH",
                            context="Next.js environment variables are included in client bundle"
                        ))
        except Exception as e:
            logger.warning(f"Error checking Next.js config {path}: {e}")
    
    return findings


def check_env_files(findings: List[Finding]) -> List[Finding]:
    """Check for committed .env files."""
    env_files = []
    
    for root, _, files in os.walk('.'):
        for file in files:
            if file.startswith('.env') and file != '.env.sample':
                file_path = os.path.join(root, file)
                
                # Check if it's in .gitignore
                if not is_ignored_path(file_path):
                    findings.append(Finding(
                        file_path=file_path,
                        line_num=0,
                        pattern="Potential committed .env file",
                        line_content=None,
                        severity="HIGH",
                        context="Environment files should not be committed to version control"
                    ))
    
    return findings


def check_env_var_usage(findings: List[Finding]) -> List[Finding]:
    """Analyze the usage of environment variables."""
    env_vars_client = set()
    env_vars_server = set()
    
    # Find all environment variables used in client-side code
    for root, _, files in os.walk('apps/web'):
        for file in files:
            if file.endswith(('.js', '.jsx', '.ts', '.tsx')):
                file_path = os.path.join(root, file)
                
                if is_ignored_path(file_path):
                    continue
                    
                if not is_client_side_file(file_path):
                    continue
                
                try:
                    with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                        content = f.read()
                        
                    # Find all process.env.X or import.meta.env.X references
                    matches = re.findall(r'(?:process\.env|import\.meta\.env)\.([A-Za-z0-9_]+)', content)
                    env_vars_client.update(matches)
                    
                except Exception as e:
                    logger.warning(f"Error analyzing env vars in {file_path}: {e}")
    
    # Find all environment variables used in server-side code
    for root, _, files in os.walk('apps'):
        for file in files:
            if file.endswith(('.js', '.jsx', '.ts', '.tsx', '.py')):
                file_path = os.path.join(root, file)
                
                if is_ignored_path(file_path):
                    continue
                    
                if is_client_side_file(file_path):
                    continue
                
                try:
                    with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                        content = f.read()
                        
                    # Find all process.env.X references (JS/TS)
                    matches = re.findall(r'(?:process\.env|import\.meta\.env)\.([A-Za-z0-9_]+)', content)
                    env_vars_server.update(matches)
                    
                    # Find all os.environ.get('X') references (Python)
                    matches = re.findall(r'os\.environ(?:\.get)?\(["\']([A-Za-z0-9_]+)["\']', content)
                    env_vars_server.update(matches)
                    
                except Exception as e:
                    logger.warning(f"Error analyzing env vars in {file_path}: {e}")
    
    # Check for sensitive variables in client-side code
    for env_var in env_vars_client:
        for pattern in SENSITIVE_PATTERNS:
            if re.search(pattern, env_var, re.IGNORECASE):
                findings.append(Finding(
                    file_path="Client-side code",
                    line_num=0,
                    pattern=f"Sensitive env var {env_var} used in client-side code",
                    line_content=None,
                    severity="HIGH",
                    context=f"Environment variable '{env_var}' matches sensitive pattern '{pattern}'"
                ))
    
    return findings


def generate_report(findings: List[Finding], output_file: Optional[str] = None):
    """Generate a report of findings."""
    report = {
        "summary": {
            "total_findings": len(findings),
            "high_severity": len([f for f in findings if f.severity == "HIGH"]),
            "medium_severity": len([f for f in findings if f.severity == "MEDIUM"]),
            "low_severity": len([f for f in findings if f.severity == "LOW"]),
        },
        "findings": [finding.to_dict() for finding in findings],
    }
    
    if output_file:
        with open(output_file, 'w') as f:
            json.dump(report, f, indent=2)
        logger.info(f"Report saved to {output_file}")
    
    # Print summary to console
    print("\n=== API Keys and Secrets Security Audit Report ===")
    print(f"Total findings: {report['summary']['total_findings']}")
    print(f"High severity: {report['summary']['high_severity']}")
    print(f"Medium severity: {report['summary']['medium_severity']}")
    print(f"Low severity: {report['summary']['low_severity']}")
    print("\nTop findings:")
    
    for finding in sorted([f for f in findings if f.severity == "HIGH"], key=lambda x: x.file_path):
        print(f"- {finding.summary}")
    
    if report['summary']['high_severity'] > 0:
        print("\n⚠️  HIGH SEVERITY FINDINGS DETECTED! Please review and fix these issues.")
    elif report['summary']['total_findings'] == 0:
        print("\n✅ No security issues found. Great job!")
    else:
        print("\n⚠️  Some lower severity issues found. Consider reviewing them.")


def parse_args():
    """Parse command-line arguments."""
    parser = argparse.ArgumentParser(description="API Keys and Secrets Security Audit Tool")
    parser.add_argument(
        "--path", "-p",
        default=".",
        help="Path to scan (default: current directory)"
    )
    parser.add_argument(
        "--report", "-r",
        help="Output file for detailed report (JSON format)"
    )
    parser.add_argument(
        "--fix", "-f",
        action="store_true",
        help="Attempt to fix simple issues automatically"
    )
    parser.add_argument(
        "--verbose", "-v",
        action="store_true",
        help="Enable verbose output"
    )
    return parser.parse_args()


def main():
    """Main function."""
    args = parse_args()
    
    if args.verbose:
        logger.setLevel(logging.DEBUG)
    
    logger.info(f"Starting security audit in {args.path}")
    findings = []
    
    # Scan for sensitive patterns in code
    logger.info("Scanning for sensitive patterns in code...")
    findings.extend(scan_directory(args.path, SENSITIVE_PATTERNS))
    
    # Check Next.js config
    logger.info("Checking Next.js config...")
    findings = check_next_config(findings)
    
    # Check for committed .env files
    logger.info("Checking for committed .env files...")
    findings = check_env_files(findings)
    
    # Check environment variable usage
    logger.info("Analyzing environment variable usage...")
    findings = check_env_var_usage(findings)
    
    # Generate report
    generate_report(findings, args.report)
    
    # Exit with error code if high severity findings
    high_severity_count = len([f for f in findings if f.severity == "HIGH"])
    if high_severity_count > 0:
        sys.exit(1)
    

if __name__ == "__main__":
    main() 