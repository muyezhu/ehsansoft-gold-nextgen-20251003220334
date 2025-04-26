#!/bin/bash
set -e

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Print header with timestamp
echo -e "${GREEN}====================================${NC}"
echo -e "${GREEN}Melligold Security Scan${NC}"
echo -e "${GREEN}Started at: $(date)${NC}"
echo -e "${GREEN}====================================${NC}"

# Create reports directory if it doesn't exist
mkdir -p docker/security/reports

# Build the application image
echo -e "${YELLOW}Building web application image...${NC}"
docker build -t melligold-web:latest -f apps/web/Dockerfile .

# Run the security scan
echo -e "${YELLOW}Starting security scans...${NC}"
cd docker/security
docker-compose up --build

# Generate a summary of the findings
echo -e "${YELLOW}Generating security report summary...${NC}"

# Check if ZAP report exists
if [ -f "reports/zap-report.html" ]; then
  ZAP_ALERTS=$(grep -o "Total of [0-9]* alerts" reports/zap-report.html | cut -d' ' -f3)
  echo -e "${GREEN}ZAP Security Scan:${NC} Found $ZAP_ALERTS alerts"
else
  echo -e "${RED}ZAP Security Scan:${NC} Report not found"
fi

# Check if Trivy report exists
if [ -f "reports/trivy-results.json" ]; then
  TRIVY_CRITICAL=$(grep -o "\"Severity\":\"CRITICAL\"" reports/trivy-results.json | wc -l)
  TRIVY_HIGH=$(grep -o "\"Severity\":\"HIGH\"" reports/trivy-results.json | wc -l)
  echo -e "${GREEN}Trivy Vulnerability Scan:${NC} Found $TRIVY_CRITICAL CRITICAL and $TRIVY_HIGH HIGH vulnerabilities"
else
  echo -e "${RED}Trivy Vulnerability Scan:${NC} Report not found"
fi

# Clean up containers but keep the reports
echo -e "${YELLOW}Cleaning up containers...${NC}"
docker-compose down

# Final message
echo -e "${GREEN}====================================${NC}"
echo -e "${GREEN}Security scan completed at: $(date)${NC}"
echo -e "${GREEN}Reports available in docker/security/reports/${NC}"
echo -e "${GREEN}====================================${NC}" 