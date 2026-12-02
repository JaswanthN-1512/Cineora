"""Pydantic schemas for Theatre Manager operations."""

from datetime import datetime
from typing import Dict, List, Optional

from pydantic import BaseModel, Field


class CreateScreenRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    row_count: int = Field(default=8, ge=2, le=18)
    seats_per_row: int = Field(default=12, ge=4, le=24)
    screen_width: float = Field(default=14.0, gt=2.0, le=40.0)
    screen_height: float = Field(default=6.2, gt=1.5, le=20.0)
    auditorium_depth: float = Field(default=18.0, gt=5.0, le=50.0)
    screen_distance: float = Field(default=5.0, gt=1.5, le=15.0)
    row_spacing: float = Field(default=1.35, gt=0.7, le=3.0)
    seat_spacing: float = Field(default=0.85, gt=0.5, le=2.0)
    row_elevation: float = Field(default=0.35, ge=0.0, le=1.5)


class UpdateSeatLayoutRequest(BaseModel):
    row_count: int = Field(..., ge=2, le=18)
    seats_per_row: int = Field(..., ge=4, le=24)
    screen_width: float = Field(default=14.0, gt=2.0, le=40.0)
    screen_height: float = Field(default=6.2, gt=1.5, le=20.0)
    row_elevation: float = Field(default=0.35, ge=0.0, le=1.5)
    blocked_seat_codes: List[str] = Field(default_factory=list)
    wheelchair_seat_codes: List[str] = Field(default_factory=list)


class CreateShowRequest(BaseModel):
    movie_id: int
    theatre_id: int
    screen_id: int
    start_time: datetime
    language: str = Field(..., min_length=2, max_length=50)
    format: str = Field(default="2D", min_length=2, max_length=32)
    prices: Dict[str, float] = Field(
        default_factory=lambda: {
            "regular": 180.0,
            "premium": 250.0,
            "executive": 320.0,
            "recliner": 480.0,
            "vip": 550.0,
        }
    )


class ShowAnalyticsItem(BaseModel):
    show_id: int
    movie_title: str
    screen_name: str
    start_time: datetime
    booked_seats: int
    capacity: int
    occupancy_percent: float
    simulated_revenue: float


class TheatreAnalyticsOut(BaseModel):
    theatre_id: int
    theatre_name: str
    total_shows: int
    total_bookings: int
    tickets_sold: int
    simulated_revenue: float
    average_occupancy_percent: float
    shows: List[ShowAnalyticsItem]
