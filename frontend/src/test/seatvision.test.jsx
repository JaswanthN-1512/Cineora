import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { SeatVisionViewer, computeSeatMetrics } from '../components/seatvision/SeatVisionViewer';

const SAMPLE_GEOMETRY = {
  screen_id: 1,
  screen_name: 'Screen 1',
  screen_width: 14,
  screen_height: 6.2,
};

const SAMPLE_SEATS = [
  { id: 1, row_label: 'A', seat_number: 1, seat_code: 'A1', category: 'regular', pos_x: -3, pos_y: 1.1, pos_z: 5, yaw_angle: 0.54 },
  { id: 2, row_label: 'A', seat_number: 2, seat_code: 'A2', category: 'regular', pos_x: 0, pos_y: 1.1, pos_z: 5, yaw_angle: 0 },
  { id: 3, row_label: 'E', seat_number: 1, seat_code: 'E1', category: 'executive', pos_x: -3, pos_y: 2.5, pos_z: 10.4, yaw_angle: 0.28 },
  { id: 4, row_label: 'E', seat_number: 2, seat_code: 'E2', category: 'executive', pos_x: 3, pos_y: 2.5, pos_z: 10.4, yaw_angle: -0.28 },
];

describe('Cineora SeatVision Viewer', () => {
  it('computes distinct distance and angle metrics for different seats', () => {
    const front = computeSeatMetrics(SAMPLE_SEATS[1], SAMPLE_GEOMETRY);
    const backSide = computeSeatMetrics(SAMPLE_SEATS[2], SAMPLE_GEOMETRY);
    expect(Number(backSide.distanceMeters)).toBeGreaterThan(Number(front.distanceMeters));
    expect(Number(backSide.angleDeg)).toBeGreaterThan(Number(front.angleDeg));
  });

  it('renders Approximate 3D Seat Perspective label, 2D fallback in jsdom, and comparison controls', () => {
    render(
      <SeatVisionViewer
        geometry={SAMPLE_GEOMETRY}
        seats={SAMPLE_SEATS}
        focusedSeat={SAMPLE_SEATS[1]}
      />
    );
    expect(screen.getByText('Approximate 3D Seat Perspective')).toBeInTheDocument();
    expect(screen.getByText(/2D Fallback Perspective — Seat A2/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Compare/i }));
    expect(screen.getByLabelText('Select second seat to compare')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Reset/i }));
    expect(screen.getByText('Auditorium Overview')).toBeInTheDocument();
  });
});
