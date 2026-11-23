import { BusinessSettings, DayKey, SlotDoc, TeamMember } from '../types/studio';

const DAY_KEYS: DayKey[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

export function formatDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateISO(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function getDayKey(dateStr: string): DayKey {
  const d = parseDateISO(dateStr);
  return DAY_KEYS[d.getDay()];
}

export function getDayIndex(dateStr: string): number {
  return parseDateISO(dateStr).getDay();
}

export function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTimeDisplay(timeStr: string): string {
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${mStr} ${period}`;
}

export function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return '';
  const d = parseDateISO(dateStr);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function isDateDisabled(
  dateStr: string,
  settings: BusinessSettings
): boolean {
  const todayStr = formatDateISO(new Date());
  if (dateStr < todayStr) return true;
  if (settings.blockedDates.includes(dateStr)) return true;
  const dayKey = getDayKey(dateStr);
  const schedule = settings.hours[dayKey];
  if (!schedule || schedule.closed) return true;
  return false;
}

export function getRequiredSlotTimes(
  startTime: string,
  durationMinutes: number,
  intervalMinutes: number
): string[] {
  const startMin = timeToMinutes(startTime);
  const blocks = Math.max(1, Math.ceil(durationMinutes / intervalMinutes));
  const result: string[] = [];
  for (let i = 0; i < blocks; i++) {
    result.push(minutesToTime(startMin + i * intervalMinutes));
  }
  return result;
}

export interface TimeSlotOption {
  time: string;
  label: string;
  available: boolean;
  reason?: string;
}

export function generateTimeSlotsForDate(params: {
  dateStr: string;
  serviceId: string;
  serviceDuration: number;
  selectedStaffId: string; // 'any' or specific staffId
  settings: BusinessSettings;
  team: TeamMember[];
  bookedSlots: SlotDoc[];
}): TimeSlotOption[] {
  const {
    dateStr,
    serviceId,
    serviceDuration,
    selectedStaffId,
    settings,
    team,
    bookedSlots,
  } = params;

  if (!dateStr || isDateDisabled(dateStr, settings)) {
    return [];
  }

  const dayKey = getDayKey(dateStr);
  const dayIndex = getDayIndex(dateStr);
  const schedule = settings.hours[dayKey];
  if (!schedule || schedule.closed) return [];

  const interval = settings.slotIntervalMinutes || 30;
  const openMin = timeToMinutes(schedule.open);
  const closeMin = timeToMinutes(schedule.close);

  // Determine eligible staff
  const eligibleStaff = team.filter(
    (m) =>
      m.active &&
      m.workingDays.includes(dayIndex) &&
      (m.serviceIds.length === 0 || m.serviceIds.includes(serviceId))
  );

  // Build set of occupied "time_staffId" keys
  const occupied = new Set<string>();
  for (const slot of bookedSlots) {
    occupied.add(`${slot.time}_${slot.staffId}`);
  }

  const now = new Date();
  const minNoticeMs = (settings.minNoticeHours ?? 2) * 60 * 60 * 1000;
  const earliestAllowed = new Date(now.getTime() + minNoticeMs);
  const selectedDayBase = parseDateISO(dateStr);

  const slots: TimeSlotOption[] = [];

  for (let t = openMin; t + serviceDuration <= closeMin; t += interval) {
    const timeStr = minutesToTime(t);
    const slotDateTime = new Date(
      selectedDayBase.getFullYear(),
      selectedDayBase.getMonth(),
      selectedDayBase.getDate(),
      Math.floor(t / 60),
      t % 60,
      0,
      0
    );

    if (slotDateTime.getTime() < earliestAllowed.getTime()) {
      slots.push({
        time: timeStr,
        label: formatTimeDisplay(timeStr),
        available: false,
        reason: 'Notice period',
      });
      continue;
    }

    const neededTimes = getRequiredSlotTimes(timeStr, serviceDuration, interval);

    let isFree = false;
    if (selectedStaffId !== 'any') {
      const chosenMember = team.find((m) => m.id === selectedStaffId);
      const worksToday = chosenMember ? chosenMember.workingDays.includes(dayIndex) : true;
      if (worksToday) {
        isFree = neededTimes.every((nt) => !occupied.has(`${nt}_${selectedStaffId}`));
      }
    } else if (eligibleStaff.length > 0) {
      isFree = eligibleStaff.some((member) =>
        neededTimes.every((nt) => !occupied.has(`${nt}_${member.id}`))
      );
    } else {
      // Fallback studio-level capacity when team list is empty
      isFree = neededTimes.every((nt) => !occupied.has(`${nt}_studio`));
    }

    slots.push({
      time: timeStr,
      label: formatTimeDisplay(timeStr),
      available: isFree,
      reason: isFree ? undefined : 'Booked',
    });
  }

  return slots;
}

export function buildIcsContent(params: {
  referenceCode: string;
  serviceName: string;
  staffName: string;
  date: string;
  time: string;
  durationMinutes: number;
  address: string;
  studioName: string;
}): string {
  const {
    referenceCode,
    serviceName,
    staffName,
    date,
    time,
    durationMinutes,
    address,
    studioName,
  } = params;

  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);

  const start = new Date(y, m - 1, d, hh, mm, 0);
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

  const pad = (n: number) => String(n).padStart(2, '0');
  const formatLocal = (dt: Date) =>
    `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(
      dt.getHours()
    )}${pad(dt.getMinutes())}00`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Lumiere Beauty Studio//Booking System//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${referenceCode}@lumierebeautystudio.com`,
    `DTSTAMP:${formatLocal(new Date())}`,
    `DTSTART:${formatLocal(start)}`,
    `DTEND:${formatLocal(end)}`,
    `SUMMARY:${serviceName} — ${studioName}`,
    `DESCRIPTION:Appointment Reference: ${referenceCode}\\nSpecialist: ${staffName}\\nStudio: ${studioName}`,
    `LOCATION:${address}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.join('\r\n');
}

export function downloadIcsFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
