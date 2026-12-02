import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Star, Clock, Calendar, Play, Users, Ticket, ArrowLeft } from 'lucide-react';
import { fetchMovieDetails, formatDuration } from '../../api/movies';
import { Badge, Button, Card, Skeleton } from '../../components/common/UI';
import { PosterImage } from '../../components/common/PosterImage';
import { Modal } from '../../components/common/Modal';
import { MovieCard } from '../../components/movies/MovieCard';

export function MovieDetailsPage() {
  const { id } = useParams();
  const [trailerOpen, setTrailerOpen] = useState(false);

  const { data: movie, isLoading, isError } = useQuery({
    queryKey: ['movie', id],
    queryFn: () => fetchMovieDetails(id),
  });

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <Skeleton className="h-72 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (isError || !movie) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#F8FAFC]">Movie Not Found</h1>
        <Link to="/movies">
          <Button variant="secondary">
            <ArrowLeft className="h-4 w-4" />
            Back to Movies
          </Button>
        </Link>
      </div>
    );
  }

  const isComingSoon = movie.status === 'coming_soon';

  return (
    <div className="pb-12">
      {/* Banner */}
      <section className="bg-gradient-to-br from-[#1a103d] via-[#0B0D17] to-[#141824] border-b border-[#30384A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-4 lg:col-span-3">
            <div className="aspect-[2/3] rounded-2xl overflow-hidden border border-[#30384A] shadow-2xl">
              <PosterImage src={movie.poster_url} alt={movie.title} />
            </div>
          </div>

          <div className="md:col-span-8 lg:col-span-9 space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant="accent">{movie.original_language}</Badge>
              <Badge>{movie.certification}</Badge>
              {movie.genres.map((g) => (
                <Badge key={g}>{g}</Badge>
              ))}
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#F8FAFC]">{movie.title}</h1>

            <div className="flex flex-wrap items-center gap-5 text-sm text-[#94A3B8]">
              {movie.rating && (
                <span className="inline-flex items-center gap-1.5 text-[#F8FAFC] font-semibold">
                  <Star className="h-4 w-4 text-[#F59E0B] fill-[#F59E0B]" />
                  {movie.rating.toFixed(1)} / 10
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#8B5CF6]" />
                {formatDuration(movie.duration_minutes)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[#EC4899]" />
                Release: {movie.release_date}
              </span>
            </div>

            <p className="text-base text-[#CBD5E1] max-w-3xl leading-relaxed">{movie.synopsis}</p>

            <div className="text-sm text-[#94A3B8]">
              <span className="text-[#F8FAFC] font-medium">Director:</span> {movie.director} •{' '}
              <span className="text-[#F8FAFC] font-medium">Languages:</span>{' '}
              {movie.available_languages.join(', ')}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              {!isComingSoon && movie.has_active_shows ? (
                <Link to={`/movies/${movie.id}/showtimes`}>
                  <Button size="lg">
                    <Ticket className="h-5 w-5" />
                    Select Theatre & Showtime
                  </Button>
                </Link>
              ) : (
                <Button size="lg" variant="secondary" disabled>
                  <Ticket className="h-5 w-5" />
                  {isComingSoon ? 'Coming Soon — Booking Not Open' : 'Showtimes Pending Configuration'}
                </Button>
              )}

              <Button size="lg" variant="outline" onClick={() => setTrailerOpen(true)}>
                <Play className="h-5 w-5 text-[#EC4899]" />
                Watch Trailer
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Cast */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-5">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-[#8B5CF6]" />
          <h2 className="text-xl font-bold text-[#F8FAFC]">Cast & Crew</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {movie.cast.map((member) => (
            <Card key={member.id} className="p-4">
              <p className="text-sm font-bold text-[#F8FAFC]">{member.actor_name}</p>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                {member.character_name ? `as ${member.character_name}` : member.role_type}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* Recommendations */}
      {movie.recommendations?.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
          <h2 className="text-xl font-bold text-[#F8FAFC]">Recommended For You</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            {movie.recommendations.map((rec) => (
              <MovieCard key={rec.id} movie={rec} />
            ))}
          </div>
        </section>
      )}

      <Modal isOpen={trailerOpen} onClose={() => setTrailerOpen(false)} title={`${movie.title} — Trailer`}>
        <div className="aspect-video w-full rounded-xl bg-[#0B0D17] border border-[#30384A] flex flex-col items-center justify-center p-6 text-center">
          <Play className="h-12 w-12 text-[#8B5CF6] mb-3" />
          <p className="text-base font-semibold text-[#F8FAFC]">{movie.title} — Demo Trailer</p>
          <p className="text-xs text-[#94A3B8] mt-1 max-w-md">{movie.synopsis}</p>
        </div>
      </Modal>
    </div>
  );
}
