"""Pydantic schemas for movie discovery endpoints."""

from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel


class CastMemberOut(BaseModel):
    id: int
    actor_name: str
    character_name: Optional[str] = None
    role_type: str
    display_order: int

    model_config = {"from_attributes": True}


class MovieSummaryOut(BaseModel):
    id: int
    title: str
    synopsis: str
    poster_url: Optional[str] = None
    backdrop_url: Optional[str] = None
    trailer_url: Optional[str] = None
    release_date: date
    duration_minutes: int
    certification: str
    original_language: str
    available_languages: List[str]
    director: str
    rating: Optional[float] = None
    popularity_score: int
    status: str
    genres: List[str]
    has_active_shows: bool = False


class MovieDetailOut(MovieSummaryOut):
    created_at: datetime
    updated_at: datetime
    cast: List[CastMemberOut]
    recommendations: List[MovieSummaryOut] = []


class PaginatedMoviesOut(BaseModel):
    items: List[MovieSummaryOut]
    total: int
    page: int
    page_size: int
    total_pages: int
