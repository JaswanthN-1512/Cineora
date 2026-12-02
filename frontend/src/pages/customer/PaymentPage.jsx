import { useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CreditCard, Smartphone, Landmark, AlertTriangle, CheckCircle2, XCircle, ShieldAlert } from 'lucide-react';
import { fetchBooking } from '../../api/bookings';
import { simulatePayment } from '../../api/payments';
import { Badge, Button, Card, Skeleton } from '../../components/common/UI';

const METHODS = [
  { id: 'simulated_upi', label: 'Simulated UPI', icon: Smartphone },
  { id: 'simulated_card', label: 'Simulated Demo Card', icon: CreditCard },
  { id: 'simulated_netbanking', label: 'Simulated NetBanking', icon: Landmark },
];

export function PaymentPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [method, setMethod] = useState('simulated_upi');
  const [processing, setProcessing] = useState(false);
  const [failureMessage, setFailureMessage] = useState('');
  const attemptCounter = useRef(0);

  const { data: booking, isLoading, isError } = useQuery({
    queryKey: ['booking', bookingId],
    queryFn: () => fetchBooking(bookingId),
  });

  const handlePay = async (outcome) => {
    setProcessing(true);
    setFailureMessage('');
    attemptCounter.current += 1;
    const idemKey = `sim-pay-${bookingId}-${outcome}-${attemptCounter.current}`;
    try {
      const res = await simulatePayment({
        bookingId,
        method,
        outcome,
        idempotencyKey: idemKey,
      });
      if (res.payment.status === 'succeeded' && res.ticket) {
        navigate(`/booking-confirmation/${bookingId}`, {
          replace: true,
          state: { ticket: res.ticket, payment: res.payment },
        });
      } else {
        setFailureMessage(
          res.payment.failure_reason || 'Simulated payment failed. You can retry below.'
        );
      }
    } catch (err) {
      setFailureMessage(err.response?.data?.detail || 'Payment request failed.');
    } finally {
      setProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (isError || !booking) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <AlertTriangle className="h-10 w-10 text-[#EC4899] mx-auto" />
        <h1 className="text-xl font-bold text-[#F8FAFC]">Booking Not Found</h1>
        <Link to="/my-bookings">
          <Button variant="secondary">Go to My Bookings</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">Simulated Payment</h1>
          <p className="text-sm text-[#94A3B8]">
            Booking {booking.booking_code} • {booking.movie_title}
          </p>
        </div>
        <Badge variant="pink">Demo Payment Only</Badge>
      </div>

      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 text-xs text-[#CBD5E1]">
        <ShieldAlert className="h-4 w-4 text-[#A78BFA] shrink-0 mt-0.5" />
        <span>
          This is a simulated payment gateway for demonstration. Never enter real card numbers, CVVs,
          or banking credentials.
        </span>
      </div>

      {failureMessage && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#EC4899]/10 border border-[#EC4899]/40 text-sm text-[#F472B6]">
          <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{failureMessage}</span>
        </div>
      )}

      <Card className="p-6 space-y-5">
        <div className="flex items-center justify-between pb-4 border-b border-[#30384A]">
          <span className="text-sm text-[#94A3B8]">Total Amount</span>
          <span className="text-2xl font-extrabold text-[#F8FAFC]">
            ₹{booking.total_amount.toFixed(2)}
          </span>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
            Choose Simulated Method
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {METHODS.map((m) => {
              const Icon = m.icon;
              const active = method === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-[#8B5CF6]/20 border-[#8B5CF6] text-white'
                      : 'bg-[#1C2231] border-[#30384A] text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5 mb-2 text-[#A78BFA]" />
                  <p className="text-xs font-semibold">{m.label}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <Button
            variant="success"
            size="lg"
            disabled={processing}
            onClick={() => handlePay('success')}
          >
            <CheckCircle2 className="h-4 w-4" />
            {processing ? 'Processing...' : 'Simulate Payment Success'}
          </Button>
          <Button
            variant="secondary"
            size="lg"
            disabled={processing}
            onClick={() => handlePay('failure')}
          >
            <XCircle className="h-4 w-4 text-[#EC4899]" />
            Simulate Payment Failure
          </Button>
        </div>
      </Card>
    </div>
  );
}
