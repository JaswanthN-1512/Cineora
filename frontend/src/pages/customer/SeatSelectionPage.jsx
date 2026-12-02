import { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Ticket, AlertTriangle, Maximize2 } from 'lucide-react';
import { fetchShowSeats } from '../../api/seats';
import { formatShowDate, formatShowTime } from '../../api/theatres';
import { SeatMap } from '../../components/seats/SeatMap';
import { SeatVisionViewer } from '../../components/seatvision/SeatVisionViewer';
import { Badge, Button, Card, Skeleton } from '../../components/common/UI';

const MAX_SEATS_PER_BOOKING = 8;

export function SeatSelectionPage() {
  const { showId } = useParams();
  const navigate = useNavigate();
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [focusedSeat, setFocusedSeat] = useState(null);
  const [limitWarning, setLimitWarning] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['show-seats', showId],
    queryFn: () => fetchShowSeats(showId),
  });

  const selectedIds = useMemo(() => selectedSeats.map((s) => s.id), [selectedSeats]);

  const subtotal = useMemo(
    () => selectedSeats.reduce((sum, s) => sum + (s.price || 0), 0),
    [selectedSeats]
  );

  const handleToggleSeat = (seat) => {
    setLimitWarning('');
    setSelectedSeats((prev) => {
      const exists = prev.some((s) => s.id === seat.id);
      if (exists) {
        const next = prev.filter((s) => s.id !== seat.id);
        if (focusedSeat?.id === seat.id) {
          setFocusedSeat(next[next.length - 1] || null);
        }
        return next;
      }
      if (prev.length >= MAX_SEATS_PER_BOOKING) {
        setLimitWarning(`You can select up to ${MAX_SEATS_PER_BOOKING} seats per booking.`);
        return prev;
      }
      setFocusedSeat(seat);
      return [...prev, seat];
    });
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-[460px] w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <AlertTriangle className="h-10 w-10 text-[#EC4899] mx-auto" />
        <h1 className="text-2xl font-bold text-[#F8FAFC]">Unable to load seat layout</h1>
        <div className="flex justify-center gap-3">
          <Button variant="secondary" onClick={() => refetch()}>
            Retry
          </Button>
          <Link to="/movies">
            <Button variant="outline">Back to Movies</Button>
          </Link>
        </div>
      </div>
    );
  }

  const { show, geometry, prices, seats } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-28 lg:pb-12 space-y-6">
      {/* Show Header */}
      <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            to={`/movies/${show.movie_id}/showtimes`}
            className="inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-white mb-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Change Showtime
          </Link>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#F8FAFC]">{show.movie_title}</h1>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-0.5">
            {show.theatre_name} ({show.theatre_area}) • {show.screen_name} •{' '}
            {formatShowDate(show.start_time, show.timezone)} at{' '}
            <span className="text-[#10B981] font-semibold">
              {formatShowTime(show.start_time, show.timezone)}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="accent">{show.language}</Badge>
          <Badge>{show.format}</Badge>
        </div>
      </Card>

      {limitWarning && (
        <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs text-amber-200">
          {limitWarning}
        </div>
      )}

      {/* Main Grid: SeatMap + Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-8 p-5 sm:p-6">
          <SeatMap
            seats={seats}
            prices={prices}
            selectedSeatIds={selectedIds}
            onToggleSeat={handleToggleSeat}
            activePreviewSeatId={focusedSeat?.id}
            onFocusSeat={setFocusedSeat}
          />
        </Card>

        {/* Right Sidebar: Embedded SeatVision 3D Viewer + Booking Summary */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
          <Card className="p-4 sm:p-5 space-y-3">
            <SeatVisionViewer
              geometry={geometry}
              seats={seats}
              selectedSeatIds={selectedIds}
              focusedSeat={focusedSeat}
              onSelectPreviewSeat={setFocusedSeat}
            />
            <Link
              to={`/shows/${show.id}/seatvision`}
              className="inline-flex items-center gap-1.5 text-xs text-[#A78BFA] hover:text-[#EC4899]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Open Dedicated SeatVision Page
            </Link>
          </Card>

          {/* Booking Summary */}
          <Card className="p-5 space-y-4">
            <h2 className="text-base font-bold text-[#F8FAFC]">Booking Summary</h2>

            {selectedSeats.length === 0 ? (
              <p className="text-xs text-[#94A3B8]">No seats selected yet.</p>
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {selectedSeats.map((s) => (
                    <span
                      key={s.id}
                      className="px-2.5 py-1 rounded-lg bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 text-xs font-semibold text-white"
                    >
                      {s.seat_code} (₹{s.price})
                    </span>
                  ))}
                </div>

                <div className="pt-3 border-t border-[#30384A] flex items-center justify-between text-sm">
                  <span className="text-[#94A3B8]">
                    Ticket Subtotal ({selectedSeats.length}{' '}
                    {selectedSeats.length === 1 ? 'seat' : 'seats'})
                  </span>
                  <span className="text-lg font-extrabold text-[#F8FAFC]">₹{subtotal.toFixed(2)}</span>
                </div>
                <p className="text-[11px] text-[#94A3B8]">
                  Taxes and booking fees are calculated on the backend during checkout.
                </p>
              </div>
            )}

            <Button
              className="w-full"
              size="lg"
              disabled={selectedSeats.length === 0}
              onClick={() =>
                navigate(`/checkout/${show.id}`, {
                  state: { seatIds: selectedIds },
                })
              }
            >
              <Ticket className="h-4 w-4" />
              Proceed to Checkout
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
