import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ticket, Calendar, XCircle, AlertTriangle } from 'lucide-react';
import { fetchMyBookings, cancelBooking } from '../../api/bookings';
import { formatShowDate, formatShowTime } from '../../api/theatres';
import { Badge, Button, Card, Skeleton } from '../../components/common/UI';

const TABS = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

export function MyBookingsPage() {
  const [tab, setTab] = useState('upcoming');
  const [feedback, setFeedback] = useState('');
  const queryClient = useQueryClient();

  const { data: bookings, isLoading, isError } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: fetchMyBookings,
  });

  const cancelMutation = useMutation({
    mutationFn: cancelBooking,
    onSuccess: () => {
      setFeedback('Booking cancelled and seats released.');
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
    },
    onError: (err) => {
      setFeedback(err.response?.data?.detail || 'Unable to cancel booking.');
    },
  });

  const filtered = useMemo(() => {
    if (!bookings) return [];
    const now = Date.now();
    return bookings.filter((b) => {
      const isCancelled = b.status === 'cancelled' || b.status === 'expired' || b.status === 'refunded';
      const showMs = new Date(b.show_start_time).getTime();
      if (tab === 'cancelled') return isCancelled;
      if (tab === 'completed') return !isCancelled && showMs <= now;
      return !isCancelled && showMs > now;
    });
  }, [bookings, tab]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#F8FAFC]">My Bookings</h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            View QR tickets, payment status, and manage eligible cancellations.
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-[#141824] border border-[#8B5CF6]/40 text-xs text-[#F8FAFC]">
          {feedback}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[#30384A] pb-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-[#8B5CF6] text-white'
                : 'bg-[#141824] text-[#94A3B8] hover:text-white border border-[#30384A]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      )}

      {isError && (
        <Card className="p-8 text-center space-y-2">
          <AlertTriangle className="h-8 w-8 text-[#EC4899] mx-auto" />
          <p className="text-sm text-[#94A3B8]">Unable to load your bookings.</p>
        </Card>
      )}

      {!isLoading && !isError && filtered.length === 0 && (
        <Card className="p-10 text-center space-y-3">
          <Calendar className="h-8 w-8 text-[#8B5CF6] mx-auto" />
          <p className="text-sm text-[#94A3B8]">No bookings in this tab yet.</p>
          <Link to="/movies">
            <Button size="sm">Browse Movies</Button>
          </Link>
        </Card>
      )}

      <div className="space-y-4">
        {filtered.map((b) => {
          const canCancel =
            (b.status === 'confirmed' || b.status === 'awaiting_payment') &&
            new Date(b.show_start_time).getTime() > Date.now();

          return (
            <Card key={b.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-[#A78BFA]">{b.booking_code}</span>
                  <Badge variant={b.status === 'confirmed' ? 'success' : b.status === 'cancelled' ? 'pink' : 'accent'}>
                    {b.status}
                  </Badge>
                  {b.payment_status && (
                    <Badge>Payment: {b.payment_status}</Badge>
                  )}
                </div>
                <h2 className="text-lg font-bold text-[#F8FAFC]">{b.movie_title}</h2>
                <p className="text-xs text-[#94A3B8]">
                  {b.theatre_name} • {b.screen_name} •{' '}
                  {formatShowDate(b.show_start_time, b.timezone)}{' '}
                  {formatShowTime(b.show_start_time, b.timezone)}
                </p>
                <p className="text-xs text-[#F8FAFC]">
                  Seats: {b.seats.map((s) => s.seat_code).join(', ')} • Total: ₹
                  {b.total_amount.toFixed(2)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {b.status === 'awaiting_payment' && (
                  <Link to={`/payment/${b.id}`}>
                    <Button size="sm">Complete Payment</Button>
                  </Link>
                )}
                {b.ticket_id && (
                  <Link to={`/tickets/${b.ticket_id}`}>
                    <Button size="sm" variant="secondary">
                      <Ticket className="h-4 w-4" />
                      View Ticket
                    </Button>
                  </Link>
                )}
                {canCancel && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={cancelMutation.isPending}
                    onClick={() => cancelMutation.mutate(b.id)}
                  >
                    <XCircle className="h-4 w-4 text-[#EC4899]" />
                    Cancel
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
