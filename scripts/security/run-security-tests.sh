#!/bin/bash
# Comprehensive Security Testing Script for MelliGold NextGen
# This script automates security testing using OWASP ZAP, Trivy, and other tools
# It should be run in a secure environment, not in production

set -e  # Exit on error

# Configuration
APP_URL=${1:-"http://localhost:3000"}  # Default to localhost if not specified
API_URL=${2:-"http://localhost:8000"}  # Default API URL
REPORT_DIR="./security-reports"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
ZAP_OPTIONS="-config api.disablekey=true"

# Ensure report directory exists
mkdir -p "$REPORT_DIR"
mkdir -p "$REPORT_DIR/zap"
mkdir -p "$REPORT_DIR/trivy"
mkdir -p "$REPORT_DIR/dependency-check"

echo "🔒 Starting comprehensive security tests for MelliGold NextGen"
echo "Frontend URL: $APP_URL"
echo "API URL: $API_URL"
echo "Report directory: $REPORT_DIR"
echo "Timestamp: $TIMESTAMP"

# Check if required tools are installed
check_tool() {
    if ! command -v "$1" &> /dev/null; then
        echo "❌ $1 is not installed. Please install it before running this script."
        exit 1
    fi
}

check_tool "docker"
echo "✅ Docker is installed"

# Step 1: Dependency scanning using Trivy
echo "🔍 Scanning dependencies for vulnerabilities using Trivy..."
docker run --rm \
    -v "$(pwd):/app" \
    -v "$REPORT_DIR/trivy:/reports" \
    aquasec/trivy:latest \
    filesystem --format json --output "/reports/deps-scan-$TIMESTAMP.json" /app

echo "✅ Dependency scanning completed"

# Step 2: OWASP ZAP automated scan
echo "🔍 Running OWASP ZAP automated scan against $APP_URL..."
docker run --rm \
    -v "$REPORT_DIR/zap:/zap/wrk" \
    -t owasp/zap2docker-stable:latest \
    zap-baseline.py -t "$APP_URL" -g gen.conf \
    -r "zap-report-$TIMESTAMP.html" \
    -I \
    -d \
    $ZAP_OPTIONS

echo "✅ ZAP baseline scan completed"

# Step 3: Run API security scan
echo "🔍 Running API security scan against $API_URL..."
docker run --rm \
    -v "$REPORT_DIR/zap:/zap/wrk" \
    -t owasp/zap2docker-stable:latest \
    zap-api-scan.py -t "$API_URL/api/openapi.json" -f openapi \
    -r "api-scan-report-$TIMESTAMP.html" \
    -d \
    $ZAP_OPTIONS

echo "✅ API security scan completed"

# Step 4: Run OWASP dependency check for more detailed Java/JS dependency analysis
echo "🔍 Running OWASP Dependency Check..."
docker run --rm \
    -v "$(pwd):/src" \
    -v "$REPORT_DIR/dependency-check:/report" \
    owasp/dependency-check:latest \
    --scan /src \
    --format "ALL" \
    --project "MelliGold NextGen" \
    --out "/report/dependency-check-$TIMESTAMP"

echo "✅ Dependency Check completed"

# Step 5: Rate limiting test
echo "🔍 Testing rate limiting on critical endpoints..."
rate_limit_test() {
    endpoint=$1
    requests=$2
    
    echo "Testing $endpoint with $requests requests..."
    output=$(ab -n $requests -c 10 -H "Content-Type: application/json" "$API_URL$endpoint" 2>&1)
    
    # Check if we got 429 responses (rate limiting working)
    if echo "$output" | grep -q "429"; then
        echo "✅ Rate limiting working correctly on $endpoint"
    else
        echo "❌ Rate limiting may not be working on $endpoint"
    fi
}

# Test rate limiting on key endpoints
rate_limit_test "/api/v1/auth/login" 20
rate_limit_test "/api/v1/withdraw" 15

# Step 6: JWT security analysis
echo "🔍 Analyzing JWT configuration..."

