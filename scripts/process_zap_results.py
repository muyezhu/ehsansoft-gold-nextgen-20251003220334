#!/usr/bin/env python3
"""
Process ZAP scan results and generate a summary.

This script takes ZAP scan results in JSON format and generates:
1. A summary of issues by risk level
2. A detailed markdown report for review
3. Actionable tickets for fixing issues
"""
import os
import sys
import json
import argparse
from datetime import datetime
import logging

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

# Risk levels for ZAP alerts
RISK_LEVELS = ["High", "Medium", "Low", "Informational"]


def parse_args():
    """Parse command-line arguments."""
    parser = argparse.ArgumentParser(description="Process ZAP scan results")
    parser.add_argument(
        "input_file",
        help="JSON file containing ZAP scan results"
    )
    parser.add_argument(
        "-o", "--output-dir",
        default="output/security-reports",
        help="Directory to write summary and report files"
    )
    parser.add_argument(
        "--format",
        choices=["markdown", "text", "json"],
        default="markdown",
        help="Output format for the report (default: markdown)"
    )
    return parser.parse_args()


def read_alerts(input_file):
    """
    Read alerts from a ZAP scan results JSON file.
    
    Args:
        input_file: Path to JSON file with ZAP scan results
    
    Returns:
        dict: ZAP scan data including alerts
    """
    try:
        with open(input_file, "r") as f:
            data = json.load(f)
        
        if "alerts" not in data:
            logger.error("Invalid ZAP results file: 'alerts' field not found")
            return {"alerts": []}
        
        return data
    
    except (json.JSONDecodeError, IOError) as e:
        logger.error(f"Error reading ZAP results file: {e}")
        return {"alerts": []}


def categorize_alerts(alerts):
    """
    Categorize alerts by risk level.
    
    Args:
        alerts: List of ZAP alert objects
    
    Returns:
        dict: Alerts organized by risk level
    """
    categorized = {level: [] for level in RISK_LEVELS}
    
    for alert in alerts:
        risk = alert.get("risk", "Informational")
        if risk in categorized:
            categorized[risk].append(alert)
        else:
            categorized["Informational"].append(alert)
    
    return categorized


def generate_summary(categorized_alerts):
    """
    Generate a summary of alerts by risk level.
    
    Args:
        categorized_alerts: Dict of alerts by risk level
    
    Returns:
        str: Summary text
    """
    summary = ["ZAP Security Scan Summary", "=======================", ""]
    
    # Add count for each risk level
    for level in RISK_LEVELS:
        alerts = categorized_alerts.get(level, [])
        summary.append(f"{level} Risk Issues: {len(alerts)}")
    
    # Add detail for high and medium risks
    for level in ["High", "Medium"]:
        alerts = categorized_alerts.get(level, [])
        if alerts:
            summary.append("")
            summary.append(f"Top {level} Risk Issues:")
            summary.append("-" * 20)
            
            # Show top 5 issues of each type
            alert_types = {}
            for alert in alerts:
                name = alert.get("name", "Unknown")
                if name not in alert_types:
                    alert_types[name] = 0
                alert_types[name] += 1
            
            for name, count in alert_types.items():
                summary.append(f"- {name}: {count} instances")
    
    return "\n".join(summary)


def generate_markdown_report(data, categorized_alerts):
    """
    Generate a detailed markdown report from ZAP scan results.
    
    Args:
        data: Raw ZAP scan data
        categorized_alerts: Dict of alerts by risk level
    
    Returns:
        str: Markdown report
    """
    # Get scan metadata
    site = data.get("@generated", "Unknown site")
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    # Build the report
    report = [
        f"# ZAP Security Scan Report",
        f"",
        f"- **Site**: {site}",
        f"- **Date**: {timestamp}",
        f"",
        f"## Summary",
        f"",
    ]
    
    # Add summary counts
    for level in RISK_LEVELS:
        count = len(categorized_alerts.get(level, []))
        report.append(f"- **{level} Risk Issues**: {count}")
    
    # Add detailed sections for each risk level
    for level in RISK_LEVELS:
        alerts = categorized_alerts.get(level, [])
        if not alerts:
            continue
        
        report.append("")
        report.append(f"## {level} Risk Issues")
        report.append("")
        
        # Group alerts by name
        alert_groups = {}
        for alert in alerts:
            name = alert.get("name", "Unknown")
            if name not in alert_groups:
                alert_groups[name] = []
            alert_groups[name].append(alert)
        
        # Add a section for each alert type
        for name, group in alert_groups.items():
            report.append(f"### {name}")
            report.append("")
            
            # Use first alert for general information
            first_alert = group[0]
            
            # Add description and solution
            report.append(f"**Description**: {first_alert.get('description', 'No description available')}")
            report.append("")
            report.append(f"**Solution**: {first_alert.get('solution', 'No solution available')}")
            report.append("")
            
            # Add instances
            report.append(f"**Instances ({len(group)}):**")
            report.append("")
            
            # Limit to 10 instances to avoid huge reports
            for i, alert in enumerate(group[:10]):
                url = alert.get("url", "Unknown URL")
                param = alert.get("param", "")
                param_info = f" (Parameter: {param})" if param else ""
                
                report.append(f"{i+1}. {url}{param_info}")
            
            if len(group) > 10:
                report.append(f"... and {len(group) - 10} more instances")
            
            report.append("")
    
    return "\n".join(report)


