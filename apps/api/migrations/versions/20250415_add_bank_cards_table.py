"""
Add bank_cards table for storing user payment methods.
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
import uuid

# revision identifiers, used by Alembic
revision = '20250415_bank_cards'
down_revision = '20250414_add_orders_tables'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'bank_cards',
        sa.Column('id', UUID(as_uuid=True), primary_key=True, default=uuid.uuid4),
        sa.Column('user_id', UUID(as_uuid=True), nullable=False, index=True),
        sa.Column('bank_name', sa.String(length=100), nullable=False),
        sa.Column('card_number', sa.String(length=16), nullable=False),
        sa.Column('card_holder', sa.String(length=255), nullable=False),
        sa.Column('expiry_date', sa.String(length=5), nullable=True),  # Format: MM/YY
        sa.Column('sheba', sa.String(length=26), nullable=True),
        sa.Column('is_default', sa.Boolean(), nullable=False, default=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), onupdate=sa.text('now()'), nullable=False),
    )
    
    # Add index for faster lookups
    op.create_index('idx_bank_cards_user_id', 'bank_cards', ['user_id'])
    op.create_index('idx_bank_cards_card_number', 'bank_cards', ['card_number'])


def downgrade():
    op.drop_index('idx_bank_cards_card_number')
    op.drop_index('idx_bank_cards_user_id')
    op.drop_table('bank_cards') 