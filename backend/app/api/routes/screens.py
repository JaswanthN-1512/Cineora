"""SeatVision screen geometry and seat-positions API routes."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import asc
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.theatre import Screen, ScreenSeat
from app.schemas.seat import ScreenGeometryOut, SeatPositionOut

router = APIRouter(prefix="/screens", tags=["SeatVision & Screens"])


@router.get("/{screen_id}/geometry", response_model=ScreenGeometryOut)
def get_screen_geometry(screen_id: int, db: Session = Depends(get_db)):
    """Return configured auditorium and screen dimensions for SeatVision."""
    screen = db.query(Screen).filter(Screen.id == screen_id, Screen.is_active.is_(True)).first()
    if screen is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Screen not found.")

    return ScreenGeometryOut(
        screen_id=screen.id,
        screen_name=screen.name,
        row_count=screen.row_count,
        seats_per_row=screen.seats_per_row,
        screen_width=screen.screen_width,
        screen_height=screen.screen_height,
        auditorium_depth=screen.auditorium_depth,
        screen_distance=screen.screen_distance,
        row_spacing=screen.row_spacing,
        seat_spacing=screen.seat_spacing,
        row_elevation=screen.row_elevation,
    )


@router.get("/{screen_id}/seat-positions", response_model=List[SeatPositionOut])
def get_screen_seat_positions(screen_id: int, db: Session = Depends(get_db)):
    """Return 3D spatial coordinates for every configured seat in a screen."""
    screen = db.query(Screen).filter(Screen.id == screen_id, Screen.is_active.is_(True)).first()
    if screen is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Screen not found.")

    seats = (
        db.query(ScreenSeat)
        .filter(ScreenSeat.screen_id == screen_id)
        .order_by(asc(ScreenSeat.row_label), asc(ScreenSeat.seat_number))
        .all()
    )
    return [
        SeatPositionOut(
            id=s.id,
            row_label=s.row_label,
            seat_number=s.seat_number,
            seat_code=s.seat_code,
            category=s.category,
            pos_x=s.pos_x,
            pos_y=s.pos_y,
            pos_z=s.pos_z,
            yaw_angle=s.yaw_angle,
        )
        for s in seats
    ]
