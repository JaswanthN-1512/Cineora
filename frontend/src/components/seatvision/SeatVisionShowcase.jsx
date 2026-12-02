import { lazy, Suspense, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Sparkles, MonitorPlay, ArrowRight } from 'lucide-react';
import { Button, Badge } from '../common/UI';

const SeatVisionMiniScene = lazy(() => import('./SeatVisionMiniScene'));

function hasWebGLSupport() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export function SeatVisionShowcase() {
  const [preset, setPreset] = useState('middle');
  const [webglAvailable, setWebglAvailable] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setWebglAvailable(hasWebGLSupport());
    if (window.matchMedia) {
      setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
  }, []);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <div className="rounded-3xl bg-gradient-to-br from-[#141824] via-[#171B2B] to-[#1C2231] border border-[#30384A] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-2xl">
        {/* Info */}
        <div className="lg:col-span-5 space-y-5">
          <Badge variant="accent">
            <Sparkles className="h-3.5 w-3.5" />
            Signature 3D Feature
          </Badge>
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#F8FAFC]">
            Cineora SeatVision
          </h2>
          <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
            Never guess your viewing angle again. Preview an approximate 3D cinema screen
            perspective directly from your selected row and seat before confirming your tickets.
          </p>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'front', label: 'Front Row (Row A)' },
              { id: 'middle', label: 'Middle Row (Row C)' },
              { id: 'back', label: 'Back Row (Row E)' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPreset(item.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  preset === item.id
                    ? 'bg-[#8B5CF6]/20 border-[#8B5CF6] text-white'
                    : 'bg-[#0B0D17]/70 border-[#30384A] text-[#94A3B8] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="pt-2">
            <Link to="/movies">
              <Button size="lg">
                <Eye className="h-5 w-5" />
                See Your View Before You Book
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <p className="text-[11px] text-[#94A3B8]">
            Label: Approximate 3D Seat Perspective based on configured auditorium geometry.
          </p>
        </div>

        {/* 3D Preview Viewport */}
        <div className="lg:col-span-7">
          <div className="relative h-72 sm:h-88 w-full rounded-2xl overflow-hidden border border-[#30384A] bg-[#0B0D17]">
            {webglAvailable ? (
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center text-sm text-[#94A3B8]">
                    Loading 3D SeatVision Preview...
                  </div>
                }
              >
                <SeatVisionMiniScene preset={preset} reducedMotion={reducedMotion} />
              </Suspense>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#141824] to-[#0B0D17]">
                <MonitorPlay className="h-12 w-12 text-[#8B5CF6] mb-3" />
                <p className="text-sm font-semibold text-[#F8FAFC]">
                  2D Perspective Fallback — {preset.toUpperCase()} ROW
                </p>
                <p className="text-xs text-[#94A3B8] mt-1 max-w-sm">
                  WebGL is unavailable in this environment. In a WebGL-capable browser, SeatVision
                  renders an interactive 3D auditorium view.
                </p>
              </div>
            )}

            <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#0B0D17]/80 border border-[#30384A] text-[11px] font-medium text-[#F8FAFC]">
              Approximate 3D Seat Perspective • {preset.toUpperCase()}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
