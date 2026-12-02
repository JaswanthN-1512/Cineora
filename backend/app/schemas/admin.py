"""Pydantic schemas for Platform Administrator APIs."""

from datetime import date, datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class AdminCreateMovieRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    synopsis: str = Field(..., min_length=10)
    release_date: date
    duration_minutes: int = Field(..., ge=30, le=360)
    certification: str = Field(default="UA", max_length=16)
    original_language: str = Field(..., min_length=2, max_length=50)
    available_languages: List[str] = Field(default_factory=list)
    director: str = Field(..., min_length=2, max_length=150)
    rating: Optional[float] = Field(default=None, ge=0.0, le=10.0)
    popularity_score: int = Field(default=60, ge=0, le=100)
    status: str = Field(default="now_showing", pattern="^(now_showing|coming_soon|archived)$")
    genres: List[str] = Field(default_factory=list)


class AdminCreateTheatreRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=180)
    city_name: str = Field(..., min_length=2, max_length=80)
    area: str = Field(..., min_length=2, max_length=120)
    address: str = Field(..., min_length=5)
    contact_phone: Optional[str] = Field(default=None, max_length=30)
    facilities: List[str] = Field(default_factory=list)


class AssignManagerRequest(BaseModel):
    user_id: int


class UpdateUserRoleRequest(BaseModel):
    role: str = Field(..., pattern="^(customer|theatre_manager|admin)$")


class UpdateUserStatusRequest(BaseModel):
    is_active: bool


class PopularItemOut(BaseModel):
    name: str
    bookings_count: int
    simulated_revenue: float


class AdminAnalyticsOverviewOut(BaseModel):
    total_users: int
    total_movies: int
    total_theatres: int
    total_shows: int
    total_bookings: int
    confirmed_bookings: int
    tickets_sold: int
    simulated_revenue: float
    occupancy_rate_percent: float
    popular_movies: List[PopularItemOut]
    popular_theatres: List[PopularItemOut]


class AuditLogOut(BaseModel):
    id: int
    actor_user_id: Optional[int]
    action: str
    entity_type: str
    entity_id: Optional[int]
    details: Dict[str, Any]
    created_at: datetime

    model_config = {"from_attributes": True}
