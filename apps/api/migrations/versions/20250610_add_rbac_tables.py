"""Add RBAC tables for role-based access control

Revision ID: 20250610_add_rbac_tables
Revises: 20250516_add_check_constraint
Create Date: 2025-06-10 10:00:00.000000

This migration adds:
1. roles table - stores role definitions with permissions
2. user_roles table - associates users with roles
3. Default system roles (admin, manager, customer)
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.sql import table, column
from sqlalchemy.dialects.postgresql import ARRAY


# revision identifiers, used by Alembic
revision = '20250610_add_rbac_tables'
down_revision = '20250516_add_check_constraint'
branch_labels = None
depends_on = None


def upgrade():
    # Create roles table
    op.create_table(
        'roles',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('permissions', ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('is_system_role', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id')
    )
    
    # Create indexes on roles table
    op.create_index(op.f('ix_roles_id'), 'roles', ['id'], unique=False)
    op.create_index(op.f('ix_roles_name'), 'roles', ['name'], unique=True)
    
    # Create user_roles table
    op.create_table(
        'user_roles',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('role_id', sa.Integer(), nullable=False),
        sa.Column('assigned_by', sa.Integer(), nullable=True),
        sa.Column('assigned_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['assigned_by'], ['users.id'], ),
        sa.ForeignKeyConstraint(['role_id'], ['roles.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    
    # Create indexes on user_roles table
    op.create_index(op.f('ix_user_roles_id'), 'user_roles', ['id'], unique=False)
    op.create_index(op.f('ix_user_roles_role_id'), 'user_roles', ['role_id'], unique=False)
    op.create_index(op.f('ix_user_roles_user_id'), 'user_roles', ['user_id'], unique=False)
    
    # Create composite index for user_id + role_id to prevent duplicates
    op.create_index(op.f('ix_user_roles_user_id_role_id'), 'user_roles', ['user_id', 'role_id'], unique=True)
    
    # Create default roles
    roles = table(
        'roles',
        column('id', sa.Integer),
        column('name', sa.String),
        column('description', sa.Text),
        column('permissions', ARRAY(sa.String)),
        column('is_system_role', sa.Boolean)
    )
    
    # Insert default system roles
    op.bulk_insert(
        roles,
        [
            # Admin role with all permissions
            {
                'name': 'admin',
                'description': 'Administrator with full system access',
                'permissions': [
                    # User Management
                    'view_users', 'create_user', 'edit_user', 'delete_user',
                    # Role Management
                    'view_roles', 'create_role', 'edit_role', 'delete_role', 'assign_role',
                    # Order Management
                    'view_orders', 'create_order', 'edit_order', 'cancel_order', 'view_all_orders',
                    # Wallet Management
                    'view_wallet', 'deposit_funds', 'withdraw_funds', 'transfer_funds',
                    # Transaction Management
                    'view_transactions', 'view_all_transactions',
                    # KYC Management
                    'view_kyc', 'approve_kyc', 'reject_kyc',
                    # Content Management
                    'view_content', 'create_content', 'edit_content', 'delete_content', 'publish_content',
                    # Admin Dashboard
                    'view_admin_dashboard', 'view_metrics', 'view_system_logs', 'manage_settings',
                    # Price Management
                    'view_prices', 'edit_prices',
                    # Audit
                    'view_audit_logs'
                ],
                'is_system_role': True
            },
            # Manager role with limited administrative access
            {
                'name': 'manager',
                'description': 'Manager with access to customer management and order processing',
                'permissions': [
                    # User Management
                    'view_users',
                    # Order Management
                    'view_orders', 'edit_order', 'cancel_order', 'view_all_orders',
                    # Transaction Management
                    'view_transactions', 'view_all_transactions',
                    # KYC Management
                    'view_kyc', 'approve_kyc', 'reject_kyc',
                    # Admin Dashboard
                    'view_admin_dashboard', 'view_metrics',
                    # View prices
                    'view_prices'
                ],
                'is_system_role': True
            },
            # Customer role with basic user permissions
            {
                'name': 'customer',
                'description': 'Regular customer with basic access to the platform',
                'permissions': [
                    # Order Management
                    'view_orders', 'create_order', 'cancel_order',
                    # Wallet Management
                    'view_wallet', 'deposit_funds', 'withdraw_funds',
                    # Transaction Management
                    'view_transactions',
                    # KYC Management
                    'view_kyc',
                    # Content Management
                    'view_content',
                    # View prices
                    'view_prices'
                ],
                'is_system_role': True
            }
        ]
    )


def downgrade():
    # Remove tables in reverse order
    op.drop_index(op.f('ix_user_roles_user_id_role_id'), table_name='user_roles')
    op.drop_index(op.f('ix_user_roles_user_id'), table_name='user_roles')
    op.drop_index(op.f('ix_user_roles_role_id'), table_name='user_roles')
    op.drop_index(op.f('ix_user_roles_id'), table_name='user_roles')
    op.drop_table('user_roles')
    op.drop_index(op.f('ix_roles_name'), table_name='roles')
    op.drop_index(op.f('ix_roles_id'), table_name='roles')
    op.drop_table('roles') 