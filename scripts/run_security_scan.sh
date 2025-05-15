#!/bin/bash
# Security scanning script for MelliGold NextGen
# This script simplifies running ZAP security scans on the application

set -e

# Default values
TARGET_URL=${TARGET_URL:-"http://localhost:3000"}
AUTH_USERNAME=${AUTH_USERNAME:-"admin@example.com"}
AUTH_PASSWORD=${AUTH_PASSWORD:-"password"}
REPORT_FORMAT=${REPORT_FORMAT:-"html"}
REPORT_DIR=${REPORT_DIR:-"output/security-reports"}
ZAP_API_KEY=${ZAP_API_KEY:-"melligold-zap-api-key"}
ZAP_PORT=${ZAP_PORT:-"8080"}
ZAP_HOST=${ZAP_HOST:-"localhost"}

# Create output directory
mkdir -p "$REPORT_DIR"

# Help function
show_help() {
    echo "MelliGold Security Scan"
    echo ""
    echo "Usage: $0 [options]"
    echo ""
    echo "Options:"
    echo "  -h, --help                Show this help message"
    echo "  -t, --target <url>        Target URL to scan (default: $TARGET_URL)"
    echo "  -u, --username <email>    Username for authentication (default: $AUTH_USERNAME)"
    echo "  -p, --password <pwd>      Password for authentication (default: $AUTH_PASSWORD)"
    echo "  -f, --format <format>     Report format: html, xml, json, md (default: $REPORT_FORMAT)"
    echo "  -o, --output <dir>        Output directory (default: $REPORT_DIR)"
    echo "  -z, --zap-start           Start ZAP container before scanning"
    echo "  -s, --zap-stop            Stop ZAP container after scanning"
    echo "  -d, --docker-compose      Use docker-compose to start/stop ZAP"
    echo "  -v, --verbose             Enable verbose output"
    echo ""
    echo "Examples:"
    echo "  $0 -t https://staging.example.com -u admin@example.com -p securepass -f html -z -s"
    echo "  $0 -d -v"
    echo ""
}

# Parse command-line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        -h|--help)
            show_help
            exit 0
            ;;
        -t|--target)
            TARGET_URL="$2"
            shift 2
            ;;
        -u|--username)
            AUTH_USERNAME="$2"
            shift 2
            ;;
        -p|--password)
            AUTH_PASSWORD="$2"
            shift 2
            ;;
        -f|--format)
            REPORT_FORMAT="$2"
            shift 2
            ;;
        -o|--output)
            REPORT_DIR="$2"
            shift 2
            ;;
        -z|--zap-start)
            START_ZAP=1
            shift
            ;;
        -s|--zap-stop)
            STOP_ZAP=1
            shift
            ;;
        -d|--docker-compose)
            USE_DOCKER_COMPOSE=1
            START_ZAP=1
            STOP_ZAP=1
            shift
            ;;
        -v|--verbose)
            VERBOSE=1
            shift
            ;;
        *)
            echo "Unknown option: $1"
            show_help
            exit 1
            ;;
    esac
done

# Function to check if ZAP is running
check_zap_running() {
    if curl -s "http://$ZAP_HOST:$ZAP_PORT/JSON/core/view/version" -d "apikey=$ZAP_API_KEY" > /dev/null 2>&1; then
        return 0
    else
        return 1
    fi
}

