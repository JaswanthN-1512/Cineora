import { apiClient } from './client';

export async function simulatePayment({ bookingId, method, outcome, idempotencyKey }) {
  const { data } = await apiClient.post('/payments/simulate', {
    booking_id: Number(bookingId),
    method,
    outcome,
    idempotency_key: idempotencyKey,
  });
  return data;
}

export async function fetchTicket(ticketId) {
  const { data } = await apiClient.get(`/tickets/${ticketId}`);
  return data;
}

export async function fetchTicketQrBlobUrl(ticketId) {
  const { data } = await apiClient.get(`/tickets/${ticketId}/qr`, {
    responseType: 'blob',
  });
  return URL.createObjectURL(data);
}

export async function verifyTicket(codeOrToken) {
  const { data } = await apiClient.post('/tickets/verify', {
    code_or_token: codeOrToken,
  });
  return data;
}
