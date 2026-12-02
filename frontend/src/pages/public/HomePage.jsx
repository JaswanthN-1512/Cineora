import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Globe2, Tag } from 'lucide-react';
import { useCity } from '../../context/CityContext';
import { fetchNowShowingMovies, fetchComingSoonMovies } from '../../api/movies';
import { fetchTheatres } from '../../api/theatres';
import {
  HERO_MOVIES,
  NOW_SHOWING_MOVIES,
  COMING_SOON_MOVIES,
  FEATURED_CINEMAS,
  LANGUAGES,
  GENRES,
} from '../../data/demoShowcase';
import { HeroCarousel } from '../../components/movies/HeroCarousel';
import { MovieCard } from '../../components/movies/MovieCard';
import { CinemaCard } from '../../components/theatres/CinemaCard';
import { SeatVisionShowcase } from '../../components/seatvision/SeatVisionShowcase';
import { SectionHeader } from '../../components/common/SectionHeader';

export function HomePage() {
  const { selectedCity } = useCity();
  const [selectedLanguage, setSelectedLanguage] = useState('All');
  const [selectedGenre, setSelectedGenre] = useState('All');

  const { data: apiNowShowing } = useQuery({
    queryKey: ['movies', 'now-showing'],
    queryFn: () => fetchNowShowingMovies(),
    retry: 1,
  });

  const { data: apiComingSoon } = useQuery({
    queryKey: ['movies', 'coming-soon'],
    queryFn: fetchComingSoonMovies,
    retry: 1,
  });

  const { data: apiTheatres } = useQuery({
    queryKey: ['theatres', { city: selectedCity }],
    queryFn: () => fetchTheatres({ city: selectedCity }),
    retry: 1,
  });

  const nowShowingSource = apiNowShowing?.length ? apiNowShowing : NOW_SHOWING_MOVIES;
  const comingSoonSource = apiComingSoon?.length ? apiComingSoon : COMING_SOON_MOVIES;

  const filteredNowShowing = useMemo(() => {
    return nowShowingSource.filter((movie) => {
      const lang = movie.original_language || movie.language;
      const langOk = selectedLanguage === 'All' || lang === selectedLanguage;
      const genreOk = selectedGenre === 'All' || (movie.genres || []).includes(selectedGenre);
      return langOk && genreOk;
    });
  }, [nowShowingSource, selectedLanguage, selectedGenre]);

  const trendingMovies = useMemo(() => {
    return [...nowShowingSource]
      .sort((a, b) => (b.popularity_score ?? b.demoPopularityScore ?? 0) - (a.popularity_score ?? a.demoPopularityScore ?? 0))
      .slice(0, 4);
  }, [nowShowingSource]);

  const cityCinemas = useMemo(() => {
    if (apiTheatres?.length) return apiTheatres;
    const matching = FEATURED_CINEMAS.filter((c) => c.city === selectedCity);
    return matching.length > 0 ? matching : FEATURED_CINEMAS.slice(0, 4);
  }, [apiTheatres, selectedCity]);

  return (
    <div>
      {/* Section 1: Cinematic Hero */}
      <HeroCarousel movies={HERO_MOVIES} />

      {/* Section 2: Now Showing */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <SectionHeader
          title="Now Showing"
          subtitle={`Movies playing in ${selectedCity} (Demo Seed Showcase)`}
          actionLabel="Explore All Movies"
          actionTo="/movies"
        />
        {filteredNowShowing.length === 0 ? (
          <div className="rounded-2xl bg-[#141824] border border-[#30384A] p-8 text-center">
            <p className="text-sm text-[#94A3B8]">
              No movies match the selected language ({selectedLanguage}) and genre ({selectedGenre}).
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedLanguage('All');
                setSelectedGenre('All');
              }}
              className="mt-3 text-sm font-medium text-[#8B5CF6] hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
            {filteredNowShowing.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>
        )}
      </section>

      {/* Section 5 & 6: Explore by Language & Genre */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="rounded-2xl bg-[#141824] border border-[#30384A] p-6 space-y-6">
          {/* Explore by Language */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Globe2 className="h-4 w-4 text-[#8B5CF6]" />
              <h2 className="text-base font-bold text-[#F8FAFC]">Explore by Language</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {['All', ...LANGUAGES].map((lang) => {
                const active = selectedLanguage === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setSelectedLanguage(lang)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#8B5CF6] border-[#8B5CF6] text-white'
                        : 'bg-[#1C2231] border-[#30384A] text-[#94A3B8] hover:text-white hover:border-[#8B5CF6]/50'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Explore by Genre */}
          <div className="pt-4 border-t border-[#30384A]">
            <div className="flex items-center gap-2 mb-3">
              <Tag className="h-4 w-4 text-[#EC4899]" />
              <h2 className="text-base font-bold text-[#F8FAFC]">Explore by Genre</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {['All', ...GENRES].map((genre) => {
                const active = selectedGenre === genre;
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => setSelectedGenre(genre)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EC4899] border-[#EC4899] text-white'
                        : 'bg-[#1C2231] border-[#30384A] text-[#94A3B8] hover:text-white hover:border-[#EC4899]/50'
                    }`}
                  >
                    {genre}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Trending Movies */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <SectionHeader
          title="Trending Movies"
          subtitle="Ranked by documented Demo Popularity Score"
          badge="Demo Data"
          actionLabel="View All"
          actionTo="/movies"
        />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5">
          {trendingMovies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} showPopularity />
          ))}
        </div>
      </section>

      {/* Section 3: Coming Soon */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <SectionHeader
          title="Coming Soon"
          subtitle="Upcoming releases — booking opens once theatre showtimes are configured"
          actionLabel="All Upcoming"
          actionTo="/coming-soon"
        />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5">
          {comingSoonSource.map((movie) => (
            <MovieCard key={movie.id} movie={movie} isComingSoon />
          ))}
        </div>
      </section>

      {/* Section 7: Featured Cinemas */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <SectionHeader
          title={`Featured Cinemas in ${selectedCity}`}
          subtitle="Configured demonstration multiplexes with SeatVision support"
          actionLabel="All Cinemas"
          actionTo="/cinemas"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {cityCinemas.map((cinema) => (
            <CinemaCard key={cinema.id} cinema={cinema} />
          ))}
        </div>
      </section>

      {/* Section 8: SeatVision Feature Showcase */}
      <SeatVisionShowcase />
    </div>
  );
}
