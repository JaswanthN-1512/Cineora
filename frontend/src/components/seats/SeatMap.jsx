import { useMemo } from 'react';
import { Accessibility, Check, Clock, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useState } from 'react';

const CATEGORY_LABELS = {
  recliner: 'Recliner',
  executive: 'Executive',
  premium: 'Premium',
  regular: 'Regular',
  vip: 'VIP',
};

export function SeatMap({
  seats,
  prices,
  selectedSeatIds,
  onToggleSeat,
  activePreviewSeatId,
  onFocusSeat,
}) {
  const [zoom, setZoom] = useState(1);

  const groupedRows = useMemo(() => {
    const map = new Map();
    for (const seat of seats) {
      if (!map.has(seat.row_label)) {
        map.set(seat.row_label, []);
      }
      map.get(seat.row_label).push(seat);
    }
    return Array.from(map.entries());
  }, [seats]);

  const selectedSet = useMemo(() => new Set(selectedSeatIds), [selectedSeatIds]);

  return (
    <div className="space-y-5">
      {/* Legend + Zoom */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#30384A]">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#94A3B8]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-5 w-5 rounded-md border border-[#475569] bg-[#141824] inline-flex items-center justify-center text-[10px] text-[#F8FAFC]">
              1
            </span>
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-5 w-5 rounded-md bg-[#8B5CF6] border border-[#A78BFA] inline-flex items-center justify-center text-white">
              <Check className="h-3 w-3" />
            </span>
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-5 w-5 rounded-md border border-dashed border-amber-400 bg-amber-500/15 inline-flex items-center justify-center text-amber-300">
              <Clock className="h-3 w-3" />
            </span>
            Held
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-5 w-5 rounded-md bg-[#30384A] border border-[#475569] inline-flex items-center justify-center text-[#94A3B8]">
              <X className="h-3 w-3" />
            </span>
            Booked / Blocked
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-5 w-5 rounded-md border border-[#10B981] bg-[#10B981]/15 inline-flex items-center justify-center text-[#10B981]">
              <Accessibility className="h-3 w-3" />
            </span>
            Wheelchair Accessible
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}
            aria-label="Zoom out seat map"
            className="p-1.5 rounded-lg bg-[#1C2231] border border-[#30384A] text-[#94A3B8] hover:text-white cursor-pointer"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="text-xs text-[#94A3B8] w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.3, +(z + 0.15).toFixed(2)))}
            aria-label="Zoom in seat map"
            className="p-1.5 rounded-lg bg-[#1C2231] border border-[#30384A] text-[#94A3B8] hover:text-white cursor-pointer"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Screen Indicator */}
      <div className="flex flex-col items-center pt-2 pb-4">
        <div className="w-3/4 max-w-md h-2.5 rounded-t-full bg-gradient-to-r from-[#8B5CF6]/40 via-[#F8FAFC]/80 to-[#EC4899]/40 shadow-[0_6px_24px_rgba(139,92,246,0.35)]" />
        <span className="text-[11px] uppercase tracking-[0.25em] text-[#94A3B8] mt-2">
          All eyes this way — Screen
        </span>
      </div>

      {/* Scrollable Seat Grid */}
      <div className="overflow-x-auto pb-4">
        <div
          className="inline-flex flex-col gap-2.5 min-w-full items-center transition-transform origin-top"
          style={{ transform: `scale(${zoom})` }}
        >
          {groupedRows.map(([rowLabel, rowSeats], idx) => {
            const prevCategory = idx > 0 ? groupedRows[idx - 1][1][0]?.category : null;
            const currentCategory = rowSeats[0]?.category;
            const showCategoryHeader = idx === 0 || prevCategory !== currentCategory;

            return (
              <div key={rowLabel} className="flex flex-col items-center gap-1.5">
                {showCategoryHeader && currentCategory && (
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#A78BFA] pt-2 pb-0.5">
                    {CATEGORY_LABELS[currentCategory] || currentCategory} — ₹
                    {prices?.[currentCategory] ?? rowSeats[0]?.price}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <span className="w-6 text-xs font-bold text-[#94A3B8] text-right shrink-0">
                    {rowLabel}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {rowSeats.map((seat) => {
                      const isSelected = selectedSet.has(seat.id);
                      const isHeld = seat.status === 'held';
                      const isUnavailable = seat.status === 'booked' || seat.status === 'blocked';
                      const isPreviewed = activePreviewSeatId === seat.id;

                      let btnClass =
                        'border-[#475569] bg-[#141824] text-[#F8FAFC] hover:border-[#8B5CF6] hover:bg-[#8B5CF6]/15';
                      if (isSelected) {
                        btnClass =
                          'bg-[#8B5CF6] border-[#A78BFA] text-white shadow-md shadow-[#8B5CF6]/30';
                      } else if (isHeld) {
                        btnClass =
                          'border-dashed border-amber-400 bg-amber-500/15 text-amber-300 cursor-not-allowed';
                      } else if (isUnavailable) {
                        btnClass =
                          'bg-[#30384A]/70 border-[#30384A] text-[#64748B] cursor-not-allowed';
                      } else if (seat.is_wheelchair_accessible) {
                        btnClass =
                          'border-[#10B981] bg-[#10B981]/15 text-[#10B981] hover:bg-[#10B981]/25';
                      }

                      return (
                        <div key={seat.id} className="flex items-center">
                          <button
                            type="button"
                            disabled={isUnavailable || isHeld}
                            onClick={() => {
                              onToggleSeat(seat);
                              if (onFocusSeat) onFocusSeat(seat);
                            }}
                            title={`${seat.seat_code} (${seat.category}) — ₹${seat.price} [${seat.status}]`}
                            aria-label={`Seat ${seat.seat_code}, ${seat.category}, ₹${seat.price}, ${
                              isSelected ? 'selected' : seat.status
                            }`}
                            className={`h-8 w-8 rounded-lg border text-[11px] font-semibold flex items-center justify-center transition-all cursor-pointer ${btnClass} ${
                              isPreviewed ? 'ring-2 ring-[#EC4899] ring-offset-1 ring-offset-[#0B0D17]' : ''
                            }`}
                          >
                            {isSelected ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : isHeld ? (
                              <Clock className="h-3.5 w-3.5" />
                            ) : isUnavailable ? (
                              <X className="h-3.5 w-3.5" />
                            ) : seat.is_wheelchair_accessible ? (
                              <Accessibility className="h-3.5 w-3.5" />
                            ) : (
                              seat.seat_number
                            )}
                          </button>
                          {seat.is_aisle_after && <div className="w-5 sm:w-7" aria-hidden="true" />}
                        </div>
                      );
                    })}
                  </div>

                  <span className="w-6 text-xs font-bold text-[#94A3B8] text-left shrink-0">
                    {rowLabel}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
