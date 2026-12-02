"""Pydantic schemas for cities, theatres, screens, and shows."""

from datetime import datetime
from typing import Dict, List, Optional

from pydantic import BaseModel


class CityOut(BaseModel):
    id: int
    name: str
    state: str
    timezone: str
    is_active: bool

    model_config = {"from_attributes": True}


class ScreenSummaryOut(BaseModel):
    id: int
    theatre_id: int
    name: str
    seating_capacity: int
    row_count: int
    seats_per_row: int
    screen_width: float
    screen_height: float
    auditorium_depth: float
    screen_distance: float
    row_spacing: float
    seat_spacing: float
    row_elevation: float
    is_active: bool

    model_config = {"from_attributes": True}


class TheatreOut(BaseModel):
    id: int
    name: str
    city_id: int
    city_name: str
    area: str
    address: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    contact_phone: Optional[str] = None
    facilities: List[str]
    is_active: bool
    available_shows_count: int = 0


class ShowSeatPriceOut(BaseModel):
    category: str
    price: float

    model_config = {"from_attributes": True}


class ShowOut(BaseModel):
    id: int
    movie_id: int
    movie_title: str
    theatre_id: int
    theatre_name: str
    theatre_area: str
    city_name: str
    timezone: str
    screen_id: int
    screen_name: str
    start_time: datetime
    end_time: datetime
    language: str
    format: str
    status: str
    prices: Dict[str, float]


class TheatreDetailOut(TheatreOut):
    screens: List[ScreenSummaryOut]
    shows: List[ShowOut]
