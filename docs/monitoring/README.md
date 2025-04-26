# Monitoring System for Melligold NextGen

This document explains how to use the monitoring system for Melligold NextGen, which consists of Prometheus for metrics collection and Grafana for visualization.

## Overview

The monitoring system consists of several components:

1. **Prometheus**: Collects and stores metrics from applications and infrastructure
2. **Grafana**: Visualizes metrics in dashboards
3. **Alertmanager**: Manages alerts and notifications
4. **Node Exporter**: Collects system metrics (CPU, memory, disk, etc.)
5. **cAdvisor**: Collects container metrics

## Getting Started

### Starting the Monitoring Stack

To start the monitoring stack, run:

```bash
chmod +x ./scripts/start-monitoring.sh
./scripts/start-monitoring.sh
```

This will start all monitoring components in Docker containers.

### Accessing the Dashboards

Once the monitoring stack is running, you can access the following UIs:

- **Prometheus**: [http://localhost:9090](http://localhost:9090)
- **Grafana**: [http://localhost:3001](http://localhost:3001) (login with admin/admin)
- **Alertmanager**: [http://localhost:9093](http://localhost:9093)

### Default Dashboards

The following dashboards are available by default in Grafana:

1. **Melligold API Dashboard**: Overview of API metrics, including:
   - HTTP request rates and latencies
   - User counts
   - Order metrics
   - Database connection metrics
   - Price update rates

2. **Melligold Web Dashboard**: Overview of web application metrics, including:
   - Page views
   - Active users
   - HTTP request rates and latencies
   - System resource usage

## Metrics

### API Metrics

The API application exports the following metrics:

- `http_requests_total`: Total number of HTTP requests
- `http_request_duration_seconds`: HTTP request latency
- `http_requests_in_progress`: Number of in-progress HTTP requests
- `orders_total`: Total number of orders
- `wallet_operations_total`: Total number of wallet operations
- `user_count`: Number of users
- `price_updates_total`: Total number of price updates
- `db_pool_size`: Database connection pool size
- `db_connections_in_use`: Database connections in use
- `db_connection_latency_seconds`: Database connection latency

### Web Metrics

The web application exports the following metrics:

- `nextjs_http_requests_total`: Total number of HTTP requests
- `nextjs_http_request_duration_seconds`: HTTP request latency
- `nextjs_page_views_total`: Total number of page views
- `nextjs_active_users`: Number of active users

## Alerting

Alerts are configured in Prometheus and managed by Alertmanager. When an alert is triggered, Alertmanager will send notifications to the configured channels (Slack by default).

### Alert Rules

The following alert rules are configured:

1. **HighRequestLatency**: Triggers when the 95th percentile of request latency exceeds 1 second
2. **APIEndpointDown**: Triggers when the API endpoint is down
3. **HighMemoryUsage**: Triggers when memory usage exceeds 85%
4. **HighCPULoad**: Triggers when CPU load exceeds 80%

### Notification Channels

Alerts are sent to the following Slack channels:

- `#monitoring`: All alerts
- `#alerts-critical`: Critical alerts
- `#alerts-warnings`: Warning alerts

## Adding Custom Metrics

### Adding Metrics to the API

To add custom metrics to the API, modify `apps/api/app/middleware/metrics.py`:

```python
# Define a new metric
NEW_METRIC = Counter(
    "new_metric_name",
    "Description of the metric",
    ["label1", "label2"],
    registry=REGISTRY
)

# Use the metric in your code
NEW_METRIC.labels(label1="value1", label2="value2").inc()
```

### Adding Metrics to the Web Application

To add custom metrics to the web application, modify `apps/web/src/app/api/metrics/route.ts`:

```typescript
// Define a new metric
const newMetric = new Counter({
  name: 'nextjs_new_metric_name',
  help: 'Description of the metric',
  labelNames: ['label1', 'label2'],
  registers: [register],
});

// Use the metric in your code
newMetric.inc({ label1: 'value1', label2: 'value2' });
```

## Creating Custom Dashboards

To create a custom dashboard in Grafana:

1. Log in to Grafana
2. Click "Create" and select "Dashboard"
3. Add panels to the dashboard
4. Configure the panels to use Prometheus as the data source
5. Enter PromQL queries to visualize your metrics
6. Save the dashboard

## Troubleshooting

### Checking Prometheus Targets

To check if Prometheus is successfully scraping metrics from all targets:

1. Open Prometheus UI: [http://localhost:9090](http://localhost:9090)
2. Go to Status > Targets
3. Check if all targets are "UP"

### Checking Logs

To check logs for any component:

```bash
# Prometheus logs
docker logs prometheus

# Grafana logs
docker logs grafana

# Alertmanager logs
docker logs alertmanager
```

### Common Issues

1. **No metrics showing in Grafana**: Check if Prometheus targets are up and metrics are being collected
2. **Alertmanager not sending notifications**: Check Alertmanager logs and verify Slack webhook URLs
3. **Dashboard shows "No data"**: Verify that the query is correct and that metrics are being collected

## References

- [Prometheus Documentation](https://prometheus.io/docs/)
- [Grafana Documentation](https://grafana.com/docs/)
- [Alertmanager Documentation](https://prometheus.io/docs/alerting/latest/alertmanager/)
- [PromQL Query Language](https://prometheus.io/docs/prometheus/latest/querying/basics/) 