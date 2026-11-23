import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { BusinessSettings } from '../types/studio';
import { formatDateISO, isDateDisabled } from '../lib/calendarUtils';

interface CustomCalendarProps {
  selectedDate: string;
  onSelectDate: (dateISO: string) => void;
  settings: BusinessSettings;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CustomCalendar({
  selectedDate,
  onSelectDate,
  settings,
}: CustomCalendarProps) {
  const today = useMemo(() => new Date(), []);
  const todayISO = useMemo(() => formatDateISO(today), [today]);

  const [viewYear, setViewYear] = useState(() => {
    if (selectedDate) return Number(selectedDate.split('-')[0]);
    return today.getFullYear();
  });
  const [viewMonth, setViewMonth] = useState(() => {
    if (selectedDate) return Number(selectedDate.split('-')[1]) - 1;
    return today.getMonth();
  });

  const isCurrentMonth =
    viewYear === today.getFullYear() && viewMonth === today.getMonth();

  const monthLabel = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [viewYear, viewMonth]);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number; dateISO: string } | null> = [];

    for (let i = 0; i < firstDayOfMonth; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(viewYear, viewMonth, d);
      cells.push({
        day: d,
        dateISO: formatDateISO(dateObj),
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (isCurrentMonth) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="w-full bg-[#F7F6F4] rounded-[20px] border border-[#E3B77A]/70 p-4 sm:p-5">
      {/* Month Header */}
      <div className="flex items-center justify-between mb-4">
        <button
          type="button"
          onClick={goPrevMonth}
          disabled={isCurrentMonth}
          aria-label="Previous month"
          className="w-10 h-10 rounded-full border border-[#E3B77A] bg-white text-[#4A2508] hover:bg-[#FFF3EA] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8610F]"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <h4 className="font-display text-lg sm:text-xl font-semibold text-[#141414]">
          {monthLabel}
        </h4>

        <button
          type="button"
          onClick={goNextMonth}
          aria-label="Next month"
          className="w-10 h-10 rounded-full border border-[#E3B77A] bg-white text-[#4A2508] hover:bg-[#FFF3EA] inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8610F]"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-1.5 mb-2 text-center">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6B6B] py-1"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Day Cells */}
      <div className="grid grid-cols-7 gap-1.5">
        {calendarCells.map((cell, idx) => {
          if (!cell) {
            return <div key={`empty-${idx}`} className="min-h-[44px]" />;
          }

          const disabled = isDateDisabled(cell.dateISO, settings);
          const isSelected = selectedDate === cell.dateISO;
          const isToday = cell.dateISO === todayISO;

          return (
            <button
              key={cell.dateISO}
              type="button"
              disabled={disabled}
              onClick={() => onSelectDate(cell.dateISO)}
              aria-label={`Select ${cell.dateISO}`}
              aria-pressed={isSelected}
              className={`relative min-h-[44px] rounded-xl text-sm font-medium tabular-nums flex flex-col items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8610F] ${
                isSelected
                  ? 'bg-[#B8610F] text-white shadow-sm'
                  : disabled
                  ? 'bg-neutral-200/60 text-neutral-400 cursor-not-allowed'
                  : 'bg-white text-[#141414] border border-[#E3B77A]/35 hover:border-[#B8610F] hover:bg-[#FFF3EA]'
              }`}
            >
              <span>{cell.day}</span>
              {isToday && (
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                    isSelected ? 'bg-white' : 'bg-[#B8610F]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-4 pt-3 border-t border-[#E3B77A]/30 flex flex-wrap items-center gap-4 text-xs text-[#6B6B6B]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[#B8610F]" aria-hidden="true" />
          Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#B8610F]" aria-hidden="true" />
          Today
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-neutral-200" aria-hidden="true" />
          Unavailable / Closed
        </span>
      </div>
    </div>
  );
}
