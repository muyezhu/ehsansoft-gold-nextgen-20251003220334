# MelliGold Monitoring System

This guide explains how to use the monitoring system for the MelliGold platform.

## Architecture

The monitoring system consists of the following components:

1. **Prometheus** - Time-series database that collects and stores metrics
2. **AlertManager** - Handles alerts sent by Prometheus
3. **Node Exporter** - Collects system-level metrics
4. **Grafana** - Visualization and dashboarding

The system monitors both infrastructure (CPU, memory, disk) and application-specific metrics (API requests, transactions, user activities).

## Getting Started

### Starting the Monitoring Stack

```bash
# From the project root
./scripts/start-monitoring.sh
```

This will start all the monitoring components using Docker Compose.

### Accessing the Interfaces

- **Prometheus**: http://localhost:9090
- **AlertManager**: http://localhost:9093
- **Grafana**: http://localhost:3100 (default credentials: admin/admin)

## Available Dashboards

### System Metrics Dashboard

Shows system-level metrics:
- CPU usage
- Memory usage
- API request durations
- Trading transaction rates

### Application Metrics Dashboard

Shows application-specific metrics:
- HTTP requests by route
- HTTP status codes
- Trading transactions by type and status
- User signups
- Active users
- API endpoint usage distribution

## Alerts

The system includes several pre-configured alerts:

- **HighRequestLatency**: Triggers if the 90th percentile of HTTP request duration exceeds 1 second for 10 minutes.
- **APIEndpointDown**: Triggers if the API endpoint is down for more than 5 minutes.
- **HighMemoryUsage**: Triggers if memory usage exceeds 85% for 5 minutes.
- **HighCPULoad**: Triggers if CPU load exceeds 80% for 5 minutes.

Alerts are sent to Slack through configured webhook URLs (needs to be updated with your actual Slack webhook URL).

## Adding Custom Metrics

You can add custom metrics in the application code using the metrics API:

```typescript
import { httpRequestCounter, httpRequestDuration } from './app/api/metrics/route';

// Increment counter
httpRequestCounter.inc({ method, route, status_code });

// Record duration
httpRequestDuration.observe({ method, route, status_code }, duration);
```

For Python applications:

```python
from prometheus_client import Counter, Histogram

# Define metrics
request_counter = Counter('api_requests_total', 'Total count of API requests', ['method', 'endpoint'])
request_latency = Histogram('api_request_duration_seconds', 'API request latency', ['method', 'endpoint'])

# Use metrics
request_counter.labels(method='GET', endpoint='/api/data').inc()
with request_latency.labels(method='GET', endpoint='/api/data').time():
    # Process request
    pass
```

## Extending the Monitoring System

### Adding New Dashboards

1. Create a new JSON file in `grafana/dashboards/`
2. Add it to the Grafana provisioning system

### Adding New Alerts

1. Add your alert rules to `alert_rules.yml`
2. Restart the monitoring stack

### Configuring Notification Channels

1. Update the `alertmanager.yml` file with your notification channels
2. For Slack, update the webhook URL in the configuration

## Troubleshooting

- **Metrics not showing up**: Check that the application is exposing metrics at the `/api/metrics` endpoint.
- **Alerts not firing**: Verify alert configurations in `alert_rules.yml`.
- **Grafana dashboards not loading**: Check that Prometheus is properly configured as a data source.

## Additional Resources

- [Prometheus Documentation](https://prometheus.io/docs/introduction/overview/)
- [Grafana Documentation](https://grafana.com/docs/grafana/latest/)
- [AlertManager Documentation](https://prometheus.io/docs/alerting/latest/alertmanager/) 