# Security Scanning with OWASP ZAP

This directory contains configuration files and instructions for running security scans on the MelliGold NextGen application using OWASP ZAP (Zed Attack Proxy).

## Overview

OWASP ZAP is a free, open-source penetration testing tool for finding vulnerabilities in web applications. It can help identify security issues such as:

- Cross-Site Scripting (XSS)
- SQL Injection
- CSRF vulnerabilities
- Security header issues
- Authentication problems
- And many more...

## Getting Started

### Prerequisites

- Docker installed on your machine
- Python 3.8+ with the `requests` package installed

### Running a Security Scan

#### Option 1: Using Docker Compose

The easiest way to run a ZAP scan is using Docker Compose:

```bash
# Start ZAP daemon
docker-compose -f docker/security/docker-compose.zap.yml up -d

# Run the security scan script
python scripts/security_scan.py

# Process and view the results
python scripts/process_zap_results.py output/security-reports/zap-report-*.json
```

#### Option 2: Using the Security Scan Script Directly

The security scan script can handle starting and stopping ZAP automatically:

```bash
# Set environment variables (optional)
export TARGET_URL=http://localhost:3000
export AUTH_USERNAME=admin@example.com
export AUTH_PASSWORD=password

# Run the scan
python scripts/security_scan.py
```

#### Option 3: Using GitHub Actions

The repository includes a GitHub Actions workflow that runs security scans automatically:

- On pushes to the main branch
- On a daily schedule
- When manually triggered

To view the results, check the "Security Scan" workflow in the GitHub Actions tab.

## Scan Configuration

The scan configuration is defined in `.zap/config.yaml`. You can customize:

- Scan depth and duration
- Authentication settings
- Included/excluded paths
- Alert filtering
- Scan rules and their thresholds

## Working with Scan Results

After running a scan, you'll find the following files in the `output/security-reports` directory:

- `zap-report-TIMESTAMP.html`: Full HTML report with all findings
- `zap-report.md`: Markdown summary of security issues
- `zap-summary.txt`: Text summary of issues by risk level
- `tickets/`: Directory containing actionable tickets for high and medium risk issues

## Using ZAP Desktop UI

You can also use the ZAP desktop UI for more interactive scanning:

1. Run ZAP desktop: `docker run -u zap -p 8080:8080 -p 8090:8090 -i owasp/zap2docker-stable zap-webswing.sh`
2. Open http://localhost:8080/zap/ in your browser
3. Import the `.zap/config.yaml` file via File > Import > Configuration

## Security Best Practices

When addressing security issues found by ZAP:

1. Focus on high and medium risk issues first
2. Verify each issue to avoid false positives
3. Test fixes to ensure they resolve the issue
4. Maintain a security-first mindset during development

## Additional Resources

- [OWASP ZAP Documentation](https://www.zaproxy.org/docs/)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Web Security Testing Guide](https://owasp.org/www-project-web-security-testing-guide/) 