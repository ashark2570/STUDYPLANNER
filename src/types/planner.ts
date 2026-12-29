export interface Subject {
  id: string;
  name: string;
  color: string;
  order: number;
}

export interface TaskItem {
  id: string;
  subjectId: string | null;
  text: string;
  completed: boolean;
}

export interface DayEntry {
  dateKey: string; // YYYY-MM-DD
  comment: string;
  memo: string; // Legacy per-day memo kept optional for migration compatibility
  tasks: TaskItem[]; // Up to 16 rows
  slots: Record<number, string>; // 0..143 -> subjectId (actual 10-min records)
  plannedHours: Record<number, string>; // 0..23 -> subjectId (hourly plan)
  updatedAt: string;
}

export interface DdaySettings {
  title: string;
  targetDate: string; // YYYY-MM-DD or ''
}

export interface PlannerStore {
  version: number;
  subjects: Subject[];
  dday: DdaySettings;
  sharedMemo: string; // Persistent memo kept across all dates
  days: Record<string, DayEntry>;
}

export type ViewMode = 'planner' | 'calendar' | 'stats';

export type ActiveTool =
  | { type: 'subject'; subjectId: string }
  | { type: 'eraser' };

export const TASK_ROW_COUNT = 16;
export const HOURS_COUNT = 24;
export const SLOTS_PER_HOUR = 6; // 10 minutes each
export const TOTAL_SLOTS = HOURS_COUNT * SLOTS_PER_HOUR; // 144

// Matches the classic study planner day: 6 AM through 5 AM next day
export const HOUR_SEQUENCE = [
  6, 7, 8, 9, 10, 11, 12,
  13, 14, 15, 16, 17, 18,
  19, 20, 21, 22, 23, 0,
  1, 2, 3, 4, 5,
] as const;

// Display label matching the photo: 6..12, 1..12, 1..5
export function getHourDisplayLabel(hour24: number): string {
  if (hour24 === 0) return '12';
  if (hour24 > 12) return String(hour24 - 12);
  return String(hour24);
}

// Curated fountain-pen & mild highlighter colors for warm paper
export const SUBJECT_PALETTE = [
  { name: '잉크 블루', hex: '#4B6E9E' },
  { name: '세이지 그린', hex: '#548269' },
  { name: '더스티 로즈', hex: '#BA6576' },
  { name: '앰버 골드', hex: '#C68F40' },
  { name: '슬레이트 퍼플', hex: '#716194' },
  { name: '브릭 코랄', hex: '#BC6C53' },
  { name: '뮤트 틸', hex: '#44828B' },
  { name: '웜 차콜', hex: '#635F58' },
  { name: '라벤더 그레이', hex: '#887CA3' },
  { name: '올리브 모스', hex: '#78844E' },
] as const;

export const DEFAULT_SUBJECTS: Subject[] = [
  { id: 'subj-kor', name: '국어', color: '#BA6576', order: 0 },
  { id: 'subj-eng', name: '영어', color: '#4B6E9E', order: 1 },
  { id: 'subj-math', name: '수학', color: '#548269', order: 2 },
  { id: 'subj-exp', name: '탐구', color: '#C68F40', order: 3 },
  { id: 'subj-academy', name: '학원', color: '#716194', order: 4 },
];
