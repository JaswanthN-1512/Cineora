import { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate, useParams, Link } from 'react-router-dom';
import { Clock, AlertTriangle, ArrowLeft, CreditCard, ShieldCheck } from 'lucide-react';
import { createSeatHold, releaseSeatHold, createBooking } from '../../api/bookings';
import { fetchShowDetails, formatShowDate, formatShowTime } from '../../api/theatres';
import { Badge, Button, Card, Skeleton } from '../../components/common/UI';

export function CheckoutPage() {
  const { showId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const seatIds = location.state?.seatIds || [];

  const [show, setShow] = useState(null);
  const [hold, setHold] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const idempotencyRef = useRef(`cineora-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  useEffect(() => {
    let active = true;
    async function initCheckout() {
      if (!seatIds.length) {
        setError('No seats selected. Please choose seats first.');
        setLoading(false);
        return;
      }
      try {
        const [showData, holdData] = await Promise.all([
          fetchShowDetails(showId),
          createSeatHold(showId, seatIds),
        ]);
        if (!active) return;
        setShow(showData);
        setHold(holdData);
        const diff = Math.max(
          0,
          Math.floor((new Date(holdData.expires_at).getTime() - Date.now()) / 1000)
        );
        setSecondsLeft(diff);
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.data?.detail ||
            'Selected seats are no longer available. Please choose different seats.'
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    initCheckout();
    return () => {
      active = false;
    };
  }, [showId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!hold || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      const diff = Math.max(0, Math.floor((new Date(hold.expires_at).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    }, 1000);
    return () => clearInterval(timer);
  }, [hold, secondsLeft]);

  const handleCancelHold = async () => {
    if (hold) {
      try {
        await releaseSeatHold(hold.id);
      } catch {
        // Ignore release error on navigation
      }
    }
    navigate(`/shows/${showId}/seats`);
  };

  const handleProceedToPayment = async () => {
    if (!hold || secondsLeft <= 0) return;
    setSubmitting(true);
    setError('');
    try {
      const booking = await createBooking(hold.id, idempotencyRef.current);
      navigate(`/payment/${booking.id}`, { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to create booking. Please try again.');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error && !hold) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <Card className="p-8 space-y-4">
          <AlertTriangle className="h-10 w-10 text-[#EC4899] mx-auto" />
          <h1 className="text-xl font-bold text-[#F8FAFC]">Checkout Unavailable</h1>
          <p className="text-sm text-[#94A3B8]">{error}</p>
          <Link to={`/shows/${showId}/seats`}>
            <Button>
              <ArrowLeft className="h-4 w-4" />
              Back to Seat Selection
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const expired = hold && secondsLeft <= 0;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">Review & Checkout</h1>
          <p className="text-sm text-[#94A3B8]">
            Backend-verified seat lock and pricing summary.
          </p>
        </div>

        <Badge variant={expired ? 'pink' : 'accent'} className="px-3 py-1.5 text-sm">
          <Clock className="h-4 w-4" />
          {expired ? 'Hold Expired' : `Hold expires in ${mins}:${secs}`}
        </Badge>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-[#EC4899]/10 border border-[#EC4899]/40 text-sm text-[#F472B6]">
          {error}
        </div>
      )}

      {show && hold && (
        <Card className="p-6 space-y-5">
          <div className="pb-4 border-b border-[#30384A]">
            <h2 className="text-lg font-bold text-[#F8FAFC]">{show.movie_title}</h2>
            <p className="text-xs text-[#94A3B8] mt-1">
              {show.theatre_name} ({show.theatre_area}) • {show.screen_name}
            </p>
            <p className="text-xs text-[#10B981] mt-1">
              {formatShowDate(show.start_time, show.timezone)} •{' '}
              {formatShowTime(show.start_time, show.timezone)} • {show.language} ({show.format})
            </p>
          </div>

          {/* Seats */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Held Seats ({hold.seats.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              {hold.seats.map((s) => (
                <span
                  key={s.screen_seat_id}
                  className="px-3 py-1.5 rounded-lg bg-[#1C2231] border border-[#30384A] text-xs font-semibold text-[#F8FAFC]"
                >
                  {s.seat_code} ({s.category}) — ₹{s.price.toFixed(2)}
                </span>
              ))}
            </div>
          </div>

          {/* Backend Price Breakdown */}
          <div className="pt-4 border-t border-[#30384A] space-y-2 text-sm">
            <div className="flex justify-between text-[#94A3B8]">
              <span>Ticket Subtotal</span>
              <span>₹{hold.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[#94A3B8]">
              <span>Booking Fee</span>
              <span>₹{hold.booking_fee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[#94A3B8]">
              <span>Taxes (GST)</span>
              <span>₹{hold.tax_amount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-[#F8FAFC] pt-2 border-t border-[#30384A]">
              <span>Total Payable</span>
              <span>₹{hold.total_amount.toFixed(2)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#10B981]">
            <ShieldCheck className="h-4 w-4" />
            All totals are calculated and verified on the Cineora backend.
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button variant="secondary" onClick={handleCancelHold} className="sm:flex-1">
              Release Seats & Go Back
            </Button>
            <Button
              onClick={handleProceedToPayment}
              disabled={expired || submitting}
              className="sm:flex-2"
            >
              <CreditCard className="h-4 w-4" />
              {submitting ? 'Creating Booking...' : 'Proceed to Simulated Payment'}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
