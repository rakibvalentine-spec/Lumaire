import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { formatDateDisplay, formatDateISO, formatTimeDisplay, parseDateISO } from '../../lib/calendarUtils';
import { Booking } from '../../types/studio';
import { adminFetchBookings } from '../lib/firestoreAdmin';
import { useToast } from '../ToastContext';

const HOURS = Array.from({ length: 12 }, (_, i) => `${String(i + 8).padStart(2, '0')}:00`);

export function CalendarPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'week' | 'day'>('week');
  const [anchorDate, setAnchorDate] = useState(() => formatDateISO(new Date()));

  useEffect(() => {
    adminFetchBookings()
      .then(setBookings)
      .catch((err) =>
        showToast(err instanceof Error ? err.message : 'Unable to load calendar.', 'error')
      )
      .finally(() => setLoading(false));
  }, []);

  const visibleDays = useMemo(() => {
    const base = parseDateISO(anchorDate);
    if (viewMode === 'day') {
      return [anchorDate];
    }
    const start = new Date(base);
    start.setDate(base.getDate() - base.getDay());
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(start);
      d.setDate(start.getDate() + idx);
      return formatDateISO(d);
    });
  }, [anchorDate, viewMode]);

  const shiftRange = (dir: -1 | 1) => {
    const d = parseDateISO(anchorDate);
    d.setDate(d.getDate() + (viewMode === 'week' ? dir * 7 : dir));
    setAnchorDate(formatDateISO(d));
  };

  if (loading) {
    return (
      <div className="p-12 flex items-center justify-center gap-2 text-sm text-[#666666]">
        <Loader2 className="w-5 h-5 animate-spin text-[#111111]" />
        <span>Loading calendar schedule...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Calendar Controls */}
      <div className="bg-white border border-[#E4E4E7] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftRange(-1)}
            aria-label="Previous"
            className="w-9 h-9 border border-[#E4E4E7] inline-flex items-center justify-center hover:border-[#111111] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => setAnchorDate(formatDateISO(new Date()))}
            className="px-4 py-2 border border-[#E4E4E7] text-xs font-medium uppercase tracking-[0.14em] text-[#111111] hover:border-[#111111] cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => shiftRange(1)}
            aria-label="Next"
            className="w-9 h-9 border border-[#E4E4E7] inline-flex items-center justify-center hover:border-[#111111] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <span className="ml-2 font-display text-base sm:text-lg font-bold uppercase text-[#111111]">
            {viewMode === 'day'
              ? formatDateDisplay(anchorDate)
              : `${formatDateDisplay(visibleDays[0])} — ${formatDateDisplay(visibleDays[6])}`}
          </span>
        </div>

        <div className="inline-flex border border-[#E4E4E7] bg-[#F5F5F6]">
          <button
            type="button"
            onClick={() => setViewMode('day')}
            className={`px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] cursor-pointer ${
              viewMode === 'day' ? 'bg-[#111111] text-white' : 'text-[#666666] hover:text-[#111111]'
            }`}
          >
            Day View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('week')}
            className={`px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] cursor-pointer ${
              viewMode === 'week' ? 'bg-[#111111] text-white' : 'text-[#666666] hover:text-[#111111]'
            }`}
          >
            Week View
          </button>
        </div>
      </div>

      {/* Grid Schedule */}
      <div className="bg-white border border-[#E4E4E7] overflow-x-auto">
        <div className="min-w-[720px]">
          <div
            className="grid border-b border-[#E4E4E7] bg-[#F5F5F6]"
            style={{
              gridTemplateColumns: `80px repeat(${visibleDays.length}, minmax(0, 1fr))`,
            }}
          >
            <div className="p-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#666666]">
              Time
            </div>
            {visibleDays.map((dayISO) => (
              <div
                key={dayISO}
                className="p-3 text-xs font-semibold text-[#111111] border-l border-[#E4E4E7]"
              >
                {formatDateDisplay(dayISO)}
              </div>
            ))}
          </div>

          {HOURS.map((hour) => {
            const hourPrefix = hour.slice(0, 2);
            return (
              <div
                key={hour}
                className="grid border-b border-[#E4E4E7] min-h-[68px]"
                style={{
                  gridTemplateColumns: `80px repeat(${visibleDays.length}, minmax(0, 1fr))`,
                }}
              >
                <div className="p-2.5 text-xs text-[#666666] tabular-nums">
                  {formatTimeDisplay(hour)}
                </div>
                {visibleDays.map((dayISO) => {
                  const slotBookings = bookings.filter(
                    (b) =>
                      b.date === dayISO &&
                      b.status !== 'cancelled' &&
                      b.time.slice(0, 2) === hourPrefix
                  );
                  return (
                    <div
                      key={`${dayISO}_${hour}`}
                      className="p-1.5 border-l border-[#E4E4E7] space-y-1"
                    >
                      {slotBookings.map((bk) => (
                        <div
                          key={bk.id}
                          className={`p-2 text-xs border ${
                            bk.status === 'confirmed'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                              : bk.status === 'completed'
                              ? 'bg-[#F5F5F6] border-[#E4E4E7] text-[#111111]'
                              : 'bg-[#2B1E16] border-[#2B1E16] text-white'
                          }`}
                        >
                          <div className="font-semibold truncate">
                            {formatTimeDisplay(bk.time)} · {bk.customerName}
                          </div>
                          <div className="truncate opacity-80">
                            {bk.serviceName} ({bk.staffName})
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
