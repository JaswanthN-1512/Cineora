import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Phone, Monitor, Clock, ArrowLeft } from 'lucide-react';
import { fetchTheatreDetails, formatShowTime, formatShowDate } from '../../api/theatres';
import { Badge, Button, Card, Skeleton } from '../../components/common/UI';

export function TheatreDetailsPage() {
  const { id } = useParams();

  const { data: theatre, isLoading, isError } = useQuery({
    queryKey: ['theatre', id],
    queryFn: () => fetchTheatreDetails(id),
  });

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-5">
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !theatre) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#F8FAFC]">Theatre Not Found</h1>
        <Link to="/cinemas">
          <Button variant="secondary">
            <ArrowLeft className="h-4 w-4" />
            Back to Cinemas
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <Card className="p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">{theatre.name}</h1>
            <p className="inline-flex items-center gap-1.5 text-sm text-[#94A3B8]">
              <MapPin className="h-4 w-4 text-[#EC4899]" />
              {theatre.address}
            </p>
            {theatre.contact_phone && (
              <p className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] block">
                <Phone className="h-3.5 w-3.5 text-[#8B5CF6]" />
                {theatre.contact_phone}
              </p>
            )}
          </div>
          <Badge variant="success">{theatre.available_shows_count} Upcoming Shows</Badge>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          {theatre.facilities.map((f) => (
            <Badge key={f} variant="accent">
              {f}
            </Badge>
          ))}
        </div>
      </Card>

      {/* Screens */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#F8FAFC] flex items-center gap-2">
          <Monitor className="h-5 w-5 text-[#8B5CF6]" />
          Auditoriums & Screens
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {theatre.screens.map((screen) => (
            <Card key={screen.id} className="p-4 space-y-1">
              <p className="font-bold text-[#F8FAFC]">{screen.name}</p>
              <p className="text-xs text-[#94A3B8]">
                {screen.seating_capacity} Seats ({screen.row_count} rows × {screen.seats_per_row} seats)
              </p>
              <p className="text-xs text-[#A78BFA]">
                Screen: {screen.screen_width}m × {screen.screen_height}m • SeatVision Ready
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* Upcoming Shows */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#F8FAFC] flex items-center gap-2">
          <Clock className="h-5 w-5 text-[#EC4899]" />
          Scheduled Showtimes
        </h2>

        {theatre.shows.length === 0 ? (
          <Card className="p-6 text-sm text-[#94A3B8]">No upcoming shows scheduled.</Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {theatre.shows.map((show) => (
              <Card key={show.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <Link
                    to={`/movies/${show.movie_id}`}
                    className="font-bold text-[#F8FAFC] hover:text-[#A78BFA]"
                  >
                    {show.movie_title}
                  </Link>
                  <p className="text-xs text-[#94A3B8] mt-1">
                    {show.screen_name} • {show.language} • {show.format}
                  </p>
                  <p className="text-xs text-[#10B981] mt-1">
                    {formatShowDate(show.start_time, show.timezone)} •{' '}
                    {formatShowTime(show.start_time, show.timezone)}
                  </p>
                </div>
                <Link to={`/shows/${show.id}/seats`}>
                  <Button size="sm">Select Seats</Button>
                </Link>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
