import { Link } from 'react-router-dom';
import { MapPin, Sparkles, ArrowRight } from 'lucide-react';
import { Card, Badge, Button } from '../common/UI';

export function CinemaCard({ cinema }) {
  const city = cinema.city_name || cinema.city;
  const showsCount = cinema.available_shows_count ?? cinema.availableShows ?? 0;

  return (
    <Card hover className="p-5 flex flex-col justify-between gap-4 h-full">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#F8FAFC]">{cinema.name}</h3>
            <p className="inline-flex items-center gap-1 text-xs text-[#94A3B8] mt-1">
              <MapPin className="h-3.5 w-3.5 text-[#EC4899]" />
              {cinema.area}, {city}
            </p>
          </div>
          <Badge variant="success">{showsCount} Shows</Badge>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(cinema.facilities || []).slice(0, 4).map((facility) => (
            <span
              key={facility}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1C2231] border border-[#30384A] text-[11px] text-[#94A3B8]"
            >
              <Sparkles className="h-3 w-3 text-[#8B5CF6]" />
              {facility}
            </span>
          ))}
        </div>
      </div>

      <Link to={`/cinemas/${cinema.id}`} className="block">
        <Button variant="secondary" size="sm" className="w-full justify-between">
          <span>View Showtimes</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </Link>
    </Card>
  );
}
