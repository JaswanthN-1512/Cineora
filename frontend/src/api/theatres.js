import { apiClient } from './client';

export async function fetchCities() {
  const { data } = await apiClient.get('/cities');
  return data;
}

export async function fetchTheatres(params = {}) {
  const { data } = await apiClient.get('/theatres', { params });
  return data;
}

export async function fetchTheatreDetails(theatreId) {
  const { data } = await apiClient.get(`/theatres/${theatreId}`);
  return data;
}

export async function fetchShows(params = {}) {
  const { data } = await apiClient.get('/shows', { params });
  return data;
}

export async function fetchShowDetails(showId) {
  const { data } = await apiClient.get(`/shows/${showId}`);
  return data;
}

export function formatShowTime(isoString, timezone = 'Asia/Kolkata') {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: timezone,
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export function formatShowDate(isoString, timezone = 'Asia/Kolkata') {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      timeZone: timezone,
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}
