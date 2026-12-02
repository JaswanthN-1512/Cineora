import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Play, Ticket, Star, Clock, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { Button, Badge } from '../common/UI';
import { Modal } from '../common/Modal';

export function HeroCarousel({ movies }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [trailerMovie, setTrailerMovie] = useState(null);

  useEffect(() => {
    if (!movies || movies.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % movies.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [movies]);

  if (!movies || movies.length === 0) return null;

  const current = movies[activeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + movies.length) % movies.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % movies.length);
  };

  return (
    <section className="relative overflow-hidden border-b border-[#30384A]/80">
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0.4 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0.4 }}
          transition={{ duration: 0.5 }}
          className={`relative bg-gradient-to-br ${current.backdropGradient} py-14 sm:py-20 lg:py-24`}
        >
          {/* Subtle ambient radial accents */}
          <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-[#8B5CF6]/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#EC4899]/10 blur-3xl" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="pink">
                  <Sparkles className="h-3 w-3" />
                  Featured Premiere
                </Badge>
                <Badge variant="accent">{current.language}</Badge>
                <Badge>{current.certification}</Badge>
                {current.genres.map((g) => (
                  <Badge key={g}>{g}</Badge>
                ))}
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#F8FAFC] leading-[1.1]">
                {current.title}
              </h1>

              <p className="text-base sm:text-lg text-[#94A3B8] max-w-2xl leading-relaxed">
                {current.description}
              </p>

              <div className="flex flex-wrap items-center gap-5 text-sm text-[#F8FAFC]">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Star className="h-4 w-4 text-[#F59E0B] fill-[#F59E0B]" />
                  {current.rating.toFixed(1)} / 10
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#94A3B8]">
                  <Clock className="h-4 w-4 text-[#8B5CF6]" />
                  {current.duration}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to={`/movies/${current.id}`}>
                  <Button size="lg">
                    <Ticket className="h-5 w-5" />
                    Book Tickets
                  </Button>
                </Link>
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => setTrailerMovie(current)}
                >
                  <Play className="h-5 w-5 text-[#EC4899]" />
                  Watch Trailer
                </Button>
              </div>
            </div>

            {/* Right Visual Poster Card */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div
                className={`relative w-64 sm:w-72 aspect-[2/3] rounded-2xl bg-gradient-to-br ${current.posterGradient} border border-[#30384A] shadow-2xl p-6 flex flex-col justify-between overflow-hidden`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-widest text-[#A78BFA]">
                    Cineora Spotlight
                  </span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#0B0D17]/70 text-white">
                    {current.certification}
                  </span>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-[#94A3B8] italic">"{current.tagline}"</p>
                  <h2 className="text-2xl font-extrabold text-white">{current.title}</h2>
                  <p className="text-xs text-[#CBD5E1]">
                    {current.language} • {current.duration}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Carousel Controls */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-5 pt-3 flex items-center justify-between bg-[#0B0D17]">
        <div className="flex items-center gap-2">
          {movies.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Show hero slide ${idx + 1}: ${m.title}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === activeIndex ? 'w-8 bg-[#8B5CF6]' : 'w-2.5 bg-[#30384A] hover:bg-[#94A3B8]'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous featured movie"
            className="p-2 rounded-xl bg-[#141824] border border-[#30384A] text-[#94A3B8] hover:text-white hover:border-[#8B5CF6] transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next featured movie"
            className="p-2 rounded-xl bg-[#141824] border border-[#30384A] text-[#94A3B8] hover:text-white hover:border-[#8B5CF6] transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Trailer Modal */}
      <Modal
        isOpen={Boolean(trailerMovie)}
        onClose={() => setTrailerMovie(null)}
        title={trailerMovie ? `${trailerMovie.title} — Trailer Preview` : 'Trailer'}
      >
        {trailerMovie && (
          <div className="space-y-4">
            <div className="aspect-video w-full rounded-xl bg-[#0B0D17] border border-[#30384A] flex flex-col items-center justify-center p-6 text-center">
              <Play className="h-12 w-12 text-[#8B5CF6] mb-3" />
              <p className="text-base font-semibold text-[#F8FAFC]">
                {trailerMovie.title} — Official Demo Trailer
              </p>
              <p className="text-sm text-[#94A3B8] mt-1 max-w-md">
                {trailerMovie.description}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setTrailerMovie(null)}>
                Close
              </Button>
              <Link to={`/movies/${trailerMovie.id}`} onClick={() => setTrailerMovie(null)}>
                <Button>Book Tickets</Button>
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
