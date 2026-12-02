import { Link } from 'react-router-dom';
import { Star, Clock, Calendar, Ticket } from 'lucide-react';
import { Card, Badge, Button } from '../common/UI';
import { PosterImage } from '../common/PosterImage';
import { formatDuration } from '../../api/movies';

export function MovieCard({ movie, isComingSoon = false, showPopularity = false }) {
  const language = movie.original_language || movie.language;
  const durationText = movie.duration || formatDuration(movie.duration_minutes);
  const releaseDate = movie.release_date || movie.releaseDate;
  const popularity = movie.popularity_score ?? movie.demoPopularityScore;
  const posterSrc = movie.poster_url || movie.posterUrl;
  const comingSoonFlag = isComingSoon || movie.status === 'coming_soon';
  const canBook = Boolean(movie.has_active_shows || movie.hasShows) && !comingSoonFlag;

  return (
    <Card hover className="overflow-hidden flex flex-col h-full">
      <Link to={`/movies/${movie.id}`} className="relative aspect-[2/3] w-full overflow-hidden bg-[#1C2231] block">
        <PosterImage
          src={posterSrc}
          alt={movie.title}
          gradient={movie.gradient || 'from-[#8B5CF6]/35 to-[#EC4899]/25'}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D17] via-transparent to-transparent opacity-80" />

        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <Badge variant="accent">{language}</Badge>
          {movie.certification && (
            <span className="px-2 py-0.5 rounded-md bg-[#0B0D17]/80 border border-[#30384A] text-[11px] font-semibold text-[#F8FAFC]">
              {movie.certification}
            </span>
          )}
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
          {!comingSoonFlag && movie.rating ? (
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B0D17]/85 border border-[#30384A] text-xs font-semibold text-[#F8FAFC]">
              <Star className="h-3.5 w-3.5 text-[#F59E0B] fill-[#F59E0B]" />
              <span>{movie.rating.toFixed(1)}</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B0D17]/85 border border-[#30384A] text-xs font-medium text-[#A78BFA]">
              <Calendar className="h-3.5 w-3.5" />
              <span>{releaseDate || 'TBA'}</span>
            </div>
          )}

          {showPopularity && popularity != null && (
            <span className="px-2 py-1 rounded-lg bg-[#EC4899]/20 border border-[#EC4899]/40 text-[11px] font-semibold text-[#F472B6]">
              Demo Score {popularity}
            </span>
          )}
        </div>
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <Link to={`/movies/${movie.id}`}>
            <h3 className="text-base font-bold text-[#F8FAFC] line-clamp-1 hover:text-[#A78BFA] transition-colors">
              {movie.title}
            </h3>
          </Link>
          <p className="text-xs text-[#94A3B8] mt-1 line-clamp-1">
            {(movie.genres || []).join(' • ')}
          </p>
          {durationText && (
            <p className="inline-flex items-center gap-1 text-xs text-[#94A3B8] mt-1.5">
              <Clock className="h-3.5 w-3.5" />
              {durationText}
            </p>
          )}
        </div>

        <Link to={`/movies/${movie.id}`} className="block">
          {canBook ? (
            <Button size="sm" className="w-full">
              <Ticket className="h-4 w-4" />
              Book Tickets
            </Button>
          ) : (
            <Button size="sm" variant="secondary" className="w-full">
              View Details
            </Button>
          )}
        </Link>
      </div>
    </Card>
  );
}
