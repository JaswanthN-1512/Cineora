"""Movie discovery REST API endpoints."""

import math
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import asc, desc, or_
from sqlalchemy.orm import Session, joinedload

from app.database.session import get_db
from app.models.movie import Genre, Movie, MovieGenre, MovieStatus
from app.models.theatre import Show, ShowStatus
from app.schemas.movie import (
    CastMemberOut,
    MovieDetailOut,
    MovieSummaryOut,
    PaginatedMoviesOut,
)

router = APIRouter(prefix="/movies", tags=["Movies"])


def _get_active_show_movie_ids(db: Session) -> set[int]:
    now = datetime.now(timezone.utc)
    rows = (
        db.query(Show.movie_id)
        .filter(Show.status == ShowStatus.SCHEDULED.value, Show.start_time >= now)
        .distinct()
        .all()
    )
    return {row[0] for row in rows}


def _serialize_movie_summary(movie: Movie, has_active_shows: bool = False) -> MovieSummaryOut:
    genres = [link.genre.name for link in movie.genre_links if link.genre]
    return MovieSummaryOut(
        id=movie.id,
        title=movie.title,
        synopsis=movie.synopsis,
        poster_url=movie.poster_url,
        backdrop_url=movie.backdrop_url,
        trailer_url=movie.trailer_url,
        release_date=movie.release_date,
        duration_minutes=movie.duration_minutes,
        certification=movie.certification,
        original_language=movie.original_language,
        available_languages=movie.available_languages or [movie.original_language],
        director=movie.director,
        rating=movie.rating,
        popularity_score=movie.popularity_score,
        status=movie.status,
        genres=genres,
        has_active_shows=has_active_shows,
    )


def _base_movie_query(db: Session):
    return db.query(Movie).options(
        joinedload(Movie.genre_links).joinedload(MovieGenre.genre),
        joinedload(Movie.cast_members),
    )


@router.get("", response_model=PaginatedMoviesOut)
def list_movies(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    genre: Optional[str] = Query(default=None),
    language: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
    sort: str = Query(default="popularity", pattern="^(popularity|rating|release_date|title)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    db: Session = Depends(get_db),
):
    """Search, filter, sort, and paginate movies."""
    query = _base_movie_query(db)

    if status_filter:
        query = query.filter(Movie.status == status_filter)
    else:
        query = query.filter(Movie.status != MovieStatus.ARCHIVED.value)

    if language:
        query = query.filter(Movie.original_language.ilike(language.strip()))

    if genre:
        query = query.join(Movie.genre_links).join(MovieGenre.genre).filter(
            Genre.name.ilike(genre.strip())
        )

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Movie.title.ilike(pattern),
                Movie.synopsis.ilike(pattern),
                Movie.director.ilike(pattern),
            )
        )

    sort_map = {
        "popularity": desc(Movie.popularity_score),
        "rating": desc(Movie.rating),
        "release_date": desc(Movie.release_date),
        "title": asc(Movie.title),
    }
    query = query.order_by(sort_map.get(sort, desc(Movie.popularity_score)), asc(Movie.id))

    all_matching = query.all()
    # Deduplicate when joining genre_links
    seen_ids = set()
    unique_movies: List[Movie] = []
    for m in all_matching:
        if m.id not in seen_ids:
            seen_ids.add(m.id)
            unique_movies.append(m)

    total = len(unique_movies)
    total_pages = max(1, math.ceil(total / page_size))
    offset = (page - 1) * page_size
    page_items = unique_movies[offset : offset + page_size]
    active_movie_ids = _get_active_show_movie_ids(db)

    return PaginatedMoviesOut(
        items=[_serialize_movie_summary(m, m.id in active_movie_ids) for m in page_items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/now-showing", response_model=List[MovieSummaryOut])
def get_now_showing_movies(
    language: Optional[str] = Query(default=None),
    genre: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    """Return movies currently marked as now_showing."""
    query = _base_movie_query(db).filter(Movie.status == MovieStatus.NOW_SHOWING.value)
    if language:
        query = query.filter(Movie.original_language.ilike(language.strip()))
    if genre:
        query = query.join(Movie.genre_links).join(MovieGenre.genre).filter(
            Genre.name.ilike(genre.strip())
        )
    movies = query.order_by(desc(Movie.popularity_score)).all()
    active_movie_ids = _get_active_show_movie_ids(db)
    return [_serialize_movie_summary(m, m.id in active_movie_ids) for m in movies]


@router.get("/coming-soon", response_model=List[MovieSummaryOut])
def get_coming_soon_movies(db: Session = Depends(get_db)):
    """Return upcoming movies ordered by release date."""
    movies = (
        _base_movie_query(db)
        .filter(Movie.status == MovieStatus.COMING_SOON.value)
        .order_by(asc(Movie.release_date))
        .all()
    )
    return [_serialize_movie_summary(m) for m in movies]


@router.get("/{movie_id}", response_model=MovieDetailOut)
def get_movie_details(movie_id: int, db: Session = Depends(get_db)):
    """Return full movie metadata, cast, and genre/popularity recommendations."""
    movie = _base_movie_query(db).filter(Movie.id == movie_id).first()
    if movie is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Movie not found.",
        )

    genre_ids = [link.genre_id for link in movie.genre_links]
    rec_query = _base_movie_query(db).filter(
        Movie.id != movie.id,
        Movie.status != MovieStatus.ARCHIVED.value,
    )
    if genre_ids:
        rec_candidates = (
            rec_query.join(Movie.genre_links)
            .filter(MovieGenre.genre_id.in_(genre_ids))
            .order_by(desc(Movie.popularity_score))
            .all()
        )
    else:
        rec_candidates = rec_query.order_by(desc(Movie.popularity_score)).limit(4).all()

    active_movie_ids = _get_active_show_movie_ids(db)
    seen = set()
    recommendations: List[MovieSummaryOut] = []
    for cand in rec_candidates:
        if cand.id not in seen:
            seen.add(cand.id)
            recommendations.append(_serialize_movie_summary(cand, cand.id in active_movie_ids))
        if len(recommendations) >= 4:
            break

    summary = _serialize_movie_summary(movie, movie.id in active_movie_ids)
    return MovieDetailOut(
        **summary.model_dump(),
        created_at=movie.created_at,
        updated_at=movie.updated_at,
        cast=[CastMemberOut.model_validate(c) for c in movie.cast_members],
        recommendations=recommendations,
    )
