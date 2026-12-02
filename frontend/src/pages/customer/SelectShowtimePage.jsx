import { useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Calendar, ArrowLeft } from 'lucide-react';
import { fetchMovieDetails } from '../../api/movies';
import { fetchShows, formatShowDate, formatShowTime } from '../../api/theatres';
import { useCity } from '../../context/CityContext';
import { Badge, Button, Card, Skeleton } from '../../components/common/UI';

export function SelectShowtimePage() {
  const { id } = useParams();
  const { selectedCity } = useCity();

  const { data: movie, isLoading: loadingMovie } = useQuery({
    queryKey: ['movie', id],
    queryFn: () => fetchMovieDetails(id),
  });

  const { data: shows, isLoading: loadingShows } = useQuery({
    queryKey: ['shows', { movie_id: id, city: selectedCity }],
    queryFn: () => fetchShows({ movie_id: id, city: selectedCity }),
  });

  const groupedByTheatre = useMemo(() => {
    if (!shows) return [];
    const map = new Map();
    for (const s of shows) {
      if (!map.has(s.theatre_id)) {
        map.set(s.theatre_id, {
          theatre_id: s.theatre_id,
          theatre_name: s.theatre_name,
          theatre_area: s.theatre_area,
          city_name: s.city_name,
          shows: [],
        });
      }
      map.get(s.theatre_id).shows.push(s);
    }
    return Array.from(map.values());
  }, [shows]);

  if (loadingMovie || loadingShows) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10 space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to={`/movies/${id}`}
            className="inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-white mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Movie Details
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">
            {movie?.title || 'Select Showtime'}
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            Showing theatres in <span className="text-[#F8FAFC] font-medium">{selectedCity}</span>
          </p>
        </div>
        <Badge variant="accent">Select Showtime → Seat Selection</Badge>
      </div>

      {groupedByTheatre.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <Calendar className="h-8 w-8 text-[#8B5CF6] mx-auto" />
          <p className="text-sm text-[#94A3B8]">
            No scheduled shows for this movie in {selectedCity}. Try switching your city in the top bar.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {groupedByTheatre.map((group) => (
            <Card key={group.theatre_id} className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#F8FAFC]">{group.theatre_name}</h2>
                  <p className="inline-flex items-center gap-1 text-xs text-[#94A3B8]">
                    <MapPin className="h-3.5 w-3.5 text-[#EC4899]" />
                    {group.theatre_area}, {group.city_name}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                {group.shows.map((show) => (
                  <Link key={show.id} to={`/shows/${show.id}/seats`}>
                    <div className="px-4 py-2.5 rounded-xl bg-[#1C2231] border border-[#30384A] hover:border-[#8B5CF6] transition-all text-left">
                      <p className="text-sm font-bold text-[#10B981]">
                        {formatShowTime(show.start_time, show.timezone)}
                      </p>
                      <p className="text-[11px] text-[#94A3B8]">
                        {formatShowDate(show.start_time, show.timezone)} • {show.format}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
