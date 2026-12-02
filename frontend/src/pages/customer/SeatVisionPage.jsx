import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { fetchShowSeats } from '../../api/seats';
import { SeatVisionViewer } from '../../components/seatvision/SeatVisionViewer';
import { Button, Card, Skeleton } from '../../components/common/UI';

export function SeatVisionPage() {
  const { showId } = useParams();
  const [focusedSeat, setFocusedSeat] = useState(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['show-seats', showId],
    queryFn: () => fetchShowSeats(showId),
  });

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10">
        <Skeleton className="h-[460px] w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-lg font-bold text-[#F8FAFC]">Unable to load SeatVision auditorium.</p>
        <Link to="/movies">
          <Button variant="secondary">Back to Movies</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to={`/shows/${showId}/seats`}
            className="inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-white mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Seat Selection
          </Link>
          <h1 className="text-2xl font-extrabold text-[#F8FAFC]">
            {data.show.movie_title} — {data.show.screen_name}
          </h1>
        </div>
      </div>

      <Card className="p-5 sm:p-6">
        <SeatVisionViewer
          geometry={data.geometry}
          seats={data.seats}
          focusedSeat={focusedSeat}
          onSelectPreviewSeat={setFocusedSeat}
        />
      </Card>
    </div>
  );
}
