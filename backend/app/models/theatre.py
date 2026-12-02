"""City, Theatre, TheatreManager, Screen, ScreenSeat, Show, and ShowSeatPrice ORM models."""

from datetime import datetime, timezone
from enum import Enum
from typing import List

from sqlalchemy import (
    Boolean,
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


class SeatCategory(str, Enum):
    REGULAR = "regular"
    PREMIUM = "premium"
    EXECUTIVE = "executive"
    RECLINER = "recliner"
    VIP = "vip"


class ShowStatus(str, Enum):
    SCHEDULED = "scheduled"
    CANCELLED = "cancelled"
    COMPLETED = "completed"


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class City(Base):
    __tablename__ = "cities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)
    state: Mapped[str] = mapped_column(String(80), nullable=False)
    timezone: Mapped[str] = mapped_column(String(64), default="Asia/Kolkata", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    theatres: Mapped[List["Theatre"]] = relationship("Theatre", back_populates="city")


class Theatre(Base):
    __tablename__ = "theatres"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(180), nullable=False, index=True)
    city_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("cities.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    area: Mapped[str] = mapped_column(String(120), nullable=False)
    address: Mapped[str] = mapped_column(Text, nullable=False)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    contact_phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    facilities: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    city: Mapped["City"] = relationship("City", back_populates="theatres")
    screens: Mapped[List["Screen"]] = relationship(
        "Screen", back_populates="theatre", cascade="all, delete-orphan"
    )
    manager_links: Mapped[List["TheatreManager"]] = relationship(
        "TheatreManager", back_populates="theatre", cascade="all, delete-orphan"
    )
    shows: Mapped[List["Show"]] = relationship("Show", back_populates="theatre")


class TheatreManager(Base):
    __tablename__ = "theatre_managers"
    __table_args__ = (UniqueConstraint("theatre_id", "user_id", name="uq_theatre_manager"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    theatre_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("theatres.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    assigned_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    theatre: Mapped["Theatre"] = relationship("Theatre", back_populates="manager_links")


class Screen(Base):
    __tablename__ = "screens"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    theatre_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("theatres.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    seating_capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    row_count: Mapped[int] = mapped_column(Integer, default=8, nullable=False)
    seats_per_row: Mapped[int] = mapped_column(Integer, default=12, nullable=False)
    # SeatVision auditorium geometry (meters)
    screen_width: Mapped[float] = mapped_column(Float, default=14.0, nullable=False)
    screen_height: Mapped[float] = mapped_column(Float, default=6.2, nullable=False)
    auditorium_depth: Mapped[float] = mapped_column(Float, default=18.0, nullable=False)
    screen_distance: Mapped[float] = mapped_column(Float, default=5.0, nullable=False)
    row_spacing: Mapped[float] = mapped_column(Float, default=1.35, nullable=False)
    seat_spacing: Mapped[float] = mapped_column(Float, default=0.85, nullable=False)
    row_elevation: Mapped[float] = mapped_column(Float, default=0.35, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    theatre: Mapped["Theatre"] = relationship("Theatre", back_populates="screens")
    seats: Mapped[List["ScreenSeat"]] = relationship(
        "ScreenSeat",
        back_populates="screen",
        cascade="all, delete-orphan",
        order_by="ScreenSeat.row_label, ScreenSeat.seat_number",
    )
    shows: Mapped[List["Show"]] = relationship("Show", back_populates="screen")


class ScreenSeat(Base):
    __tablename__ = "screen_seats"
    __table_args__ = (UniqueConstraint("screen_id", "seat_code", name="uq_screen_seat_code"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    screen_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("screens.id", ondelete="CASCADE"), nullable=False, index=True
    )
    row_label: Mapped[str] = mapped_column(String(8), nullable=False)
    seat_number: Mapped[int] = mapped_column(Integer, nullable=False)
    seat_code: Mapped[str] = mapped_column(String(16), nullable=False)
    category: Mapped[str] = mapped_column(String(32), default=SeatCategory.REGULAR.value, nullable=False)
    is_aisle_after: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_blocked: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_wheelchair_accessible: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    # SeatVision 3D coordinates
    pos_x: Mapped[float] = mapped_column(Float, nullable=False)
    pos_y: Mapped[float] = mapped_column(Float, nullable=False)
    pos_z: Mapped[float] = mapped_column(Float, nullable=False)
    yaw_angle: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)

    screen: Mapped["Screen"] = relationship("Screen", back_populates="seats")


class Show(Base):
    __tablename__ = "shows"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    movie_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("movies.id", ondelete="CASCADE"), nullable=False, index=True
    )
    theatre_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("theatres.id", ondelete="CASCADE"), nullable=False, index=True
    )
    screen_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("screens.id", ondelete="CASCADE"), nullable=False, index=True
    )
    start_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    end_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    language: Mapped[str] = mapped_column(String(50), nullable=False)
    format: Mapped[str] = mapped_column(String(32), default="2D", nullable=False)
    status: Mapped[str] = mapped_column(
        String(32), default=ShowStatus.SCHEDULED.value, nullable=False, index=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    movie: Mapped["Movie"] = relationship("Movie")
    theatre: Mapped["Theatre"] = relationship("Theatre", back_populates="shows")
    screen: Mapped["Screen"] = relationship("Screen", back_populates="shows")
    seat_prices: Mapped[List["ShowSeatPrice"]] = relationship(
        "ShowSeatPrice", back_populates="show", cascade="all, delete-orphan"
    )


class ShowSeatPrice(Base):
    __tablename__ = "show_seat_prices"
    __table_args__ = (UniqueConstraint("show_id", "category", name="uq_show_category_price"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    show_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("shows.id", ondelete="CASCADE"), nullable=False, index=True
    )
    category: Mapped[str] = mapped_column(String(32), nullable=False)
    price: Mapped[float] = mapped_column(Float, nullable=False)

    show: Mapped["Show"] = relationship("Show", back_populates="seat_prices")
