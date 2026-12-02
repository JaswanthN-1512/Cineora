import { apiClient } from './client';

export async function createSeatHold(showId, seatIds) {
  const { data } = await apiClient.post('/seat-holds', {
    show_id: Number(showId),
    seat_ids: seatIds,
  });
  return data;
}

export async function fetchSeatHold(holdId) {
  const { data } = await apiClient.get(`/seat-holds/${holdId}`);
  return data;
}

export async function releaseSeatHold(holdId) {
  const { data } = await apiClient.delete(`/seat-holds/${holdId}`);
  return data;
}

export async function createBooking(seatHoldId, idempotencyKey) {
  const { data } = await apiClient.post('/bookings', {
    seat_hold_id: seatHoldId,
    idempotency_key: idempotencyKey,
  });
  return data;
}

export async function fetchMyBookings() {
  const { data } = await apiClient.get('/bookings/me');
  return data;
}

export async function fetchBooking(bookingId) {
  const { data } = await apiClient.get(`/bookings/${bookingId}`);
  return data;
}

export async function cancelBooking(bookingId) {
  const { data } = await apiClient.post(`/bookings/${bookingId}/cancel`);
  return data;
}
