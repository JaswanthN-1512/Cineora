"""Seed demonstration accounts, genres, and movies for Cineora."""

from datetime import date, datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.database.session import SessionLocal
from app.models.movie import Genre, Movie, MovieCast, MovieGenre, MovieStatus
from app.models.theatre import (
    City,
    Screen,
    SeatCategory,
    Show,
    ShowSeatPrice,
    ShowStatus,
    Theatre,
    TheatreManager,
)
from app.models.user import User, UserProfile, UserRole
from app.security.password import hash_password
from app.services.show_service import build_screen_seats

DEMO_USERS = [
    {
        "email": "customer@cineora.demo",
        "full_name": "Aarav Menon",
        "password": "DemoUser@123",
        "role": UserRole.CUSTOMER.value,
        "preferred_city": "Chennai",
        "preferred_language": "Tamil",
    },
    {
        "email": "manager@cineora.demo",
        "full_name": "Priya Sundaram",
        "password": "DemoManager@123",
        "role": UserRole.THEATRE_MANAGER.value,
        "preferred_city": "Chennai",
        "preferred_language": "English",
    },
    {
        "email": "admin@cineora.demo",
        "full_name": "Vikram Rao",
        "password": "DemoAdmin@123",
        "role": UserRole.ADMIN.value,
        "preferred_city": "Bengaluru",
        "preferred_language": "English",
    },
]

DEMO_GENRES = [
    ("Action", "action"),
    ("Drama", "drama"),
    ("Comedy", "comedy"),
    ("Thriller", "thriller"),
    ("Horror", "horror"),
    ("Romance", "romance"),
    ("Science Fiction", "science-fiction"),
    ("Animation", "animation"),
    ("Family", "family"),
    ("Mystery", "mystery"),
]