# Start ZAP if requested
if [[ -n "$START_ZAP" ]]; then
    echo "Starting ZAP..."
    
    # Check if ZAP is already running
    if check_zap_running; then
        echo "ZAP is already running."
    else
        if [[ -n "$USE_DOCKER_COMPOSE" ]]; then
            # Use docker-compose
            docker-compose -f docker/security/docker-compose.zap.yml up -d
            echo "Waiting for ZAP to start..."
            # Wait for ZAP to initialize
            max_retries=10
            retry_interval=5
            for i in $(seq 1 $max_retries); do
                if check_zap_running; then
                    echo "ZAP is now running."
                    break
                else
                    echo "Waiting for ZAP to start (attempt $i/$max_retries)..."
                    sleep $retry_interval
                fi
            done
        else
            # Use docker directly
            docker run -d --name melligold-zap \
                -p "$ZAP_PORT:$ZAP_PORT" \
                -e "ZAP_API_KEY=$ZAP_API_KEY" \
                owasp/zap2docker-stable zap.sh \
                -daemon -port "$ZAP_PORT" -host 0.0.0.0 -config "api.key=$ZAP_API_KEY"
            
            echo "Waiting for ZAP to start..."
            # Wait for ZAP to initialize
            max_retries=10
            retry_interval=5
            for i in $(seq 1 $max_retries); do
                if check_zap_running; then
                    echo "ZAP is now running."
                    break
                else
                    echo "Waiting for ZAP to start (attempt $i/$max_retries)..."
                    sleep $retry_interval
                fi
            done
        fi
    fi
fi

# Run the security scan
echo "Running security scan against $TARGET_URL"
export TARGET_URL AUTH_USERNAME AUTH_PASSWORD REPORT_FORMAT REPORT_DIR ZAP_API_KEY ZAP_PORT ZAP_HOST

if [[ -n "$VERBOSE" ]]; then
    python3 scripts/security_scan.py
else
    python3 scripts/security_scan.py > "$REPORT_DIR/scan.log" 2>&1
    echo "Scan log written to $REPORT_DIR/scan.log"
fi

# Process the results
LATEST_REPORT=$(find "$REPORT_DIR" -name "zap-report-*.json" -type f -printf "%T+ %p\n" | sort -r | head -n 1 | cut -d' ' -f2-)

if [[ -n "$LATEST_REPORT" ]]; then
    echo "Processing scan results from $LATEST_REPORT"
    python3 scripts/process_zap_results.py "$LATEST_REPORT" -o "$REPORT_DIR"
else
    echo "No JSON report found to process. Check the scan log for errors."
fi

# Stop ZAP if requested
if [[ -n "$STOP_ZAP" ]]; then
    echo "Stopping ZAP..."
    if [[ -n "$USE_DOCKER_COMPOSE" ]]; then
        docker-compose -f docker/security/docker-compose.zap.yml down
    else
        docker stop melligold-zap > /dev/null 2>&1 || true
        docker rm melligold-zap > /dev/null 2>&1 || true
    fi
    echo "ZAP has been stopped."
fi

# Display summary
echo ""
echo "==== Security Scan Complete ===="
echo "Target: $TARGET_URL"
echo "Reports saved to: $REPORT_DIR"

# Check for high-risk issues
if [[ -f "$REPORT_DIR/zap-summary.txt" ]]; then
    high_risks=$(grep "High Risk Issues:" "$REPORT_DIR/zap-summary.txt" | cut -d':' -f2 | tr -d ' ')
    medium_risks=$(grep "Medium Risk Issues:" "$REPORT_DIR/zap-summary.txt" | cut -d':' -f2 | tr -d ' ')
    
    echo ""
    echo "Summary:"
    cat "$REPORT_DIR/zap-summary.txt"
    
    if [[ "$high_risks" -gt 0 ]]; then
        echo ""
        echo "⚠️  CRITICAL: Found $high_risks high-risk vulnerabilities!"
        echo "   Review the report and fix these issues immediately."
        exit 2
    elif [[ "$medium_risks" -gt 0 ]]; then
        echo ""
        echo "⚠️  WARNING: Found $medium_risks medium-risk vulnerabilities."
        echo "   Review the report and address these issues soon."
        exit 1
    else
        echo ""
        echo "✅ SUCCESS: No high or medium risk vulnerabilities found."
        exit 0
    fi
else
    echo ""
    echo "⚠️  WARNING: Could not find summary file. Check the scan log for errors."
    exit 1
fi 