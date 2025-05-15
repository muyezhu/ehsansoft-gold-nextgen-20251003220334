#!/usr/bin/env python3
"""
Security scanning script using OWASP ZAP.

This script runs automated security scans against the MelliGold application
using the OWASP ZAP (Zed Attack Proxy) tool.
"""
import os
import sys
import time
import subprocess
import json
import requests
import logging
from datetime import datetime

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

# ZAP configuration
ZAP_API_KEY = os.environ.get("ZAP_API_KEY", "melligold-zap-api-key")
ZAP_PORT = os.environ.get("ZAP_PORT", "8080")
ZAP_HOST = os.environ.get("ZAP_HOST", "localhost")
ZAP_URL = f"http://{ZAP_HOST}:{ZAP_PORT}"
ZAP_API_URL = f"{ZAP_URL}/JSON"

# Application configuration
TARGET_URL = os.environ.get("TARGET_URL", "http://localhost:3000")
AUTH_URL = f"{TARGET_URL}/api/auth/login"
AUTH_USERNAME = os.environ.get("AUTH_USERNAME", "admin@example.com")
AUTH_PASSWORD = os.environ.get("AUTH_PASSWORD", "password")

# Report configuration
REPORT_DIR = os.environ.get("REPORT_DIR", "output/security-reports")
REPORT_FORMAT = os.environ.get("REPORT_FORMAT", "html")  # html, xml, json, md


def start_zap():
    """Start ZAP as a daemon process."""
    logger.info("Starting ZAP daemon...")
    
    # Check if ZAP is already running
    try:
        response = requests.get(f"{ZAP_API_URL}/core/view/version", params={"apikey": ZAP_API_KEY})
        if response.status_code == 200:
            logger.info("ZAP is already running")
            return True
    except requests.exceptions.ConnectionError:
        pass  # ZAP is not running
    
    # Start ZAP with API key
    zap_cmd = [
        "docker", "run", "-d", "--name", "melligold-zap",
        "-p", f"{ZAP_PORT}:{ZAP_PORT}",
        "-e", f"ZAP_API_KEY={ZAP_API_KEY}",
        "owasp/zap2docker-stable", "zap.sh", 
        "-daemon", "-port", ZAP_PORT, "-host", "0.0.0.0", "-config", f"api.key={ZAP_API_KEY}"
    ]
    
    try:
        subprocess.run(zap_cmd, check=True)
        logger.info("ZAP started successfully")
        
        # Wait for ZAP to initialize
        max_retries = 10
        retry_interval = 5
        for i in range(max_retries):
            try:
                response = requests.get(f"{ZAP_API_URL}/core/view/version", params={"apikey": ZAP_API_KEY})
                if response.status_code == 200:
                    logger.info("ZAP API is now accessible")
                    return True
            except requests.exceptions.ConnectionError:
                logger.info(f"Waiting for ZAP to start (attempt {i+1}/{max_retries})...")
                time.sleep(retry_interval)
        
        logger.error("Failed to connect to ZAP after multiple attempts")
        return False
    except subprocess.CalledProcessError as e:
        logger.error(f"Failed to start ZAP: {e}")
        return False


def stop_zap():
    """Stop the ZAP container."""
    logger.info("Stopping ZAP daemon...")
    try:
        subprocess.run(["docker", "stop", "melligold-zap"], check=True)
        subprocess.run(["docker", "rm", "melligold-zap"], check=True)
        logger.info("ZAP stopped successfully")
        return True
    except subprocess.CalledProcessError as e:
        logger.error(f"Failed to stop ZAP: {e}")
        return False


def setup_auth_context():
    """Set up authentication context for the scan."""
    logger.info("Setting up authentication context...")
    
    # Create a new context
    context_name = f"MelliGold-{int(time.time())}"
    requests.get(
        f"{ZAP_API_URL}/context/action/newContext",
        params={"apikey": ZAP_API_KEY, "contextName": context_name}
    )
    
    # Include target URL in context
    requests.get(
        f"{ZAP_API_URL}/context/action/includeInContext",
        params={"apikey": ZAP_API_KEY, "contextName": context_name, "regex": f"^{TARGET_URL}.*$"}
    )
    
    # Define authentication method (form-based)
    requests.get(
        f"{ZAP_API_URL}/authentication/action/setAuthenticationMethod",
        params={
            "apikey": ZAP_API_KEY,
            "contextId": "1",
            "authMethodName": "formBasedAuthentication",
            "authMethodConfigParams": f"loginUrl={AUTH_URL}&loginRequestData=email%3D{AUTH_USERNAME}%26password%3D{AUTH_PASSWORD}"
        }
    )
    
    # Add logged-in indicator (modify based on your application's behavior)
    requests.get(
        f"{ZAP_API_URL}/authentication/action/setLoggedInIndicator",
        params={"apikey": ZAP_API_KEY, "contextId": "1", "loggedInIndicatorRegex": "\\QLogout\\E"}
    )
    
    # Add logged-out indicator
    requests.get(
        f"{ZAP_API_URL}/authentication/action/setLoggedOutIndicator",
        params={"apikey": ZAP_API_KEY, "contextId": "1", "loggedOutIndicatorRegex": "\\QLogin\\E"}
    )
    
    # Create a user
    requests.get(
        f"{ZAP_API_URL}/users/action/newUser",
        params={"apikey": ZAP_API_KEY, "contextId": "1", "name": "Admin"}
    )
    
    # Set authentication credentials for the user
    requests.get(
        f"{ZAP_API_URL}/users/action/setAuthenticationCredentials",
        params={
            "apikey": ZAP_API_KEY,
            "contextId": "1",
            "userId": "1",
            "authCredentialsConfigParams": f"username={AUTH_USERNAME}&password={AUTH_PASSWORD}"
        }
    )
    
    # Enable the user
    requests.get(
        f"{ZAP_API_URL}/users/action/setUserEnabled",
        params={"apikey": ZAP_API_KEY, "contextId": "1", "userId": "1", "enabled": "true"}
    )
    
    logger.info(f"Authentication context '{context_name}' set up successfully")
    return context_name


