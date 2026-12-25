"""create rate limits

Revision ID: 313124378d2b
Revises: cfde117be259
Create Date: 2026-12-24 13:58:47.779536

"""

from collections.abc import Sequence

import sqlalchemy as sa
import sqlmodel.sql.sqltypes
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "313124378d2b"
down_revision: str | Sequence[str] | None = "cfde117be259"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "rate_limits",
        sa.Column("key", sqlmodel.sql.sqltypes.AutoString(), nullable=False),
        sa.Column("restored_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("key", name=op.f("pk_rate_limits")),
    )
    op.create_index(
        op.f("ix_rate_limits_restored_at"), "rate_limits", ["restored_at"], unique=False
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_rate_limits_restored_at"), table_name="rate_limits")
    op.drop_table("rate_limits")