DEMO_MOVIES = [
    {
        "title": "Eclipse of Meridian",
        "synopsis": "A deep-space telemetry specialist uncovers a hidden frequency orbiting Saturn, forcing a race against collapsing wormhole windows to bring her crew home.",
        "release_date": date(2026, 11, 14),
        "duration_minutes": 148,
        "certification": "UA",
        "original_language": "English",
        "available_languages": ["English", "Tamil", "Hindi"],
        "director": "Elena Vance",
        "rating": 8.9,
        "popularity_score": 98,
        "status": MovieStatus.NOW_SHOWING.value,
        "genres": ["Science Fiction", "Thriller"],
        "cast": [
            ("Maya Lin", "Dr. Aria Patel", "Lead"),
            ("Marcus Thorne", "Commander Reyes", "Lead"),
            ("Sora Takahashi", "Dr. Kenji Sato", "Supporting"),
        ],
    },
    {
        "title": "Vaanam Kadal",
        "synopsis": "Set along the Coromandel coast, an acoustic engineer and a fishing guild unite when an offshore mega-project threatens their shoreline and heritage.",
        "release_date": date(2026, 11, 20),
        "duration_minutes": 138,
        "certification": "U",
        "original_language": "Tamil",
        "available_languages": ["Tamil", "Telugu", "Malayalam"],
        "director": "Arjun Selvam",
        "rating": 8.7,
        "popularity_score": 95,
        "status": MovieStatus.NOW_SHOWING.value,
        "genres": ["Drama", "Action"],
        "cast": [
            ("Karthikeya S.", "Kathir", "Lead"),
            ("Nandini Varma", "Meera", "Lead"),
            ("Prakash Rajendran", "Muthuvel", "Supporting"),
        ],
    },
    {
        "title": "Nakshatra Express",
        "synopsis": "A sleek high-speed sleeper train from Hyderabad to Mumbai turns into a high-stakes puzzle when an encrypted diplomatic briefcase vanishes mid-journey.",
        "release_date": date(2026, 11, 22),
        "duration_minutes": 132,
        "certification": "UA",
        "original_language": "Telugu",
        "available_languages": ["Telugu", "Hindi", "Tamil"],
        "director": "Rohan Chaitanya",
        "rating": 8.5,
        "popularity_score": 92,
        "status": MovieStatus.NOW_SHOWING.value,
        "genres": ["Thriller", "Action", "Mystery"],
        "cast": [
            ("Siddharth Reddy", "Inspector Dev", "Lead"),
            ("Ananya Krishnan", "Tara Rao", "Lead"),
        ],
    },
    {
        "title": "Monsoon Raga",
        "synopsis": "Two classical musicians from rival conservatories cross paths during Mumbai's monsoon festival and compose a symphony that bridges generations.",
        "release_date": date(2026, 11, 8),
        "duration_minutes": 125,
        "certification": "U",
        "original_language": "Hindi",
        "available_languages": ["Hindi", "English"],
        "director": "Kabir Malhotra",
        "rating": 8.3,
        "popularity_score": 89,
        "status": MovieStatus.NOW_SHOWING.value,
        "genres": ["Romance", "Drama"],
        "cast": [
            ("Ishaan Kapoor", "Rohan", "Lead"),
            ("Zoya Siddiqui", "Aisha", "Lead"),
        ],
    },
    {
        "title": "Kaveri Nights",
        "synopsis": "A chaotic family reunion at a heritage Mysuru homestay spirals into comedy when three cousins accidentally swap wedding invitations.",
        "release_date": date(2026, 11, 18),
        "duration_minutes": 121,
        "certification": "U",
        "original_language": "Kannada",
        "available_languages": ["Kannada", "Tamil"],
        "director": "Deepak Gowda",
        "rating": 8.1,
        "popularity_score": 84,
        "status": MovieStatus.NOW_SHOWING.value,
        "genres": ["Comedy", "Family"],
        "cast": [
            ("Rakshith Shetty", "Vikram", "Lead"),
            ("Shraddha Nair", "Kavya", "Lead"),
        ],
    },
    {
        "title": "Backwater Echoes",
        "synopsis": "An atmospheric mystery set in Alappuzha's misty backwaters where a sound archivist records voices that shouldn't exist.",
        "release_date": date(2026, 11, 25),
        "duration_minutes": 118,
        "certification": "A",
        "original_language": "Malayalam",
        "available_languages": ["Malayalam", "Tamil"],
        "director": "Meera Menon",
        "rating": 8.6,
        "popularity_score": 91,
        "status": MovieStatus.NOW_SHOWING.value,
        "genres": ["Thriller", "Horror", "Mystery"],
        "cast": [
            ("Fahad Nair", "Hari", "Lead"),
            ("Parvathy Thomas", "Lakshmi", "Lead"),
        ],
    },
    {
        "title": "Chronicle of Glass",
        "synopsis": "An imaginative animated adventure following a young clockmaker who repairs a floating city's fractured sky-lanterns.",
        "release_date": date(2026, 12, 18),
        "duration_minutes": 112,
        "certification": "U",
        "original_language": "English",
        "available_languages": ["English", "Hindi", "Tamil"],
        "director": "Clara Moreau",
        "rating": None,
        "popularity_score": 78,
        "status": MovieStatus.COMING_SOON.value,
        "genres": ["Animation", "Family"],
        "cast": [("Liam Brooks", "Pip (Voice)", "Lead")],
    },
    {
        "title": "Agni Parvai",
        "synopsis": "An undercover forensic investigator infiltrates a coastal smuggling syndicate.",
        "release_date": date(2026, 12, 25),
        "duration_minutes": 150,
        "certification": "UA",
        "original_language": "Tamil",
        "available_languages": ["Tamil", "Telugu", "Hindi"],
        "director": "Vetrimaran K.",
        "rating": None,
        "popularity_score": 86,
        "status": MovieStatus.COMING_SOON.value,
        "genres": ["Action", "Thriller"],
        "cast": [("Vikramaditya", "Surya", "Lead")],
    },
    {
        "title": "Sitaara 2099",
        "synopsis": "In a solar-powered megacity, an orbital architect questions the memory-sharing network she helped design.",
        "release_date": date(2027, 1, 8),
        "duration_minutes": 142,
        "certification": "UA",
        "original_language": "Hindi",
        "available_languages": ["Hindi", "English"],
        "director": "Nikhil Advani",
        "rating": None,
        "popularity_score": 80,
        "status": MovieStatus.COMING_SOON.value,
        "genres": ["Science Fiction", "Drama"],
        "cast": [("Aarohi Sen", "Tara", "Lead")],
    },
    {
        "title": "Deccan Waltz",
        "synopsis": "A lighthearted romantic comedy about two rival pastry chefs competing for Hyderabad's heritage cafe.",
        "release_date": date(2027, 1, 15),
        "duration_minutes": 129,
        "certification": "U",
        "original_language": "Telugu",
        "available_languages": ["Telugu", "Tamil"],
        "director": "Shruti Varma",
        "rating": None,
        "popularity_score": 75,
        "status": MovieStatus.COMING_SOON.value,
        "genres": ["Romance", "Comedy"],
        "cast": [("Varun Tej", "Karthik", "Lead")],
    },
]


