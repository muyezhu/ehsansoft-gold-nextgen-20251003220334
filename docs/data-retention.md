# Data Retention Policy

## Overview

MelliGold NextGen implements a comprehensive data retention system that automatically purges outdated data according to configurable policies. This system ensures compliance with data protection regulations and reduces the risk of storing unnecessary sensitive information.

## Key Components

1. **Data Retention Policies**: Define how long different types of data should be kept
2. **Automatic Purging**: Nightly jobs that clean up data that exceeds retention periods
3. **Legal Hold**: Mechanism to prevent deletion of data that may be needed for legal purposes
4. **Audit Logs**: Complete audit trail of all deletion operations

## How It Works

The data retention system works as follows:

1. **Policy Definition**: Administrators define retention policies that specify how long certain types of data should be kept
2. **Data Tracking**: The system tracks the creation and last activity dates of data
3. **Scheduling**: Data exceeding retention periods is scheduled for deletion
4. **Approval**: For sensitive data, deletion may require approval
5. **Purging**: Nightly cron job executes the actual deletions
6. **Logging**: All deletions are logged for audit purposes

## Retention Periods

| Data Type | Default Retention Period | Approval Required | Legal Basis |
|-----------|--------------------------|-------------------|-------------|
| User Personal Data | 5 years after last activity | Yes | GDPR Art. 5(1)(e) |
| Transaction Records | 7 years | No | Financial regulations |
| KYC Documents | 5 years | Yes | AML regulations |
| Session Data | 30 days | No | Security best practice |
| Audit Logs | 3 years | Yes | Compliance requirements |
| Communications | 1 year | No | Internal policy |
| Analytics Data | 90 days (anonymized after) | No | Internal policy |
| System Logs | 90 days | No | Security best practice |

## Configuration

Retention policies can be managed through the admin API endpoints:

```
GET    /api/v1/admin/data-retention/policies
POST   /api/v1/admin/data-retention/policies
GET    /api/v1/admin/data-retention/policies/{policy_id}
PUT    /api/v1/admin/data-retention/policies/{policy_id}
DELETE /api/v1/admin/data-retention/policies/{policy_id}
```

## Running the Purge Process

The purge process runs automatically as a scheduled cron job, but it can also be triggered manually through the admin API:

```
POST /api/v1/admin/data-retention/run-purge
```

You can also run the purge job manually from the command line:

```bash
# Run the purge job
python apps/api/app/scripts/purge_old_data.py

# Dry run (simulation, doesn't actually delete data)
python apps/api/app/scripts/purge_old_data.py --dry-run

# Process specific entity types
python apps/api/app/scripts/purge_old_data.py --entity-types user_data transaction

# Limit batch size
python apps/api/app/scripts/purge_old_data.py --batch-size 50
```

## Legal Hold

When data is subject to legal proceedings or investigations, it can be placed on legal hold to prevent deletion:

```
POST /api/v1/admin/data-retention/tracking/{tracking_id}/legal-hold
```

## Monitoring and Audit

All deletion activities are logged in the `data_deletion_logs` table. You can view the logs through the API:

```
GET /api/v1/admin/data-retention/deletion-logs
```

## Best Practices

1. **Regular Review**: Review retention policies quarterly to ensure compliance with changing regulations
2. **Automatic Tracking**: Use the tracking API to automatically track new entities as they are created
3. **Test Before Production**: Always test new policies in a staging environment before applying to production
4. **Gradual Implementation**: When implementing new policies, start with non-sensitive data first
5. **Document Exceptions**: Clearly document any exceptions to standard retention periods

## Related Documents

- [Security Policy](security-policy.md)
- [GDPR Compliance](gdpr-compliance.md)
- [Audit Logging](audit-logging.md) 