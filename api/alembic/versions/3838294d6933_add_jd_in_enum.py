"""add jd in enum

Revision ID: 3838294d6933
Revises: f4a9c2e7d1b6
Create Date: 2026-12-17 15:41:21.270408
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '3838294d6933'
down_revision: Union[str, None] = 'f4a9c2e7d1b6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        "ALTER TABLE products MODIFY platform "
        "ENUM('douyin','taobao','tmall','pinduoduo','jd','tiktok_shop','amazon','other') NOT NULL"
    )
    op.execute(
        "ALTER TABLE competitors MODIFY platform "
        "ENUM('douyin','taobao','tmall','pinduoduo','jd','tiktok_shop','amazon','other') NOT NULL"
    )


def downgrade() -> None:
    op.execute(
        "ALTER TABLE products MODIFY platform "
        "ENUM('douyin','taobao','tmall','pinduoduo','tiktok_shop','amazon','other') NOT NULL"
    )
    op.execute(
        "ALTER TABLE competitors MODIFY platform "
        "ENUM('douyin','taobao','tmall','pinduoduo','tiktok_shop','amazon','other') NOT NULL"
    )

