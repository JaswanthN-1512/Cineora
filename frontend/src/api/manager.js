import { apiClient } from './client';

export async function fetchManagerTheatres() {
  const { data } = await apiClient.get('/manager/theatres');
  return data;
}

export async function fetchTheatreAnalytics(theatreId) {
  const { data } = await apiClient.get(`/manager/theatres/${theatreId}/analytics`);
  return data;
}

export async function fetchTheatreShows(theatreId) {
  const { data } = await apiClient.get(`/manager/theatres/${theatreId}/shows`);
  return data;
}

export async function fetchTheatreBookings(theatreId) {
  const { data } = await apiClient.get(`/manager/theatres/${theatreId}/bookings`);
  return data;
}

export async function createScreen(theatreId, payload) {
  const { data } = await apiClient.post(`/manager/theatres/${theatreId}/screens`, payload);
  return data;
}

export async function updateScreenLayout(screenId, payload) {
  const { data } = await apiClient.put(`/manager/screens/${screenId}/layout`, payload);
  return data;
}

export async function createManagerShow(payload) {
  const { data } = await apiClient.post('/manager/shows', payload);
  return data;
}
