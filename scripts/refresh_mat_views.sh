#!/bin/bash
#
# Refresh Materialized Views Script
#
# This script refreshes all materialized views concurrently and monitors the duration.
# It should be scheduled to run during off-peak hours via cron.
#
# Suggested crontab: 0 2 * * * /path/to/scripts/refresh_mat_views.sh >> /var/log/melligold/mat_views_refresh.log 2>&1
#

set -e

# Configuration
DB_NAME=${DB_NAME:-"gold-nextgen"}
DB_USER=${DB_USER:-"postgres"}
DB_HOST=${DB_HOST:-"localhost"}
DB_PORT=${DB_PORT:-"5432"}
TIMEOUT=${TIMEOUT:-"600"}  # Maximum allowed refresh time in seconds (10 minutes)
LOG_DIR=${LOG_DIR:-"/var/log/melligold"}
PROMETHEUS_TEXTFILE_DIR=${PROMETHEUS_TEXTFILE_DIR:-"/var/lib/prometheus/node-exporter"}
MAX_REFRESH_DURATION=${MAX_REFRESH_DURATION:-60}  # Alert if refresh takes longer than 60 seconds
MAX_CONCURRENT_REFRESHES=${MAX_CONCURRENT_REFRESHES:-5}  # Limit concurrent refreshes to avoid overloading DB

# Ensure log directory exists
mkdir -p "$LOG_DIR"

# Start timestamp
echo "=== Starting materialized view refresh at $(date) ==="
START_TIME=$(date +%s)

# Log function
log() {
    echo "[$(date +"%Y-%m-%d %H:%M:%S")] $1"
}

# Function to refresh a materialized view with timeout monitoring
refresh_view() {
    local view_name="$1"
    log "Refreshing view: $view_name"
    
    local view_start_time=$(date +%s)
    
    # Run the refresh with timeout
    if timeout $TIMEOUT psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "REFRESH MATERIALIZED VIEW CONCURRENTLY $view_name;"; then
        local view_end_time=$(date +%s)
        local duration=$((view_end_time - view_start_time))
        
        # Record the duration for this view
        echo "$view_name $duration" >> "$TMP_DURATIONS_FILE"
        
        if [ "$duration" -gt "$MAX_REFRESH_DURATION" ]; then
            log "WARNING: Refresh for $view_name took $duration seconds (> $MAX_REFRESH_DURATION)"
        else
            log "Refreshed $view_name successfully in $duration seconds"
        fi
        
        return 0
    else
        local exit_code=$?
        log "ERROR: Failed to refresh $view_name within $TIMEOUT seconds, exit code: $exit_code"
        return 1
    fi
}

# Function to check if materialized view has a unique index
# (required for concurrent refresh)
check_view_has_unique_index() {
    local view_name="$1"
    local has_index=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -c "
    SELECT COUNT(*) FROM pg_indexes i 
    JOIN pg_class c ON i.indexrelid = c.oid 
    WHERE i.tablename = '$view_name' 
      AND c.relkind = 'i' 
      AND EXISTS (
        SELECT 1 FROM pg_index 
        WHERE indexrelid = c.oid 
          AND indisunique = true
      );
    ")
    
    if [ "$has_index" -eq 0 ]; then
        log "WARNING: View $view_name does not have a unique index, concurrent refresh may not work"
        return 1
    fi
    
    return 0
}

# Function to check if any active locks are waiting on materialized views
check_locks() {
    log "Checking for locks on materialized views..."
    local lock_count=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -c "
    SELECT COUNT(*) FROM pg_locks l
    JOIN pg_class c ON l.relation = c.oid
    JOIN pg_stat_activity a ON l.pid = a.pid
    WHERE c.relkind = 'm' AND a.wait_event_type IS NOT NULL;
    ")
    
    if [ "$lock_count" -gt 0 ]; then
        log "WARNING: $lock_count lock(s) detected on materialized views"
        
        # Show details on the locks
        log "Lock details:"
        psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "
        SELECT c.relname as view_name, 
               a.query, 
               now() - a.query_start as query_duration,
               a.wait_event_type, 
               a.wait_event
        FROM pg_locks l
        JOIN pg_class c ON l.relation = c.oid
        JOIN pg_stat_activity a ON l.pid = a.pid
        WHERE c.relkind = 'm' AND a.wait_event_type IS NOT NULL
        ORDER BY query_duration DESC;
        "
        
        return 1
    else
        log "No locks detected on materialized views"
        return 0
    fi
}