def seed_users(db: Session) -> None:
    """Idempotently create demonstration user accounts."""
    for item in DEMO_USERS:
        existing = db.query(User).filter(User.email == item["email"]).first()
        if existing:
            continue
        user = User(
            email=item["email"],
            full_name=item["full_name"],
            hashed_password=hash_password(item["password"]),
            role=item["role"],
            is_active=True,
        )
        user.profile = UserProfile(
            preferred_city=item["preferred_city"],
            preferred_language=item["preferred_language"],
        )
        db.add(user)
    db.commit()


def seed_movies(db: Session) -> None:
    """Idempotently create genres, movies, and cast members."""
    genre_map = {}
    for name, slug in DEMO_GENRES:
        genre = db.query(Genre).filter(Genre.slug == slug).first()
        if not genre:
            genre = Genre(name=name, slug=slug)
            db.add(genre)
            db.flush()
        genre_map[name] = genre

    for item in DEMO_MOVIES:
        existing = db.query(Movie).filter(Movie.title == item["title"]).first()
        if existing:
            continue
        movie = Movie(
            title=item["title"],
            synopsis=item["synopsis"],
            release_date=item["release_date"],
            duration_minutes=item["duration_minutes"],
            certification=item["certification"],
            original_language=item["original_language"],
            available_languages=item["available_languages"],
            director=item["director"],
            rating=item["rating"],
            popularity_score=item["popularity_score"],
            status=item["status"],
        )
        db.add(movie)
        db.flush()

        for g_name in item["genres"]:
            if g_name in genre_map:
                db.add(MovieGenre(movie_id=movie.id, genre_id=genre_map[g_name].id))

        for idx, (actor, char, role_type) in enumerate(item["cast"]):
            db.add(
                MovieCast(
                    movie_id=movie.id,
                    actor_name=actor,
                    character_name=char,
                    role_type=role_type,
                    display_order=idx,
                )
            )
    db.commit()


DEMO_CITIES = [
    ("Chennai", "Tamil Nadu", "Asia/Kolkata"),
    ("Coimbatore", "Tamil Nadu", "Asia/Kolkata"),
    ("Madurai", "Tamil Nadu", "Asia/Kolkata"),
    ("Bengaluru", "Karnataka", "Asia/Kolkata"),
    ("Hyderabad", "Telangana", "Asia/Kolkata"),
    ("Mumbai", "Maharashtra", "Asia/Kolkata"),
]

DEMO_THEATRES = [
    {
        "name": "Cineora Lumina Multiplex",
        "city": "Chennai",
        "area": "Velachery",
        "address": "100 Feet Bypass Road, Velachery, Chennai 600042",
        "facilities": ["Dolby Atmos", "Recliner Seating", "Food & Beverages", "Parking", "Wheelchair Accessible"],
    },
    {
        "name": "Cineora Grand Pavilion",
        "city": "Chennai",
        "area": "Anna Nagar",
        "address": "2nd Avenue, Anna Nagar East, Chennai 600102",
        "facilities": ["3D", "Air Conditioning", "Food & Beverages", "Parking"],
    },
    {
        "name": "Cineora Horizon Screens",
        "city": "Bengaluru",
        "area": "Indiranagar",
        "address": "100 Feet Road, Indiranagar, Bengaluru 560038",
        "facilities": ["Dolby Atmos", "Recliner Seating", "3D", "Wheelchair Accessible"],
    },
    {
        "name": "Cineora Pearl Cinemas",
        "city": "Hyderabad",
        "area": "Banjara Hills",
        "address": "Road No. 12, Banjara Hills, Hyderabad 500034",
        "facilities": ["Dolby Atmos", "Food & Beverages", "Parking", "Air Conditioning"],
    },
    {
        "name": "Cineora Westside Vista",
        "city": "Mumbai",
        "area": "Bandra West",
        "address": "Linking Road, Bandra West, Mumbai 400050",
        "facilities": ["Dolby Atmos", "Recliner Seating", "3D", "Wheelchair Accessible"],
    },
    {
        "name": "Cineora Heritage Arena",
        "city": "Coimbatore",
        "area": "RS Puram",
        "address": "DB Road, RS Puram, Coimbatore 641002",
        "facilities": ["2D", "3D", "Parking", "Food & Beverages"],
    },
    {
        "name": "Cineora Vaigai Plaza",
        "city": "Madurai",
        "area": "KK Nagar",
        "address": "80 Feet Road, KK Nagar, Madurai 625020",
        "facilities": ["Dolby Atmos", "Air Conditioning", "Parking"],
    },
]


