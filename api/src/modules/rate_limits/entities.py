from datetime import datetime

from sqlalchemy import DateTime
from sqlmodel import Field, SQLModel


class RateLimit(SQLModel, table=True):
    """How much of a limit somebody has used. No row means none of it."""

    __tablename__ = "rate_limits"

    # A keyed hash of the limit and of who it is for, so no address can be read here.
    key: str = Field(primary_key=True)
    # When all the uses are back, if there are no more until then.
    restored_at: datetime = Field(sa_type=DateTime(timezone=True), index=True)
