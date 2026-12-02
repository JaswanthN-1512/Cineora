import { apiClient } from './client';

export async function fetchShowSeats(showId) {
  const { data } = await apiClient.get(`/shows/${showId}/seats`);
  return data;
}

export async function fetchScreenGeometry(screenId) {
  const { data } = await apiClient.get(`/screens/${screenId}/geometry`);
  return data;
}

export async function fetchScreenSeatPositions(screenId) {
  const { data } = await apiClient.get(`/screens/${screenId}/seat-positions`);
  return data;
}