# Test 1: Check for alg:none vulnerability
jwt_none_test() {
    echo "Testing JWT 'alg:none' vulnerability..."
    curl -s -X POST "$API_URL/api/v1/auth/verify-token" \
         -H "Content-Type: application/json" \
         -d '{"token": "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ."}' \
         -o "$REPORT_DIR/jwt-none-test-$TIMESTAMP.json"
    
    # If response doesn't contain error about invalid algorithm, that's bad
    if ! grep -q "invalid algorithm" "$REPORT_DIR/jwt-none-test-$TIMESTAMP.json"; then
        echo "❌ JWT 'alg:none' vulnerability may exist"
    else
        echo "✅ JWT 'alg:none' vulnerability not detected"
    fi
}

jwt_none_test

# Step 7: Check for secure headers
echo "🔍 Checking for secure HTTP headers..."

check_headers() {
    url=$1
    output_file="$REPORT_DIR/headers-$TIMESTAMP.txt"
    
    curl -s -I "$url" > "$output_file"
    
    # Check for important security headers
    headers_to_check=(
        "Content-Security-Policy"
        "X-Content-Type-Options"
        "X-Frame-Options"
        "Strict-Transport-Security"
        "X-XSS-Protection"
        "Referrer-Policy"
    )
    
    missing_headers=0
    for header in "${headers_to_check[@]}"; do
        if ! grep -q "$header" "$output_file"; then
            echo "❌ Missing security header: $header"
            missing_headers=$((missing_headers + 1))
        else
            echo "✅ Security header found: $header"
        fi
    done
    
    if [ $missing_headers -eq 0 ]; then
        echo "✅ All required security headers are present"
    else
        echo "❌ $missing_headers security headers are missing"
    fi
}

check_headers "$APP_URL"

# Step 8: Check for sensitive data in HTML source
echo "🔍 Checking for sensitive data in HTML source..."

check_sensitive_data() {
    url=$1
    output_file="$REPORT_DIR/source-$TIMESTAMP.html"
    
    curl -s "$url" > "$output_file"
    
    patterns=(
        "API_KEY"
        "SECRET"
        "PASSWORD"
        "PRIVATE_KEY"
        "TOKEN"
    )
    
    found_sensitive=0
    for pattern in "${patterns[@]}"; do
        if grep -q "$pattern" "$output_file"; then
            echo "❌ Potentially sensitive data found: $pattern"
            grep -n "$pattern" "$output_file" | head -5  # Show first 5 matches
            found_sensitive=$((found_sensitive + 1))
        fi
    done
    
    if [ $found_sensitive -eq 0 ]; then
        echo "✅ No obvious sensitive data found in HTML source"
    else
        echo "❌ $found_sensitive types of sensitive data patterns found"
    fi
}

check_sensitive_data "$APP_URL"

# Step 9: Summarize findings
echo "🔍 Generating security report summary..."

# Count issues by severity
high_issues=$(grep -r "High" "$REPORT_DIR" | wc -l)
medium_issues=$(grep -r "Medium" "$REPORT_DIR" | wc -l)
low_issues=$(grep -r "Low" "$REPORT_DIR" | wc -l)

cat > "$REPORT_DIR/summary-$TIMESTAMP.txt" << EOF
# Security Scan Summary for MelliGold NextGen
Date: $(date)

## Issues by Severity
- High: $high_issues
- Medium: $medium_issues
- Low: $low_issues

## Scans Performed
- OWASP ZAP Baseline Scan
- OWASP ZAP API Scan
- Trivy Dependency Scan
- OWASP Dependency Check
- Rate Limiting Tests
- JWT Security Tests
- HTTP Security Headers Check
- Sensitive Data Exposure Check

## Report Locations
- ZAP Reports: $REPORT_DIR/zap/
- Trivy Reports: $REPORT_DIR/trivy/
- Dependency Check Reports: $REPORT_DIR/dependency-check/

## Next Steps
1. Review all findings, especially High severity issues
2. Create tickets for remediation
3. Fix identified vulnerabilities
4. Re-run scans to verify fixes
EOF

echo "🎉 Security testing completed! Summary report available at $REPORT_DIR/summary-$TIMESTAMP.txt"
echo "Please review the reports and address any identified issues." 