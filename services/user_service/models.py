from sqlalchemy import Integer, String, LargeBinary
from sqlalchemy.orm import Mapped, mapped_column

from services.user_service.database import Base


class UserDB(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    username: Mapped[str] = mapped_column(
        String(100),
        unique=True,
        nullable=False,
    )

    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False,
    )

    password_hash: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    # Profile image stored directly in PostgreSQL
    profile_image: Mapped[bytes | None] = mapped_column(
        LargeBinary,
        nullable=True,
    )

    profile_image_type: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
    )