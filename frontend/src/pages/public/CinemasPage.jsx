import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Building2, Search, AlertTriangle } from 'lucide-react';
import { fetchTheatres } from '../../api/theatres';
import { CITIES, useCity } from '../../context/CityContext';
import { CinemaCard } from '../../components/theatres/CinemaCard';
import { Button, Skeleton } from '../../components/common/UI';

const FACILITY_FILTERS = [
  'All',
  'Dolby Atmos',
  'Recliner Seating',
  '3D',
  'Wheelchair Accessible',
  'Parking',
];

export function CinemasPage() {
  const { selectedCity } = useCity();
  const [cityFilter, setCityFilter] = useState(selectedCity);
  const [facility, setFacility] = useState('All');
  const [q, setQ] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['theatres', { city: cityFilter, facility, q }],
    queryFn: () =>
      fetchTheatres({
        city: cityFilter === 'All' ? undefined : cityFilter,
        facility: facility === 'All' ? undefined : facility,
        q: q || undefined,
      }),
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex items-center gap-3">
        <Building2 className="h-7 w-7 text-[#8B5CF6]" />
        <div>
          <h1 className="text-3xl font-extrabold text-[#F8FAFC]">Cinemas</h1>
          <p className="text-sm text-[#94A3B8]">
            Discover Cineora-configured multiplexes and inspect their SeatVision-ready screens.
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-[#141824] border border-[#30384A] p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-3" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search theatre or area..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
          />
        </div>

        <select
          aria-label="Filter by city"
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
        >
          <option value="All">All Cities</option>
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by facility"
          value={facility}
          onChange={(e) => setFacility(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
        >
          {FACILITY_FILTERS.map((f) => (
            <option key={f} value={f}>
              {f === 'All' ? 'All Facilities' : f}
            </option>
          ))}
        </select>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-2xl bg-[#141824] border border-[#EC4899]/40 p-8 text-center space-y-3">
          <AlertTriangle className="h-8 w-8 text-[#EC4899] mx-auto" />
          <p className="text-sm text-[#F8FAFC]">Unable to load cinemas.</p>
          <Button size="sm" variant="secondary" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      {data && data.length === 0 && (
        <div className="rounded-2xl bg-[#141824] border border-[#30384A] p-8 text-center text-sm text-[#94A3B8]">
          No cinemas match your filters.
        </div>
      )}

      {data && data.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.map((cinema) => (
            <CinemaCard key={cinema.id} cinema={cinema} />
          ))}
        </div>
      )}
    </div>
  );
}
