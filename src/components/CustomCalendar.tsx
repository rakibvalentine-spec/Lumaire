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
    <div className="w-full bg-[#F5F5F6] border border-[#E4E4E7] p-4 sm:p-6">
      {/* Month Header */}
      <div className="flex items-center justify-between mb-5">
        <button
          type="button"
          onClick={goPrevMonth}
          disabled={isCurrentMonth}
          aria-label="Previous month"
          className="w-10 h-10 border border-[#E4E4E7] bg-white text-[#111111] hover:border-[#111111] disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#111111]"
        >
          <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <h4 className="font-display text-base sm:text-lg font-bold uppercase tracking-[0.04em] text-[#111111]">
          {monthLabel}
        </h4>

        <button
          type="button"
          onClick={goNextMonth}
          aria-label="Next month"
          className="w-10 h-10 border border-[#E4E4E7] bg-white text-[#111111] hover:border-[#111111] inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#111111]"
        >
          <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-1.5 mb-2 text-center">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="text-xs font-semibold uppercase tracking-[0.12em] text-[#525252] py-1.5"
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
              className={`relative min-h-[46px] text-base font-medium tabular-nums flex flex-col items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#111111] ${
                isSelected
                  ? 'bg-[#111111] text-white'
                  : disabled
                  ? 'bg-[#EAEAEF] text-[#A1A1AA] cursor-not-allowed'
                  : 'bg-white text-[#111111] border border-[#E4E4E7] hover:border-[#111111] cursor-pointer'
              }`}
            >
              <span>{cell.day}</span>
              {isToday && (
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                    isSelected ? 'bg-white' : 'bg-[#2B1E16]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-5 pt-4 border-t border-[#E4E4E7] flex flex-wrap items-center gap-5 text-xs font-medium uppercase tracking-[0.1em] text-[#525252]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 bg-[#111111]" aria-hidden="true" />
          Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#2B1E16]" aria-hidden="true" />
          Today
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 bg-[#EAEAEF]" aria-hidden="true" />
          Unavailable
        </span>
      </div>
    </div>
  );
}
