"""Pydantic schemas for show seat availability and SeatVision geometry."""

from typing import Dict, List

from pydantic import BaseModel

from app.schemas.theatre import ShowOut


class ScreenGeometryOut(BaseModel):
    screen_id: int
    screen_name: str
    row_count: int
    seats_per_row: int
    screen_width: float
    screen_height: float
    auditorium_depth: float
    screen_distance: float
    row_spacing: float
    seat_spacing: float
    row_elevation: float


class SeatPositionOut(BaseModel):
    id: int
    row_label: str
    seat_number: int
    seat_code: str
    category: str
    pos_x: float
    pos_y: float
    pos_z: float
    yaw_angle: float


class ShowSeatOut(SeatPositionOut):
    price: float
    status: str  # available | held | booked | blocked
    is_aisle_after: bool
    is_blocked: bool
    is_wheelchair_accessible: bool


class ShowSeatsResponseOut(BaseModel):
    show: ShowOut
    geometry: ScreenGeometryOut
    prices: Dict[str, float]
    seats: List[ShowSeatOut]
