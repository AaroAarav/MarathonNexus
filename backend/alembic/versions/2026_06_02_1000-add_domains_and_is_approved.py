"""add domains and is_approved

Revision ID: add_domains_is_approved
Revises: d798f10008bd
Create Date: 2026-06-02 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'add_domains_is_approved'
down_revision = 'd798f10008bd'
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.add_column('users', sa.Column('is_approved', sa.Boolean(), server_default='false', nullable=False))
    op.add_column('users', sa.Column('domains', postgresql.JSONB(astext_type=sa.Text()), nullable=True))

def downgrade() -> None:
    op.drop_column('users', 'domains')
    op.drop_column('users', 'is_approved')
