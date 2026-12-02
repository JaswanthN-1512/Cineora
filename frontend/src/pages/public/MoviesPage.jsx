import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, SlidersHorizontal, AlertTriangle } from 'lucide-react';
import { fetchMovies } from '../../api/movies';
import { LANGUAGES, GENRES } from '../../data/demoShowcase';
import { MovieCard } from '../../components/movies/MovieCard';
import { Button, Skeleton } from '../../components/common/UI';

export function MoviesPage() {
  const [language, setLanguage] = useState('');
  const [genre, setGenre] = useState('');
  const [sort, setSort] = useState('popularity');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['movies', { status: 'now_showing', language, genre, sort, q, page }],
    queryFn: () =>
      fetchMovies({
        status: 'now_showing',
        language: language || undefined,
        genre: genre || undefined,
        sort,
        q: q || undefined,
        page,
        page_size: 12,
      }),
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#F8FAFC]">Now Showing</h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            Browse movies, filter by language or genre, and inspect full details.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#8B5CF6]" />
          <select
            aria-label="Sort movies"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-[#141824] border border-[#30384A] text-sm text-[#F8FAFC]"
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="rating">Sort: Rating</option>
            <option value="release_date">Sort: Release Date</option>
            <option value="title">Sort: Title (A-Z)</option>
          </select>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-[#141824] border border-[#30384A] p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-3" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search by title or director..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
          />
        </div>

        <select
          aria-label="Filter by language"
          value={language}
          onChange={(e) => {
            setLanguage(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
        >
          <option value="">All Languages</option>
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by genre"
          value={genre}
          onChange={(e) => {
            setGenre(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
        >
          <option value="">All Genres</option>
          {GENRES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </div>

      {/* Content */}
      {isLoading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="aspect-[2/3]" />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-2xl bg-[#141824] border border-[#EC4899]/40 p-8 text-center space-y-3">
          <AlertTriangle className="h-8 w-8 text-[#EC4899] mx-auto" />
          <p className="text-sm text-[#F8FAFC]">Unable to load movies from the API.</p>
          <Button size="sm" variant="secondary" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      {data && data.items.length === 0 && (
        <div className="rounded-2xl bg-[#141824] border border-[#30384A] p-10 text-center space-y-3">
          <p className="text-sm text-[#94A3B8]">No movies match your current filters.</p>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setLanguage('');
              setGenre('');
              setQ('');
              setPage(1);
            }}
          >
            Clear Filters
          </Button>
        </div>
      )}

      {data && data.items.length > 0 && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
            {data.items.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>

          {data.total_pages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <Button
                size="sm"
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="text-xs text-[#94A3B8]">
                Page {data.page} of {data.total_pages}
              </span>
              <Button
                size="sm"
                variant="secondary"
                disabled={page >= data.total_pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