def seed_theatres_and_shows(db: Session) -> None:
    """Idempotently seed cities, theatres, screens, seats, and upcoming shows."""
    city_map = {}
    for name, state, tz in DEMO_CITIES:
        city = db.query(City).filter(City.name == name).first()
        if not city:
            city = City(name=name, state=state, timezone=tz, is_active=True)
            db.add(city)
            db.flush()
        city_map[name] = city

    manager_user = db.query(User).filter(User.email == "manager@cineora.demo").first()

    theatres_list = []
    for item in DEMO_THEATRES:
        theatre = db.query(Theatre).filter(Theatre.name == item["name"]).first()
        if not theatre:
            theatre = Theatre(
                name=item["name"],
                city_id=city_map[item["city"]].id,
                area=item["area"],
                address=item["address"],
                facilities=item["facilities"],
                contact_phone="+91-44-4000-1000",
                is_active=True,
            )
            db.add(theatre)
            db.flush()

            if manager_user and item["city"] == "Chennai":
                db.add(TheatreManager(theatre_id=theatre.id, user_id=manager_user.id))

            # Create 2 screens per theatre with configured seats
            for screen_idx, (s_name, rows, cols) in enumerate(
                [("Screen 1 - Lumina", 8, 12), ("Screen 2 - Vista", 7, 10)]
            ):
                screen = Screen(
                    theatre_id=theatre.id,
                    name=s_name,
                    seating_capacity=rows * cols,
                    row_count=rows,
                    seats_per_row=cols,
                    screen_width=14.0 if screen_idx == 0 else 12.0,
                    screen_height=6.2 if screen_idx == 0 else 5.4,
                    auditorium_depth=18.0,
                    screen_distance=5.0,
                    row_spacing=1.35,
                    seat_spacing=0.85,
                    row_elevation=0.35,
                    is_active=True,
                )
                db.add(screen)
                db.flush()
                db.add_all(build_screen_seats(screen))
        theatres_list.append(theatre)

    db.commit()

    # Seed upcoming shows if none exist yet
    if db.query(Show).count() == 0:
        now_showing = (
            db.query(Movie)
            .filter(Movie.status == MovieStatus.NOW_SHOWING.value)
            .order_by(Movie.id)
            .all()
        )
        if not now_showing:
            return

        base_day = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)
        slot_hours = [10, 14, 18, 21]

        for t_idx, theatre in enumerate(theatres_list):
            screens = db.query(Screen).filter(Screen.theatre_id == theatre.id).all()
            for s_idx, screen in enumerate(screens):
                for slot_idx, hour in enumerate(slot_hours):
                    movie = now_showing[(t_idx + s_idx + slot_idx) % len(now_showing)]
                    start_dt = base_day + timedelta(hours=hour)
                    end_dt = start_dt + timedelta(minutes=movie.duration_minutes + 20)
                    show = Show(
                        movie_id=movie.id,
                        theatre_id=theatre.id,
                        screen_id=screen.id,
                        start_time=start_dt,
                        end_time=end_dt,
                        language=movie.original_language,
                        format="Dolby Atmos" if "Dolby Atmos" in (theatre.facilities or []) else "2D",
                        status=ShowStatus.SCHEDULED.value,
                    )
                    db.add(show)
                    db.flush()

                    base_prices = {
                        SeatCategory.REGULAR.value: 180.0,
                        SeatCategory.PREMIUM.value: 250.0,
                        SeatCategory.EXECUTIVE.value: 320.0,
                        SeatCategory.RECLINER.value: 480.0,
                        SeatCategory.VIP.value: 550.0,
                    }
                    for cat, price in base_prices.items():
                        db.add(ShowSeatPrice(show_id=show.id, category=cat, price=price))
        db.commit()


def main() -> None:
    db = SessionLocal()
    try:
        seed_users(db)
        seed_movies(db)
        seed_theatres_and_shows(db)
        print("Seeded Cineora demo users, movies, theatres, screens, and shows successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
