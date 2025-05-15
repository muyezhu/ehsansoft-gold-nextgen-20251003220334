"""Add materialized views for admin dashboard

Revision ID: 20250620_add_admin_dashboard_materialized_views
Revises: 20250615_convert_user_id_to_integer
Create Date: 2025-06-20 10:00:00.000000

This migration creates materialized views to optimize the admin dashboard queries.
"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '20250620_add_admin_dashboard_materialized_views'
down_revision = '20250615_convert_user_id_to_integer'
branch_labels = None
depends_on = None


def upgrade():
    # Create extension for refreshing materialized views concurrently
    op.execute('CREATE EXTENSION IF NOT EXISTS pg_stat_statements;')
    
    # Create materialized view for user statistics
    op.execute("""
    CREATE MATERIALIZED VIEW IF NOT EXISTS admin_user_stats AS
    SELECT
        COUNT(*) AS total_users,
        SUM(CASE WHEN "lastLoginAt" > NOW() - INTERVAL '24 hours' THEN 1 ELSE 0 END) AS active_users_24h,
        SUM(CASE WHEN "createdAt" > NOW() - INTERVAL '24 hours' THEN 1 ELSE 0 END) AS new_users_24h,
        SUM(CASE WHEN "role" = 'ADMIN' THEN 1 ELSE 0 END) AS admin_count
    FROM "users";
    
    CREATE UNIQUE INDEX IF NOT EXISTS admin_user_stats_idx ON admin_user_stats ((1));
    """)
    
    # Create materialized view for transaction statistics
    op.execute("""
    CREATE MATERIALIZED VIEW IF NOT EXISTS admin_transaction_stats AS
    SELECT
        -- Volume by transaction type last 24 hours
        SUM(CASE 
            WHEN "transactionType" = 'ORDER_SETTLEMENT' 
            AND "status" = 'COMPLETED' 
            AND "createdAt" > NOW() - INTERVAL '24 hours' 
            THEN "amount" ELSE 0 END
        ) AS trading_volume_24h,
        
        -- Total completed transactions last 24 hours
        COUNT(CASE 
            WHEN "status" = 'COMPLETED' 
            AND "createdAt" > NOW() - INTERVAL '24 hours' 
            THEN 1 ELSE NULL END
        ) AS completed_transactions_24h,
        
        -- Failed deposits last 24 hours
        COUNT(CASE 
            WHEN "transactionType" = 'DEPOSIT' 
            AND "status" = 'FAILED' 
            AND "createdAt" > NOW() - INTERVAL '24 hours' 
            THEN 1 ELSE NULL END
        ) AS failed_deposits_24h,
        
        -- Revenue from fees today
        SUM(CASE 
            WHEN "transactionType" = 'FEE' 
            AND "status" = 'COMPLETED' 
            AND "createdAt" > NOW()::DATE 
            THEN "amount" ELSE 0 END
        ) AS revenue_today,
        
        -- Count large withdrawals (potential risk indicator)
        COUNT(CASE 
            WHEN "transactionType" = 'WITHDRAWAL' 
            AND "amount" > 1000000000 -- 1 billion (in smallest currency unit)
            AND "createdAt" > NOW() - INTERVAL '24 hours' 
            THEN 1 ELSE NULL END
        ) AS large_withdrawals_24h
    FROM "transactions";
    
    CREATE UNIQUE INDEX IF NOT EXISTS admin_transaction_stats_idx ON admin_transaction_stats ((1));
    """)
    
    # Create materialized view for KYC statistics
    op.execute("""
    CREATE MATERIALIZED VIEW IF NOT EXISTS admin_kyc_stats AS
    SELECT
        COUNT(CASE WHEN "status" = 'PENDING' THEN 1 ELSE NULL END) AS pending_kyc_count,
        COUNT(CASE WHEN "status" = 'APPROVED' THEN 1 ELSE NULL END) AS approved_kyc_count,
        COUNT(CASE WHEN "status" = 'REJECTED' THEN 1 ELSE NULL END) AS rejected_kyc_count,
        COUNT(CASE 
            WHEN "status" = 'PENDING' 
            AND "createdAt" < NOW() - INTERVAL '48 hours' 
            THEN 1 ELSE NULL END
        ) AS stale_kyc_count
    FROM "kyc_verifications";
    
    CREATE UNIQUE INDEX IF NOT EXISTS admin_kyc_stats_idx ON admin_kyc_stats ((1));
    """)
    
    # Create materialized view for order statistics
    op.execute("""
    CREATE MATERIALIZED VIEW IF NOT EXISTS admin_order_stats AS
    SELECT
        COUNT(*) AS total_orders,
        COUNT(CASE WHEN "status" = 'PENDING' THEN 1 ELSE NULL END) AS pending_orders,
        COUNT(CASE WHEN "status" = 'COMPLETED' THEN 1 ELSE NULL END) AS completed_orders,
        COUNT(CASE WHEN "status" = 'FAILED' THEN 1 ELSE NULL END) AS failed_orders,
        COUNT(CASE 
            WHEN "createdAt" > NOW() - INTERVAL '24 hours' 
            THEN 1 ELSE NULL END
        ) AS orders_24h,
        AVG(CASE 
            WHEN "status" = 'COMPLETED' 
            THEN "total_amount" ELSE NULL END
        ) AS avg_order_amount
    FROM "orders";
    
    CREATE UNIQUE INDEX IF NOT EXISTS admin_order_stats_idx ON admin_order_stats ((1));
    """)
    
    # Create a function to refresh all materialized views
    op.execute("""
    CREATE OR REPLACE FUNCTION refresh_admin_materialized_views() RETURNS void AS $$
    BEGIN
        REFRESH MATERIALIZED VIEW CONCURRENTLY admin_user_stats;
        REFRESH MATERIALIZED VIEW CONCURRENTLY admin_transaction_stats;
        REFRESH MATERIALIZED VIEW CONCURRENTLY admin_kyc_stats;
        REFRESH MATERIALIZED VIEW CONCURRENTLY admin_order_stats;
    END;
    $$ LANGUAGE plpgsql;
    """)
    
    # Create a trigger to refresh the views when relevant tables are updated
    # This is commented out as it may be too expensive - consider using a scheduled job instead
    """
    op.execute('''
    CREATE OR REPLACE FUNCTION trigger_refresh_admin_views() RETURNS trigger AS $$
    BEGIN
        PERFORM pg_notify('refresh_admin_views', '');
        RETURN NULL;
    END;
    $$ LANGUAGE plpgsql;
    
    CREATE TRIGGER refresh_admin_views_users
    AFTER INSERT OR UPDATE OR DELETE ON users
    FOR EACH STATEMENT EXECUTE FUNCTION trigger_refresh_admin_views();
    
    CREATE TRIGGER refresh_admin_views_transactions
    AFTER INSERT OR UPDATE OR DELETE ON transactions
    FOR EACH STATEMENT EXECUTE FUNCTION trigger_refresh_admin_views();
    
    CREATE TRIGGER refresh_admin_views_kyc
    AFTER INSERT OR UPDATE OR DELETE ON kyc_verifications
    FOR EACH STATEMENT EXECUTE FUNCTION trigger_refresh_admin_views();
    
    CREATE TRIGGER refresh_admin_views_orders
    AFTER INSERT OR UPDATE OR DELETE ON orders
    FOR EACH STATEMENT EXECUTE FUNCTION trigger_refresh_admin_views();
    ''')
    """
    
    # Schedule a job to refresh the views every 5 minutes
    # Note: This needs to be set up in a scheduler like pg_cron outside of this migration


def downgrade():
    # Drop materialized views
    op.execute('DROP MATERIALIZED VIEW IF EXISTS admin_user_stats;')
    op.execute('DROP MATERIALIZED VIEW IF EXISTS admin_transaction_stats;')
    op.execute('DROP MATERIALIZED VIEW IF EXISTS admin_kyc_stats;')
    op.execute('DROP MATERIALIZED VIEW IF EXISTS admin_order_stats;')
    
    # Drop function
    op.execute('DROP FUNCTION IF EXISTS refresh_admin_materialized_views();')
    
    # Uncomment if you created the triggers
    """
    op.execute('DROP TRIGGER IF EXISTS refresh_admin_views_users ON users;')
    op.execute('DROP TRIGGER IF EXISTS refresh_admin_views_transactions ON transactions;')
    op.execute('DROP TRIGGER IF EXISTS refresh_admin_views_kyc ON kyc_verifications;')
    op.execute('DROP TRIGGER IF EXISTS refresh_admin_views_orders ON orders;')
    op.execute('DROP FUNCTION IF EXISTS trigger_refresh_admin_views();')
    """ 