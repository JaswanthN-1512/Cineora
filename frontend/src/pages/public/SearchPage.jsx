import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { fetchMovies } from '../../api/movies';
import { MovieCard } from '../../components/movies/MovieCard';
import { Skeleton } from '../../components/common/UI';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const [queryText, setQueryText] = useState(initialQ);

  useEffect(() => {
    setQueryText(searchParams.get('q') || '');
  }, [searchParams]);

  const { data, isLoading } = useQuery({
    queryKey: ['movies', 'search', initialQ],
    queryFn: () => fetchMovies({ q: initialQ || undefined, page_size: 24 }),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = queryText.trim();
    setSearchParams(trimmed ? { q: trimmed } : {});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-[#F8FAFC]">Search Cineora</h1>
        <p className="text-sm text-[#94A3B8] mt-1">Find movies by title, synopsis, or director.</p>
      </div>

      <form onSubmit={handleSubmit} className="relative max-w-xl">
        <Search className="h-5 w-5 text-[#94A3B8] absolute left-3.5 top-3" />
        <input
          type="search"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Search movies..."
          className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-[#141824] border border-[#30384A] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
        />
      </form>

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[2/3]" />
          ))}
        </div>
      ) : data?.items?.length ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
          {data.items.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-[#141824] border border-[#30384A] p-8 text-center text-sm text-[#94A3B8]">
          No movies found{initialQ ? ` for "${initialQ}"` : ''}.
        </div>
      )}
    </div>
  );
}
