import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  Eye,
  Maximize2,
  Minimize2,
  RotateCcw,
  GitCompare,
  MonitorPlay,
} from 'lucide-react';
import { Badge, Button } from '../common/UI';

const SeatVisionCanvas = lazy(() => import('./SeatVisionCanvas'));

function detectWebGL() {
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

export function computeSeatMetrics(seat, geometry) {
  if (!seat) return null;
  const dist = Math.sqrt(seat.pos_x ** 2 + seat.pos_z ** 2);
  const angleDeg = Math.abs((seat.yaw_angle || 0) * (180 / Math.PI));
  const screenW = geometry?.screen_width || 14;
  const fovFill = Math.min(100, Math.round((screenW / Math.max(dist, 2)) * 45));
  return {
    distanceMeters: dist.toFixed(1),
    angleDeg: angleDeg.toFixed(1),
    fovFill,
  };
}

function SeatVision2DFallback({ activeSeat, geometry }) {
  const metrics = computeSeatMetrics(activeSeat, geometry);
  const offsetPercent = activeSeat ? Math.max(-28, Math.min(28, -activeSeat.pos_x * 4)) : 0;
  const scale = activeSeat ? Math.max(0.45, Math.min(1.15, 11 / Math.max(activeSeat.pos_z, 4))) : 0.75;

  return (
    <div className="w-full h-full bg-gradient-to-b from-[#0f1424] to-[#0B0D17] flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div
        className="rounded-lg bg-gradient-to-br from-[#8B5CF6]/40 via-[#e2e8f0]/90 to-[#EC4899]/40 border-2 border-[#30384A] shadow-[0_0_40px_rgba(139,92,246,0.35)] flex items-center justify-center transition-all duration-300"
        style={{
          width: `${Math.round(220 * scale)}px`,
          height: `${Math.round(105 * scale)}px`,
          transform: `translateX(${offsetPercent}%)`,
        }}
      >
        <MonitorPlay className="h-7 w-7 text-[#0B0D17]/70" />
      </div>
      <div className="mt-5 text-center space-y-1">
        <p className="text-xs font-semibold text-[#F8FAFC]">
          2D Fallback Perspective {activeSeat ? `— Seat ${activeSeat.seat_code}` : '— Overview'}
        </p>
        {metrics && (
          <p className="text-[11px] text-[#94A3B8]">
            Est. Distance: {metrics.distanceMeters}m • Viewing Angle: {metrics.angleDeg}° off-center
          </p>
        )}
      </div>
    </div>
  );
}

export function SeatVisionViewer({
  geometry,
  seats = [],
  selectedSeatIds = [],
  focusedSeat = null,
  onSelectPreviewSeat,
  defaultFullscreen = false,
}) {
  const [webglAvailable, setWebglAvailable] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [cameraMode, setCameraMode] = useState('seat'); // 'seat' | 'overview'
  const [resetNonce, setResetNonce] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(defaultFullscreen);
  const [compareMode, setCompareMode] = useState(false);
  const [compareSeatId, setCompareSeatId] = useState(null);
  const [activeSlot, setActiveSlot] = useState('A'); // 'A' | 'B'

  useEffect(() => {
    setWebglAvailable(detectWebGL());
    if (window.matchMedia) {
      setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
  }, []);

  useEffect(() => {
    if (focusedSeat) {
      setCameraMode('seat');
      setActiveSlot('A');
    }
  }, [focusedSeat]);

  // Representative seats from actual configured auditorium seats
  const presets = useMemo(() => {
    if (!seats.length) return [];
    const rows = [...new Set(seats.map((s) => s.row_label))];
    const firstRow = rows[0];
    const midRow = rows[Math.floor(rows.length / 2)];
    const lastRow = rows[rows.length - 1];

    const pickInRow = (rowLabel, mode) => {
      const rowSeats = seats.filter((s) => s.row_label === rowLabel);
      if (!rowSeats.length) return seats[0];
      if (mode === 'left') return rowSeats[0];
      if (mode === 'right') return rowSeats[rowSeats.length - 1];
      return rowSeats[Math.floor(rowSeats.length / 2)];
    };

    return [
      { id: 'front', label: 'Front', seat: pickInRow(firstRow, 'center') },
      { id: 'middle', label: 'Middle', seat: pickInRow(midRow, 'center') },
      { id: 'back', label: 'Back', seat: pickInRow(lastRow, 'center') },
      { id: 'left', label: 'Left Side', seat: pickInRow(midRow, 'left') },
      { id: 'right', label: 'Right Side', seat: pickInRow(midRow, 'right') },
    ];
  }, [seats]);

  const compareSeat = useMemo(
    () => seats.find((s) => s.id === Number(compareSeatId)) || null,
    [seats, compareSeatId]
  );

  const primarySeat = focusedSeat || presets[1]?.seat || seats[0] || null;
  const activeCameraSeat =
    compareMode && activeSlot === 'B' && compareSeat ? compareSeat : primarySeat;

  const metricsA = computeSeatMetrics(primarySeat, geometry);
  const metricsB = computeSeatMetrics(compareSeat, geometry);

  const handlePresetClick = (seat) => {
    setCameraMode('seat');
    setActiveSlot('A');
    if (onSelectPreviewSeat) onSelectPreviewSeat(seat);
  };

  const handleResetCamera = () => {
    setCameraMode('overview');
    setResetNonce((n) => n + 1);
  };

  const viewerContent = (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-[#8B5CF6]" />
          <h3 className="text-sm font-bold text-[#F8FAFC]">Cineora SeatVision</h3>
          <Badge variant="accent">Approximate 3D Seat Perspective</Badge>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant={compareMode ? 'primary' : 'secondary'}
            onClick={() => setCompareMode((v) => !v)}
            title="Compare two seat perspectives"
          >
            <GitCompare className="h-3.5 w-3.5" />
            Compare
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={handleResetCamera}
            title="Reset to auditorium overview"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setIsFullscreen((v) => !v)}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen preview'}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      </div>

      {/* 3D Viewport */}
      <div
        className={`relative w-full rounded-xl overflow-hidden border border-[#30384A] bg-[#0B0D17] ${
          isFullscreen ? 'h-[62vh]' : 'h-64 sm:h-72'
        }`}
      >
        {webglAvailable ? (
          <Suspense
            fallback={
              <div className="w-full h-full flex items-center justify-center text-xs text-[#94A3B8]">
                Loading 3D Auditorium...
              </div>
            }
          >
            <SeatVisionCanvas
              geometry={geometry}
              seats={seats}
              selectedSeatIds={selectedSeatIds}
              activeSeat={activeCameraSeat}
              compareSeat={compareMode ? compareSeat : null}
              cameraMode={cameraMode}
              reducedMotion={reducedMotion}
              resetNonce={resetNonce}
            />
          </Suspense>
        ) : (
          <SeatVision2DFallback
            activeSeat={cameraMode === 'overview' ? null : activeCameraSeat}
            geometry={geometry}
          />
        )}

        <div className="pointer-events-none absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[#0B0D17]/85 border border-[#30384A] text-[11px] font-medium text-[#F8FAFC]">
          {cameraMode === 'overview'
            ? 'Auditorium Overview'
            : activeCameraSeat
              ? `Viewing from Seat ${activeCameraSeat.seat_code} (${activeCameraSeat.category})`
              : 'Select a seat'}
        </div>
      </div>

      {/* Quick Row/Side Presets */}
      {presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-[#94A3B8] mr-1">Quick Views:</span>
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handlePresetClick(p.seat)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                cameraMode === 'seat' && activeCameraSeat?.id === p.seat?.id
                  ? 'bg-[#8B5CF6]/25 border-[#8B5CF6] text-white'
                  : 'bg-[#1C2231] border-[#30384A] text-[#94A3B8] hover:text-white'
              }`}
            >
              {p.label} ({p.seat?.seat_code})
            </button>
          ))}
        </div>
      )}

      {/* Seat Comparison Panel */}
      {compareMode && (
        <div className="rounded-xl bg-[#0B0D17] border border-[#30384A] p-3.5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              className={`p-2.5 rounded-lg border ${
                activeSlot === 'A' ? 'border-[#EC4899] bg-[#EC4899]/10' : 'border-[#30384A]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#F8FAFC]">
                  Seat A: {primarySeat?.seat_code || 'None'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCameraMode('seat');
                    setActiveSlot('A');
                  }}
                  className="text-[11px] text-[#A78BFA] hover:underline cursor-pointer"
                >
                  View A
                </button>
              </div>
              {metricsA && (
                <p className="text-[11px] text-[#94A3B8] mt-1">
                  Dist: {metricsA.distanceMeters}m • Angle: {metricsA.angleDeg}° • Screen Fill:{' '}
                  {metricsA.fovFill}%
                </p>
              )}
            </div>

            <div
              className={`p-2.5 rounded-lg border ${
                activeSlot === 'B' ? 'border-[#10B981] bg-[#10B981]/10' : 'border-[#30384A]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <select
                  aria-label="Select second seat to compare"
                  value={compareSeatId || ''}
                  onChange={(e) => {
                    setCompareSeatId(e.target.value);
                    setCameraMode('seat');
                    setActiveSlot('B');
                  }}
                  className="bg-[#141824] border border-[#30384A] rounded px-2 py-1 text-xs text-[#F8FAFC] flex-1"
                >
                  <option value="">Pick Seat B...</option>
                  {seats.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.seat_code} ({s.category})
                    </option>
                  ))}
                </select>
                {compareSeat && (
                  <button
                    type="button"
                    onClick={() => {
                      setCameraMode('seat');
                      setActiveSlot('B');
                    }}
                    className="text-[11px] text-[#10B981] hover:underline cursor-pointer"
                  >
                    View B
                  </button>
                )}
              </div>
              {metricsB && (
                <p className="text-[11px] text-[#94A3B8] mt-1">
                  Dist: {metricsB.distanceMeters}m • Angle: {metricsB.angleDeg}° • Screen Fill:{' '}
                  {metricsB.fovFill}%
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (isFullscreen) {
    return (
      <div
        className="fixed inset-0 z-50 bg-[#0B0D17]/95 backdrop-blur-md p-4 sm:p-8 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label="Cineora SeatVision Fullscreen"
      >
        <div className="max-w-6xl mx-auto">{viewerContent}</div>
      </div>
    );
  }

  return viewerContent;
}
