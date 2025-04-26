#!/bin/bash
set -e

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
  echo -e "${YELLOW}Docker is not running. Please start Docker and try again.${NC}"
  exit 1
fi

# Print header
echo -e "${GREEN}====================================${NC}"
echo -e "${GREEN}Starting Melligold Monitoring Stack${NC}"
echo -e "${GREEN}====================================${NC}"

# Create necessary directories
mkdir -p prometheus/rules
mkdir -p alertmanager
mkdir -p grafana/provisioning/datasources
mkdir -p grafana/provisioning/dashboards
mkdir -p grafana/dashboards

# Start the monitoring stack
echo -e "${YELLOW}Starting the monitoring stack...${NC}"
docker-compose -f docker-compose.monitoring.yml up -d

# Wait for Prometheus and Grafana to start
echo -e "${YELLOW}Waiting for services to start up...${NC}"
sleep 5

# Check if Prometheus is running
if ! curl -s http://localhost:9090/-/healthy > /dev/null; then
  echo -e "${YELLOW}Waiting for Prometheus to start...${NC}"
  sleep 10
fi

if curl -s http://localhost:9090/-/healthy > /dev/null; then
  echo -e "${GREEN}Prometheus is running at http://localhost:9090${NC}"
else
  echo -e "${YELLOW}Prometheus may not be fully started yet. Check http://localhost:9090${NC}"
fi

# Check if Grafana is running
if curl -s http://localhost:3001/api/health > /dev/null; then
  echo -e "${GREEN}Grafana is running at http://localhost:3001${NC}"
  echo -e "${GREEN}Login with admin/admin (you will be prompted to change the password)${NC}"
else
  echo -e "${YELLOW}Grafana may not be fully started yet. Check http://localhost:3001${NC}"
  echo -e "${YELLOW}Login with admin/admin when it's available${NC}"
fi

# Check if Alertmanager is running
if curl -s http://localhost:9093/-/healthy > /dev/null; then
  echo -e "${GREEN}Alertmanager is running at http://localhost:9093${NC}"
else
  echo -e "${YELLOW}Alertmanager may not be fully started yet. Check http://localhost:9093${NC}"
fi

echo -e "${GREEN}====================================${NC}"
echo -e "${GREEN}Monitoring stack started!${NC}"
echo -e "${GREEN}====================================${NC}" 