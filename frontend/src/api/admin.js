import { apiClient } from './client';

export async function fetchAdminOverview() {
  const { data } = await apiClient.get('/admin/analytics/overview');
  return data;
}

export async function fetchAdminBookings() {
  const { data } = await apiClient.get('/admin/analytics/bookings');
  return data;
}

export async function fetchAdminUsers() {
  const { data } = await apiClient.get('/admin/users');
  return data;
}

export async function updateUserRole(userId, role) {
  const { data } = await apiClient.patch(`/admin/users/${userId}/role`, { role });
  return data;
}

export async function updateUserStatus(userId, isActive) {
  const { data } = await apiClient.patch(`/admin/users/${userId}/status`, { is_active: isActive });
  return data;
}

export async function adminCreateMovie(payload) {
  const { data } = await apiClient.post('/admin/movies', payload);
  return data;
}

export async function adminArchiveMovie(movieId) {
  const { data } = await apiClient.delete(`/admin/movies/${movieId}`);
  return data;
}

export async function adminCreateTheatre(payload) {
  const { data } = await apiClient.post('/admin/theatres', payload);
  return data;
}

export async function adminAssignManager(theatreId, userId) {
  const { data } = await apiClient.post(`/admin/theatres/${theatreId}/assign-manager`, {
    user_id: Number(userId),
  });
  return data;
}

export async function fetchAdminPayments() {
  const { data } = await apiClient.get('/admin/payments');
  return data;
}

export async function fetchAdminAuditLogs() {
  const { data } = await apiClient.get('/admin/audit-logs');
  return data;
}
