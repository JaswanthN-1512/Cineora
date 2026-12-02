# Cineora SeatVision — 3D Perspective Simulator

## How It Works
1. Each `Screen` stores configurable auditorium dimensions (`screen_width`, `screen_height`, `auditorium_depth`, `screen_distance`, `row_spacing`, `seat_spacing`, `row_elevation`).
2. Each `ScreenSeat` stores pre-computed 3D coordinates (`pos_x`, `pos_y`, `pos_z`, `yaw_angle`) exposed via `GET /api/shows/{id}/seats` and `GET /api/screens/{id}/seat-positions`.
3. `SeatVisionCanvas.jsx` renders the configurable 3D auditorium using shared `BoxGeometry` meshes and moves the camera to `(pos_x, pos_y + 0.55, pos_z)` aimed at the screen center.

## Accuracy & Fallbacks
- Outputs are explicitly labeled **Approximate 3D Seat Perspective** because real-world auditoriums vary.
- Honors `prefers-reduced-motion` by snapping the camera directly.
- Falls back to a geometry-driven 2D perspective preview when WebGL is unavailable.