def run_spider_scan():
    """Run the ZAP spider scan on the target URL."""
    logger.info(f"Running spider scan on {TARGET_URL}...")
    
    # Start the spider scan
    response = requests.get(
        f"{ZAP_API_URL}/spider/action/scan",
        params={"apikey": ZAP_API_KEY, "url": TARGET_URL, "maxChildren": "0", "recurse": "true", "contextName": "1", "subtreeOnly": "false"}
    )
    
    # Get the scan ID
    scan_id = json.loads(response.text)["scan"]
    logger.info(f"Spider scan started with ID: {scan_id}")
    
    # Poll the status until the scan is complete
    while True:
        response = requests.get(
            f"{ZAP_API_URL}/spider/view/status",
            params={"apikey": ZAP_API_KEY, "scanId": scan_id}
        )
        status = json.loads(response.text)["status"]
        logger.info(f"Spider scan status: {status}%")
        
        if status == "100":
            break
        time.sleep(5)
    
    logger.info("Spider scan completed")


def run_active_scan():
    """Run the ZAP active scan on the target URL."""
    logger.info(f"Running active scan on {TARGET_URL}...")
    
    # Start the active scan
    response = requests.get(
        f"{ZAP_API_URL}/ascan/action/scan",
        params={"apikey": ZAP_API_KEY, "url": TARGET_URL, "recurse": "true", "inScopeOnly": "false", "scanPolicyName": "", "method": "", "postData": ""}
    )
    
    # Get the scan ID
    scan_id = json.loads(response.text)["scan"]
    logger.info(f"Active scan started with ID: {scan_id}")
    
    # Poll the status until the scan is complete
    while True:
        response = requests.get(
            f"{ZAP_API_URL}/ascan/view/status",
            params={"apikey": ZAP_API_KEY, "scanId": scan_id}
        )
        status = json.loads(response.text)["status"]
        logger.info(f"Active scan status: {status}%")
        
        if status == "100":
            break
        time.sleep(10)
    
    logger.info("Active scan completed")


def generate_report():
    """Generate a report of the scan results."""
    logger.info("Generating report...")
    
    # Create report directory if it doesn't exist
    os.makedirs(REPORT_DIR, exist_ok=True)
    
    # Generate timestamp for the report filename
    timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    report_file = f"{REPORT_DIR}/zap-report-{timestamp}.{REPORT_FORMAT}"
    
    # Generate the report
    response = requests.get(
        f"{ZAP_API_URL}/core/action/generateReport",
        params={"apikey": ZAP_API_KEY, "title": "MelliGold Security Scan Report", "template": REPORT_FORMAT, "reportFileName": report_file}
    )
    
    logger.info(f"Report generated: {report_file}")
    
    return report_file


def get_scan_results():
    """Get and display the scan results."""
    logger.info("Getting scan results...")
    
    # Get alerts at the target URL
    response = requests.get(
        f"{ZAP_API_URL}/core/view/alerts",
        params={"apikey": ZAP_API_KEY, "baseurl": TARGET_URL}
    )
    
    alerts = json.loads(response.text)["alerts"]
    
    # Organize alerts by risk level
    risk_levels = {
        "High": [],
        "Medium": [],
        "Low": [],
        "Informational": []
    }
    
    for alert in alerts:
        risk = alert["risk"]
        risk_levels[risk].append(alert)
    
    # Display summary
    logger.info("=== SCAN RESULTS SUMMARY ===")
    for risk, items in risk_levels.items():
        logger.info(f"{risk} Risk Issues: {len(items)}")
    
    # Return alerts for further processing
    return alerts


def main():
    """Main function to run the security scan."""
    logger.info("=== Starting MelliGold Security Scan ===")
    
    try:
        # Start ZAP
        if not start_zap():
            return 1
        
        # Set up authentication
        context_name = setup_auth_context()
        
        # Run the spider scan
        run_spider_scan()
        
        # Run the active scan
        run_active_scan()
        
        # Get scan results
        alerts = get_scan_results()
        
        # Generate report
        report_file = generate_report()
        
        # Calculate exit code based on the presence of high/medium risks
        high_risks = sum(1 for alert in alerts if alert["risk"] == "High")
        medium_risks = sum(1 for alert in alerts if alert["risk"] == "Medium")
        
        if high_risks > 0:
            logger.error(f"Found {high_risks} high-risk vulnerabilities! See the report for details.")
            exit_code = 2
        elif medium_risks > 0:
            logger.warning(f"Found {medium_risks} medium-risk vulnerabilities. See the report for details.")
            exit_code = 1
        else:
            logger.info("No high or medium risk vulnerabilities found.")
            exit_code = 0
        
        logger.info(f"Scan completed. Report saved to {report_file}")
        
    except Exception as e:
        logger.error(f"An error occurred: {e}")
        exit_code = 3
    finally:
        # Stop ZAP
        stop_zap()
    
    logger.info("=== Security Scan Completed ===")
    return exit_code


if __name__ == "__main__":
    sys.exit(main()) 