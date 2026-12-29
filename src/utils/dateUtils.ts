import { HOUR_SEQUENCE, SLOTS_PER_HOUR } from '../types/planner';

const KO_WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function addDays(dateKey: string, delta: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + delta);
  return toDateKey(date);
}

export function addMonths(year: number, monthIndex: number, delta: number): { year: number; monthIndex: number } {
  const date = new Date(year, monthIndex + delta, 1);
  return { year: date.getFullYear(), monthIndex: date.getMonth() };
}

export function getWeekdayKo(dateKey: string): string {
  return KO_WEEKDAYS[parseDateKey(dateKey).getDay()];
}

export function formatPaperDateParts(dateKey: string): {
  year: string;
  month: string;
  day: string;
  weekday: string;
} {
  const [y, m, d] = dateKey.split('-');
  return {
    year: y,
    month: m,
    day: d,
    weekday: getWeekdayKo(dateKey),
  };
}

export function formatKoreanDate(dateKey: string): string {
  const { year, month, day, weekday } = formatPaperDateParts(dateKey);
  return `${year}년 ${Number(month)}월 ${Number(day)}일 (${weekday})`;
}

export function formatShortDate(dateKey: string): string {
  const { month, day, weekday } = formatPaperDateParts(dateKey);
  return `${Number(month)}/${Number(day)} (${weekday})`;
}

export function formatDdayBadge(selectedDateKey: string, targetDateKey: string): string | null {
  if (!targetDateKey) return null;
  const selected = parseDateKey(selectedDateKey);
  const target = parseDateKey(targetDateKey);
  selected.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  const diffDays = Math.round((target.getTime() - selected.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'D-DAY';
  if (diffDays > 0) return `D-${diffDays}`;
  return `D+${Math.abs(diffDays)}`;
}

export function formatTotalTimeClock(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const minutes = safe % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function formatKoreanDuration(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const minutes = safe % 60;
  if (hours === 0 && minutes === 0) return '0분';
  if (hours === 0) return `${minutes}분`;
  if (minutes === 0) return `${hours}시간`;
  return `${hours}시간 ${minutes}분`;
}

export function getSlotRangeLabel(slotIndex: number): string {
  const hourIdx = Math.floor(slotIndex / SLOTS_PER_HOUR);
  const subIdx = slotIndex % SLOTS_PER_HOUR;
  const startHour24 = HOUR_SEQUENCE[hourIdx] ?? 6;
  const startMin = subIdx * 10;
  const endTotalMin = startHour24 * 60 + startMin + 10;
  const endHour24 = Math.floor(endTotalMin / 60) % 24;
  const endMin = endTotalMin % 60;

  const formatSingle = (h: number, m: number) => {
    const period = h < 6 ? '새벽' : h < 12 ? '오전' : h === 12 ? '낮' : h < 18 ? '오후' : h < 22 ? '저녁' : '밤';
    const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return `${period} ${h12}:${String(m).padStart(2, '0')}`;
  };

  return `${formatSingle(startHour24, startMin)} – ${String(endHour24 === 0 ? 12 : endHour24 > 12 ? endHour24 - 12 : endHour24)}:${String(endMin).padStart(2, '0')}`;
}

export function getHourRangeLabel(hourRowIndex: number): string {
  const startHour24 = HOUR_SEQUENCE[hourRowIndex] ?? 6;
  const endHour24 = (startHour24 + 1) % 24;
  const formatPeriod = (h: number) => {
    const period = h < 6 ? '새벽' : h < 12 ? '오전' : h === 12 ? '낮' : h < 18 ? '오후' : h < 22 ? '저녁' : '밤';
    const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return `${period} ${h12}시`;
  };
  return `${formatPeriod(startHour24)} – ${endHour24 === 0 ? '12' : endHour24 > 12 ? endHour24 - 12 : endHour24}시`;
}

/** Returns Monday..Sunday dateKeys for the week containing baseDateKey */
export function getWeekDateKeys(baseDateKey: string): string[] {
  const date = parseDateKey(baseDateKey);
  const day = date.getDay(); // 0=Sun..6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(date);
  monday.setDate(date.getDate() + diffToMonday);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return toDateKey(d);
  });
}

/** Returns all dateKeys for a given month (0-based monthIndex) */
export function getMonthDateKeys(year: number, monthIndex: number): string[] {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  return Array.from({ length: daysInMonth }, (_, i) =>
    toDateKey(new Date(year, monthIndex, i + 1))
  );
}

/** Returns calendar cells (leading nulls / prev-next month days) for a Sunday-start 6-row grid */
export interface CalendarCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

export function getCalendarGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay(); // 0=Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const prevMonthDays = new Date(year, monthIndex, 0).getDate();

  const cells: CalendarCell[] = [];

  for (let i = startWeekday - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const prevDate = new Date(year, monthIndex - 1, d);
    cells.push({
      dateKey: toDateKey(prevDate),
      dayNumber: d,
      inCurrentMonth: false,
    });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      dateKey: toDateKey(new Date(year, monthIndex, d)),
      dayNumber: d,
      inCurrentMonth: true,
    });
  }

  const remaining = cells.length % 7 === 0 ? 0 : 7 - (cells.length % 7);
  for (let d = 1; d <= remaining; d++) {
    const nextDate = new Date(year, monthIndex + 1, d);
    cells.push({
      dateKey: toDateKey(nextDate),
      dayNumber: d,
      inCurrentMonth: false,
    });
  }

  return cells;
}

export function getDayMinutes(slots: Record<number, string> | undefined): number {
  if (!slots) return 0;
  return Object.keys(slots).length * 10;
}
