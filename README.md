# CINEORA — Immersive Movie Ticket Booking & 3D Seat Preview Platform

**Tagline:** *Your Movie. Your Seat. Your View.*

> **Simulation Notice:** All movie showtimes, theatre listings, seat layouts, and payment transactions in Cineora are simulated demonstration records unless authorized third-party integrations are configured.

---

## Overview

**Cineora** is a full-stack movie ticket booking web application built with **React (Vite + JSX + Tailwind CSS)** and **FastAPI (SQLAlchemy + Alembic + SQLite)**. Its signature differentiating feature is **Cineora SeatVision**, an interactive 3D cinema auditorium perspective simulator powered by **Three.js / React Three Fiber / Drei** that lets users preview an approximate screen view from any configured seat before booking.

---

## Key Features

- **Cineora SeatVision (3D Seat Preview):**
  - Integrated directly into the seat selection workflow (`/shows/:showId/seats` and `/shows/:showId/seatvision`).
  - Dynamic 3D camera positioning for every database-configured seat `(pos_x, pos_y, pos_z, yaw_angle)`.
  - Quick row/side presets (Front, Middle, Back, Left Side, Right Side), **Seat Comparison (A vs. B)**, **Fullscreen Mode**, **Reset Camera**, `prefers-reduced-motion` support, and a geometry-driven **2D WebGL Fallback**.
  - Clearly labeled **Approximate 3D Seat Perspective**.
- **Movie & Theatre Discovery:**
  - Browse Now Showing, Coming Soon, Trending (labeled demo popularity score), search, language/genre filtering, sorting, pagination, cast, trailers, and recommendations.
  - City selector (`Chennai`, `Coimbatore`, `Madurai`, `Bengaluru`, `Hyderabad`, `Mumbai`) and facility-based cinema filtering.
- **Transactional Seat Locking & Concurrency:**
  - Backend-controlled 5-minute temporary seat holds (`POST /api/seat-holds`), automatic expiration cleanup, SQLite `BEGIN IMMEDIATE` serialization, and partial unique indexes (`ix_uq_active_hold_seat`, `ix_uq_active_booking_seat`) preventing double-booking.
- **Simulated Payments & QR Digital Tickets:**
  - Simulated payment gateway (`POST /api/payments/simulate`) supporting success, failure, retry, and idempotent confirmation (never collects or stores real card/CVV data).
  - Opaque HMAC-SHA256 signed QR code generation (`GET /api/tickets/{id}/qr`) and printable/downloadable digital tickets.
- **Role-Based Dashboards:**
  - **Customer:** My Bookings (`Upcoming`, `Completed`, `Cancelled`), QR ticket download/print, eligible booking cancellation, and Profile preferences.
  - **Theatre Manager (`/manager`):** Assigned theatre enforcement, screen creation with SeatVision coordinates, seat layout guard (prevents structural edits when active bookings exist), non-overlapping showtime scheduling, QR ticket verification (`POST /api/tickets/verify`), and Recharts occupancy/simulated-revenue analytics.
  - **Platform Administrator (`/admin`):** Platform-wide KPIs & Recharts analytics, movie/theatre CRUD, manager assignments, user role/status management, payment monitoring, and audit logs.

---

## Technology Stack

- **Frontend:** React 18 (JavaScript/JSX), Vite, Tailwind CSS v4, React Router, TanStack Query, Axios, React Hook Form, Zod, Framer Motion, Lucide React, Recharts, Three.js, React Three Fiber, Drei, Vitest, React Testing Library.
- **Backend:** Python 3.11, FastAPI, SQLAlchemy 2.0, Pydantic v2, Alembic, Uvicorn, `bcrypt`, `python-jose`, `qrcode`, `Pillow`, Pytest, HTTPX.
- **Database:** SQLite (local WAL mode + foreign keys enabled).

---

## Project Structure

```text
Cineora/
├── backend/
│   ├── alembic/                # Database migrations
│   ├── app/
│   │   ├── api/routes/         # health, auth, movies, theatres, shows, screens, bookings, payments, tickets, manager, admin
│   │   ├── core/               # Settings & configuration
│   │   ├── database/           # SQLAlchemy engine, WAL pragmas, Base
│   │   ├── models/             # ORM models (User, Movie, Theatre, Screen, Show, Booking, Payment, Ticket, AuditLog)
│   │   ├── schemas/            # Pydantic request/response schemas
│   │   ├── security/           # bcrypt password hashing, JWT, RBAC dependencies
│   │   ├── services/           # Booking engine, payment/QR service, show overlap & seat geometry helpers
│   │   └── main.py             # FastAPI app entrypoint
│   ├── scripts/seed_data.py    # Idempotent demonstration data seeder
│   ├── tests/                  # Pytest unit, concurrency, RBAC, and E2E tests
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/                # Axios client + domain API modules
│   │   ├── components/         # UI primitives, layout, movies, theatres, seats, seatvision
│   │   ├── context/            # AuthContext & CityContext
│   │   ├── pages/              # public, customer, manager, admin pages
│   │   └── test/               # Vitest setup & unit tests
│   ├── package.json
│   └── vite.config.js
└── docs/                       # Architecture, SeatVision, and Booking Reliability docs
```

---

## Local Setup Instructions (Windows PowerShell)

### 1. Backend Setup
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe -m scripts.seed_data
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```
API docs will be available at `http://127.0.0.1:8000/docs`.

### 2. Frontend Setup
```powershell
cd frontend
npm install
npm run dev
```
Frontend will be available at `http://localhost:5173`.

---

## Demo Credentials (Non-Sensitive Seed Accounts)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer** | `customer@cineora.demo` | `DemoUser@123` |
| **Theatre Manager** | `manager@cineora.demo` | `DemoManager@123` |
| **Platform Admin** | `admin@cineora.demo` | `DemoAdmin@123` |

---

## Testing Instructions

```powershell
# Backend tests (Pytest)
cd backend
.\.venv\Scripts\pytest.exe -v

# Frontend tests & production build
cd frontend
npm test
npm run build
```

---

## Known Limitations & Future Improvements

- Showtimes, theatre listings, and payment transactions are simulated for local demonstration.
- Real payment gateway integration (Stripe/Razorpay) can be plugged into `app/services/payment_service.py` using verified server-side webhooks.
- External movie metadata APIs (e.g., TMDB) and Playwright browser E2E suites can be layered on top of the existing REST and React architecture.
