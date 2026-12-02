# Cineora Architecture Overview

Cineora uses a decoupled **React + Vite** single-page application communicating with a **FastAPI** REST backend backed by **SQLite**.

## Layers
1. **Presentation Layer (`frontend/src/`)**: React 18 components styled with Tailwind CSS v4, state fetched and cached via TanStack Query, JWT tokens managed in `AuthContext` with Axios refresh interceptors, and 3D seat previews rendered lazily with React Three Fiber.
2. **API Layer (`backend/app/api/routes/`)**: FastAPI routers enforcing Pydantic input validation and backend-only RBAC (`get_current_user`, `require_roles`).
3. **Service Layer (`backend/app/services/`)**:
   - `show_service.py`: Auditorium seat coordinate generation and schedule overlap validation.
   - `booking_service.py`: Transactional seat holds (`BEGIN IMMEDIATE`), expiration cleanup, authoritative price calculation, idempotent booking creation, and cancellations.
   - `payment_service.py`: Simulated payment adapter, HMAC-SHA256 QR token generation, and manager ticket check-in.
4. **Persistence Layer (`backend/app/models/`)**: 20+ normalized SQLAlchemy tables managed via Alembic migrations (`render_as_batch=True`) with SQLite WAL mode and foreign key constraints enabled.
