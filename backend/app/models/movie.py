"""Movie, Genre, MovieGenre, and MovieCast ORM models."""

from datetime import date, datetime, timezone
from enum import Enum
from typing import List

from sqlalchemy import (
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base


class MovieStatus(str, Enum):
    NOW_SHOWING = "now_showing"
    COMING_SOON = "coming_soon"
    ARCHIVED = "archived"


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class Genre(Base):
    __tablename__ = "genres"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)

    movie_links: Mapped[List["MovieGenre"]] = relationship(
        "MovieGenre", back_populates="genre", cascade="all, delete-orphan"
    )


class Movie(Base):
    __tablename__ = "movies"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    synopsis: Mapped[str] = mapped_column(Text, nullable=False)
    poster_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    backdrop_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    trailer_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    release_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    certification: Mapped[str] = mapped_column(String(16), default="UA", nullable=False)
    original_language: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    available_languages: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    director: Mapped[str] = mapped_column(String(150), nullable=False)
    rating: Mapped[float | None] = mapped_column(Float, nullable=True)
    popularity_score: Mapped[int] = mapped_column(Integer, default=50, nullable=False, index=True)
    status: Mapped[str] = mapped_column(
        String(32), default=MovieStatus.NOW_SHOWING.value, nullable=False, index=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    genre_links: Mapped[List["MovieGenre"]] = relationship(
        "MovieGenre", back_populates="movie", cascade="all, delete-orphan"
    )
    cast_members: Mapped[List["MovieCast"]] = relationship(
        "MovieCast",
        back_populates="movie",
        cascade="all, delete-orphan",
        order_by="MovieCast.display_order",
    )


class MovieGenre(Base):
    __tablename__ = "movie_genres"
    __table_args__ = (UniqueConstraint("movie_id", "genre_id", name="uq_movie_genre"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    movie_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("movies.id", ondelete="CASCADE"), nullable=False, index=True
    )
    genre_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("genres.id", ondelete="CASCADE"), nullable=False, index=True
    )

    movie: Mapped["Movie"] = relationship("Movie", back_populates="genre_links")
    genre: Mapped["Genre"] = relationship("Genre", back_populates="movie_links")


class MovieCast(Base):
    __tablename__ = "movie_cast"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    movie_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("movies.id", ondelete="CASCADE"), nullable=False, index=True
    )
    actor_name: Mapped[str] = mapped_column(String(150), nullable=False)
    character_name: Mapped[str | None] = mapped_column(String(150), nullable=True)
    role_type: Mapped[str] = mapped_column(String(50), default="Cast", nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    movie: Mapped["Movie"] = relationship("Movie", back_populates="cast_members")