# Function to monitor query activity during refresh
monitor_queries() {
    log "Checking for long-running queries..."
    psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "
    SELECT pid, age(clock_timestamp(), query_start) as duration, query
    FROM pg_stat_activity
    WHERE state != 'idle'
      AND query NOT LIKE '%pg_stat_activity%'
      AND age(clock_timestamp(), query_start) > '5 seconds'::interval
    ORDER BY duration DESC
    LIMIT 5;
    "
}

# Create a temporary file to hold durations
TMP_DURATIONS_FILE=$(mktemp)

# Get list of materialized views
log "Getting list of materialized views..."
VIEWS=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -c "
SELECT matviewname FROM pg_matviews ORDER BY matviewname;
")

# Check view dependencies - refresh large tables with no dependencies first
log "Analyzing materialized view dependencies..."
DEPENDENCY_ORDER=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -c "
WITH RECURSIVE view_dependencies AS (
  SELECT m.matviewname,
         0 AS level,
         pg_relation_size(m.matviewname::regclass) AS size
  FROM pg_matviews m
  WHERE NOT EXISTS (
    SELECT 1
    FROM pg_depend d
    JOIN pg_rewrite r ON r.oid = d.objid
    JOIN pg_class c ON c.oid = r.ev_class
    JOIN pg_matviews mv ON mv.matviewname = c.relname
    WHERE d.refobjid = m.matviewname::regclass
      AND d.deptype = 'n'
  )
  UNION ALL
  SELECT m.matviewname,
         d.level + 1,
         pg_relation_size(m.matviewname::regclass) AS size
  FROM pg_matviews m
  JOIN pg_depend pd ON pd.refobjid = m.matviewname::regclass
  JOIN pg_rewrite r ON r.oid = pd.objid
  JOIN pg_class c ON c.oid = r.ev_class
  JOIN pg_matviews mv ON mv.matviewname = c.relname
  JOIN view_dependencies d ON d.matviewname = mv.matviewname
  WHERE pd.deptype = 'n'
)
SELECT matviewname
FROM view_dependencies
ORDER BY level, size DESC;
")

# Check if admin refresh function exists and use it if available
if psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -c "SELECT COUNT(*) FROM pg_proc WHERE proname = 'refresh_admin_materialized_views';" | grep -q '1'; then
    log "Using refresh_admin_materialized_views() function"
    refresh_view "FUNCTION refresh_admin_materialized_views()"
    FUNCTION_USED=true
else
    # Otherwise refresh each view individually
    FUNCTION_USED=false
    SUCCESS=true
    
    # Use dependency order if available
    if [ -n "$DEPENDENCY_ORDER" ]; then
        ORDERED_VIEWS="$DEPENDENCY_ORDER"
    else
        ORDERED_VIEWS="$VIEWS"
    fi
    
    # Process views in parallel with a limited number of concurrent refreshes
    COUNT=0
    for VIEW in $ORDERED_VIEWS; do
        # Skip if empty
        if [ -z "$VIEW" ]; then
            continue
        fi
        
        # Trim whitespace
        VIEW=$(echo "$VIEW" | xargs)
        
        # Verify the view has a unique index for concurrent refresh
        check_view_has_unique_index "$VIEW"
        
        # Start refresh in background, but limit concurrent processes
        (refresh_view "$VIEW" || echo "$VIEW FAILED" >> "$TMP_DURATIONS_FILE") &
        
        # Increment counter
        COUNT=$((COUNT + 1))
        
        # If we've reached max concurrent refreshes, wait for one to finish
        if [ $COUNT -ge $MAX_CONCURRENT_REFRESHES ]; then
            wait -n  # Wait for any child process to exit
            COUNT=$((COUNT - 1))
            
            # Check for locks after each batch
            check_locks
            
            # Monitor for any long-running queries
            monitor_queries
        fi
    done
    
    # Wait for all remaining background processes to finish
    wait
    
    # Check if any views failed
    if grep -q "FAILED" "$TMP_DURATIONS_FILE"; then
        log "ERROR: The following views failed to refresh:"
        grep "FAILED" "$TMP_DURATIONS_FILE" | cut -d' ' -f1
        SUCCESS=false
    fi
