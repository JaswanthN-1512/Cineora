"""Shared domain helpers for screen seat generation and showtime schedule validation."""

import math
from datetime import datetime
from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy import and_
from sqlalchemy.orm import Session

from app.models.theatre import Screen, ScreenSeat, SeatCategory, Show, ShowStatus


def validate_no_overlapping_show(
    db: Session,
    screen_id: int,
    start_time: datetime,
    end_time: datetime,
    exclude_show_id: Optional[int] = None,
) -> None:
    """Prevent overlapping scheduled shows in the same screen."""
    if end_time <= start_time:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Show end_time must be after start_time.",
        )

    query = db.query(Show).filter(
        Show.screen_id == screen_id,
        Show.status == ShowStatus.SCHEDULED.value,
        and_(Show.start_time < end_time, Show.end_time > start_time),
    )
    if exclude_show_id is not None:
        query = query.filter(Show.id != exclude_show_id)

    conflict = query.first()
    if conflict is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Show schedule overlaps with existing show #{conflict.id} "
                f"({conflict.start_time.isoformat()} - {conflict.end_time.isoformat()})."
            ),
        )


def build_screen_seats(screen: Screen) -> List[ScreenSeat]:
    """Generate configurable auditorium seats with 3D SeatVision coordinates."""
    seats: List[ScreenSeat] = []
    rows = screen.row_count
    cols = screen.seats_per_row
    center_aisle_col = cols // 2

    for r_idx in range(rows):
        row_label = chr(ord("A") + r_idx)
        # Category progression from front to back
        if r_idx <= 1:
            category = SeatCategory.REGULAR.value
        elif r_idx <= 4:
            category = SeatCategory.PREMIUM.value
        elif r_idx <= rows - 2:
            category = SeatCategory.EXECUTIVE.value
        else:
            category = SeatCategory.RECLINER.value

        pos_z = screen.screen_distance + r_idx * screen.row_spacing
        pos_y = 1.1 + r_idx * screen.row_elevation

        for c_idx in range(cols):
            seat_num = c_idx + 1
            seat_code = f"{row_label}{seat_num}"
            aisle_offset = 0.45 if seat_num > center_aisle_col else -0.45
            pos_x = (c_idx - (cols - 1) / 2.0) * screen.seat_spacing + aisle_offset
            # Yaw angle pointing toward screen center (0, screen_center_y, 0)
            yaw_angle = math.atan2(-pos_x, pos_z)
            is_wheelchair = r_idx == 0 and seat_num in (1, cols)

            seats.append(
                ScreenSeat(
                    screen_id=screen.id,
                    row_label=row_label,
                    seat_number=seat_num,
                    seat_code=seat_code,
                    category=category,
                    is_aisle_after=(seat_num == center_aisle_col),
                    is_blocked=False,
                    is_wheelchair_accessible=is_wheelchair,
                    pos_x=round(pos_x, 3),
                    pos_y=round(pos_y, 3),
                    pos_z=round(pos_z, 3),
                    yaw_angle=round(yaw_angle, 4),
                )
            )
    return seats
