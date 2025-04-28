"""
Update field lengths for encryption
Revision ID: 03_update_fields_for_encryption
Revises: 02_enable_pgcrypto_extension
Create Date: 2023-06-15 12:00:00
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic
revision = '03_update_fields_for_encryption'
down_revision = '02_enable_pgcrypto_extension'
branch_labels = None
depends_on = None


def upgrade():
    # Update field lengths in bank_cards table to accommodate encrypted data
    op.alter_column('bank_cards', 'card_number',
               existing_type=sa.VARCHAR(length=16),
               type_=sa.VARCHAR(length=255),
               existing_nullable=False)
    
    op.alter_column('bank_cards', 'expiry_date',
               existing_type=sa.VARCHAR(length=5),
               type_=sa.VARCHAR(length=255),
               existing_nullable=True)
    
    op.alter_column('bank_cards', 'sheba',
               existing_type=sa.VARCHAR(length=26),
               type_=sa.VARCHAR(length=255),
               existing_nullable=True)
    
    # Add new encrypted fields to kyc_verifications table
    op.add_column('kyc_verifications',
        sa.Column('national_id', sa.VARCHAR(length=255), nullable=True)
    )
    
    op.add_column('kyc_verifications',
        sa.Column('address', sa.VARCHAR(length=255), nullable=True)
    )
    
    op.add_column('kyc_verifications',
        sa.Column('phone', sa.VARCHAR(length=255), nullable=True)
    )


def downgrade():
    # Revert field lengths in bank_cards table
    op.alter_column('bank_cards', 'card_number',
               existing_type=sa.VARCHAR(length=255),
               type_=sa.VARCHAR(length=16),
               existing_nullable=False)
    
    op.alter_column('bank_cards', 'expiry_date',
               existing_type=sa.VARCHAR(length=255),
               type_=sa.VARCHAR(length=5),
               existing_nullable=True)
    
    op.alter_column('bank_cards', 'sheba',
               existing_type=sa.VARCHAR(length=255),
               type_=sa.VARCHAR(length=26),
               existing_nullable=True)
    
    # Remove new fields from kyc_verifications table
    op.drop_column('kyc_verifications', 'national_id')
    op.drop_column('kyc_verifications', 'address')
    op.drop_column('kyc_verifications', 'phone') 