fi

# Check for locks after refresh
check_locks

# Calculate total duration
END_TIME=$(date +%s)
DURATION=$((END_TIME - START_TIME))

log "Total refresh duration: $DURATION seconds"

# Calculate performance metrics
if [ -f "$TMP_DURATIONS_FILE" ]; then
    # Identify slow views
    log "Views that took longest to refresh:"
    sort -k2 -nr "$TMP_DURATIONS_FILE" | grep -v "FAILED" | head -5 | while read view duration; do
        if [ -n "$view" ] && [ -n "$duration" ]; then
            log "  $view: $duration seconds"
        fi
    done
    
    # Calculate average duration
    if grep -v "FAILED" "$TMP_DURATIONS_FILE" | wc -l | grep -q "0"; then
        AVG_DURATION=0
    else
        AVG_DURATION=$(grep -v "FAILED" "$TMP_DURATIONS_FILE" | awk '{sum+=$2} END {print sum/NR}')
        log "Average refresh duration: $AVG_DURATION seconds"
    fi
fi

# Check if duration is acceptable
if [ $DURATION -gt $MAX_REFRESH_DURATION ]; then
    log "WARNING: Total refresh took longer than $MAX_REFRESH_DURATION seconds"
fi

# Export metrics for Prometheus if directory exists
if [ -d "$PROMETHEUS_TEXTFILE_DIR" ]; then
    cat > "$PROMETHEUS_TEXTFILE_DIR/materialized_view_refresh.prom" << EOF
# HELP melligold_materialized_view_refresh_duration_seconds Time taken to refresh materialized views
# TYPE melligold_materialized_view_refresh_duration_seconds gauge
melligold_materialized_view_refresh_duration_seconds $DURATION
# HELP melligold_materialized_view_refresh_timestamp_seconds Timestamp of last materialized view refresh
# TYPE melligold_materialized_view_refresh_timestamp_seconds gauge
melligold_materialized_view_refresh_timestamp_seconds $END_TIME
# HELP melligold_materialized_view_refresh_success Whether the materialized view refresh was successful
# TYPE melligold_materialized_view_refresh_success gauge
melligold_materialized_view_refresh_success $([[ "$SUCCESS" == true ]] && echo 1 || echo 0)
EOF

    # Add individual view durations
    if [ -f "$TMP_DURATIONS_FILE" ]; then
        echo "# HELP melligold_materialized_view_individual_refresh_duration_seconds Time taken to refresh each materialized view" >> "$PROMETHEUS_TEXTFILE_DIR/materialized_view_refresh.prom"
        echo "# TYPE melligold_materialized_view_individual_refresh_duration_seconds gauge" >> "$PROMETHEUS_TEXTFILE_DIR/materialized_view_refresh.prom"
        
        grep -v "FAILED" "$TMP_DURATIONS_FILE" | while read view duration; do
            if [ -n "$view" ] && [ -n "$duration" ]; then
                echo "melligold_materialized_view_individual_refresh_duration_seconds{view=\"$view\"} $duration" >> "$PROMETHEUS_TEXTFILE_DIR/materialized_view_refresh.prom"
            fi
        done
    fi
    
    log "Exported metrics to $PROMETHEUS_TEXTFILE_DIR/materialized_view_refresh.prom"
fi

# Clean up temporary file
rm -f "$TMP_DURATIONS_FILE"

echo "=== Completed materialized view refresh at $(date) ==="

# Exit with error if any view failed to refresh
if [ "$SUCCESS" = false ]; then
    exit 1
fi

exit 0 