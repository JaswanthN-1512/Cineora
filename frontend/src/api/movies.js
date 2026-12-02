import { apiClient } from './client';

export async function fetchMovies(params = {}) {
  const { data } = await apiClient.get('/movies', { params });
  return data;
}

export async function fetchNowShowingMovies(params = {}) {
  const { data } = await apiClient.get('/movies/now-showing', { params });
  return data;
}

export async function fetchComingSoonMovies() {
  const { data } = await apiClient.get('/movies/coming-soon');
  return data;
}

export async function fetchMovieDetails(movieId) {
  const { data } = await apiClient.get(`/movies/${movieId}`);
  return data;
}

export function formatDuration(minutes) {
  if (!minutes) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
