import { useQuery } from '@tanstack/react-query';
import { CalendarClock, AlertTriangle } from 'lucide-react';
import { fetchComingSoonMovies } from '../../api/movies';
import { MovieCard } from '../../components/movies/MovieCard';
import { Button, Skeleton } from '../../components/common/UI';

export function ComingSoonPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['movies', 'coming-soon'],
    queryFn: fetchComingSoonMovies,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex items-center gap-3">
        <CalendarClock className="h-7 w-7 text-[#8B5CF6]" />
        <div>
          <h1 className="text-3xl font-extrabold text-[#F8FAFC]">Coming Soon</h1>
          <p className="text-sm text-[#94A3B8]">
            Upcoming releases. Booking opens only when theatre showtimes are configured.
          </p>
        </div>
      </div>

      {isLoading && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[2/3]" />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-2xl bg-[#141824] border border-[#EC4899]/40 p-8 text-center space-y-3">
          <AlertTriangle className="h-8 w-8 text-[#EC4899] mx-auto" />
          <p className="text-sm text-[#F8FAFC]">Unable to load upcoming movies.</p>
          <Button size="sm" variant="secondary" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      {data && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
          {data.map((movie) => (
            <MovieCard key={movie.id} movie={movie} isComingSoon />
          ))}
        </div>
      )}
    </div>
  );
}