def generate_tickets(categorized_alerts, output_dir):
    """
    Generate actionable tickets for security issues.
    
    Args:
        categorized_alerts: Dict of alerts by risk level
        output_dir: Directory to save ticket files
    """
    high_and_medium = categorized_alerts.get("High", []) + categorized_alerts.get("Medium", [])
    
    if not high_and_medium:
        return
    
    # Group by alert name
    alert_groups = {}
    for alert in high_and_medium:
        name = alert.get("name", "Unknown")
        if name not in alert_groups:
            alert_groups[name] = {
                "risk": alert.get("risk", "Unknown"),
                "description": alert.get("description", "No description"),
                "solution": alert.get("solution", "No solution provided"),
                "instances": []
            }
        
        alert_groups[name]["instances"].append({
            "url": alert.get("url", "Unknown URL"),
            "param": alert.get("param", ""),
            "evidence": alert.get("evidence", "")
        })
    
    # Create tickets directory
    tickets_dir = os.path.join(output_dir, "tickets")
    os.makedirs(tickets_dir, exist_ok=True)
    
    # Generate ticket files
    for name, info in alert_groups.items():
        filename = f"{info['risk'].lower()}-{name.lower().replace(' ', '-')}.md"
        filepath = os.path.join(tickets_dir, filename)
        
        with open(filepath, "w") as f:
            f.write(f"# Fix {info['risk']} Risk: {name}\n\n")
            f.write(f"## Description\n\n{info['description']}\n\n")
            f.write(f"## Solution\n\n{info['solution']}\n\n")
            f.write(f"## Affected URLs\n\n")
            
            for i, instance in enumerate(info["instances"][:5]):
                param_info = f" (Parameter: {instance['param']})" if instance['param'] else ""
                f.write(f"{i+1}. {instance['url']}{param_info}\n")
            
            if len(info["instances"]) > 5:
                f.write(f"... and {len(info['instances']) - 5} more instances\n")


def main():
    """Main function to process ZAP scan results."""
    args = parse_args()
    
    # Create output directory if it doesn't exist
    os.makedirs(args.output_dir, exist_ok=True)
    
    # Read alerts from file
    data = read_alerts(args.input_file)
    alerts = data.get("alerts", [])
    
    if not alerts:
        logger.warning("No alerts found in the input file")
    
    # Categorize alerts by risk level
    categorized_alerts = categorize_alerts(alerts)
    
    # Generate summary
    summary = generate_summary(categorized_alerts)
    summary_file = os.path.join(args.output_dir, "zap-summary.txt")
    with open(summary_file, "w") as f:
        f.write(summary)
    
    # Generate detailed report
    if args.format == "markdown":
        report = generate_markdown_report(data, categorized_alerts)
        report_file = os.path.join(args.output_dir, "zap-report.md")
    else:
        # Default to markdown for now
        report = generate_markdown_report(data, categorized_alerts)
        report_file = os.path.join(args.output_dir, "zap-report.md")
    
    with open(report_file, "w") as f:
        f.write(report)
    
    # Generate tickets for high and medium issues
    generate_tickets(categorized_alerts, args.output_dir)
    
    logger.info(f"Summary written to {summary_file}")
    logger.info(f"Report written to {report_file}")
    logger.info(f"Tickets generated in {os.path.join(args.output_dir, 'tickets')}")
    
    # Return code based on findings
    high_count = len(categorized_alerts.get("High", []))
    medium_count = len(categorized_alerts.get("Medium", []))
    
    if high_count > 0:
        return 2  # Critical issues
    elif medium_count > 0:
        return 1  # Warning
    else:
        return 0  # Success


if __name__ == "__main__":
    sys.exit(main()) 