import {
  DEFAULT_SUBJECTS,
  DayEntry,
  HOURS_COUNT,
  PlannerStore,
  Subject,
  TASK_ROW_COUNT,
  TOTAL_SLOTS,
  TaskItem,
} from '../types/planner';

const STORAGE_KEY = 'ten-min-study-planner:v1';

export function createEmptyTasks(dateKey: string): TaskItem[] {
  return Array.from({ length: TASK_ROW_COUNT }, (_, idx) => ({
    id: `${dateKey}-t-${idx}`,
    subjectId: null,
    text: '',
    completed: false,
  }));
}

export function createEmptyDayEntry(dateKey: string): DayEntry {
  return {
    dateKey,
    comment: '',
    memo: '',
    tasks: createEmptyTasks(dateKey),
    slots: {},
    plannedHours: {},
    updatedAt: new Date().toISOString(),
  };
}

export function normalizeTasks(dateKey: string, tasks: unknown): TaskItem[] {
  const base = createEmptyTasks(dateKey);
  if (!Array.isArray(tasks)) return base;
  for (let i = 0; i < Math.min(tasks.length, TASK_ROW_COUNT); i++) {
    const raw = tasks[i];
    if (raw && typeof raw === 'object') {
      const t = raw as Partial<TaskItem>;
      base[i] = {
        id: typeof t.id === 'string' && t.id ? t.id : `${dateKey}-t-${i}`,
        subjectId: typeof t.subjectId === 'string' ? t.subjectId : null,
        text: typeof t.text === 'string' ? t.text : '',
        completed: Boolean(t.completed),
      };
    }
  }
  return base;
}

export function normalizeSlots(rawSlots: unknown): Record<number, string> {
  const result: Record<number, string> = {};
  if (!rawSlots || typeof rawSlots !== 'object') return result;
  for (const [key, val] of Object.entries(rawSlots as Record<string, unknown>)) {
    const idx = Number(key);
    if (
      Number.isInteger(idx) &&
      idx >= 0 &&
      idx < TOTAL_SLOTS &&
      typeof val === 'string' &&
      val.length > 0
    ) {
      result[idx] = val;
    }
  }
  return result;
}

export function normalizePlannedHours(rawPlanned: unknown): Record<number, string> {
  const result: Record<number, string> = {};
  if (!rawPlanned || typeof rawPlanned !== 'object') return result;
  for (const [key, val] of Object.entries(rawPlanned as Record<string, unknown>)) {
    const idx = Number(key);
    if (
      Number.isInteger(idx) &&
      idx >= 0 &&
      idx < HOURS_COUNT &&
      typeof val === 'string' &&
      val.length > 0
    ) {
      result[idx] = val;
    }
  }
  return result;
}

export function createInitialStore(): PlannerStore {
  return {
    version: 3,
    subjects: DEFAULT_SUBJECTS.map((s) => ({ ...s })),
    dday: {
      title: '',
      targetDate: '',
    },
    sharedMemo: '',
    days: {},
  };
}

function sanitizeSubjects(raw: unknown): Subject[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_SUBJECTS.map((s) => ({ ...s }));
  }
  const seen = new Set<string>();
  const cleaned: Subject[] = [];
  raw.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const s = item as Partial<Subject>;
    if (typeof s.id !== 'string' || !s.id || seen.has(s.id)) return;
    if (typeof s.name !== 'string' || !s.name.trim()) return;
    const color =
      typeof s.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(s.color)
        ? s.color
        : '#4B6E9E';
    seen.add(s.id);
    cleaned.push({
      id: s.id,
      name: s.name.trim().slice(0, 20),
      color,
      order: typeof s.order === 'number' ? s.order : idx,
    });
  });
  return cleaned.length > 0
    ? cleaned.sort((a, b) => a.order - b.order)
    : DEFAULT_SUBJECTS.map((s) => ({ ...s }));
}

export function validateAndSanitizeStore(raw: unknown): PlannerStore | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const subjects = sanitizeSubjects(obj.subjects);
  const ddayRaw = (obj.dday && typeof obj.dday === 'object' ? obj.dday : {}) as Record<string, unknown>;
  const dday = {
    title: typeof ddayRaw.title === 'string' ? ddayRaw.title.slice(0, 30) : '',
    targetDate:
      typeof ddayRaw.targetDate === 'string' &&
      (ddayRaw.targetDate === '' || /^\d{4}-\d{2}-\d{2}$/.test(ddayRaw.targetDate))
        ? ddayRaw.targetDate
        : '',
  };

  const days: Record<string, DayEntry> = {};
  let migratedMemo = '';
  let latestMemoUpdatedAt = '';
  if (obj.days && typeof obj.days === 'object') {
    for (const [dateKey, dayRaw] of Object.entries(obj.days as Record<string, unknown>)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) continue;
      if (!dayRaw || typeof dayRaw !== 'object') continue;
      const d = dayRaw as Record<string, unknown>;
      const legacyMemo = typeof d.memo === 'string' ? d.memo.slice(0, 2000) : '';
      const updatedAt =
        typeof d.updatedAt === 'string' ? d.updatedAt : new Date().toISOString();
      if (legacyMemo.trim().length > 0 && updatedAt >= latestMemoUpdatedAt) {
        migratedMemo = legacyMemo;
        latestMemoUpdatedAt = updatedAt;
      }
      days[dateKey] = {
        dateKey,
        comment: typeof d.comment === 'string' ? d.comment.slice(0, 600) : '',
        memo: legacyMemo,
        tasks: normalizeTasks(dateKey, d.tasks),
        slots: normalizeSlots(d.slots),
        plannedHours: normalizePlannedHours(d.plannedHours),
        updatedAt,
      };
    }
  }

  const sharedMemo =
    typeof obj.sharedMemo === 'string'
      ? obj.sharedMemo.slice(0, 2000)
      : migratedMemo;

  const prevVersion = typeof obj.version === 'number' ? obj.version : 1;
  const nextSubjects =
    prevVersion < 3 && !subjects.some((s) => s.name === '학원' || s.id === 'subj-academy')
      ? [
          ...subjects,
          {
            id: 'subj-academy',
            name: '학원',
            color: '#716194',
            order: subjects.length,
          },
        ]
      : subjects;

  return {
    version: 3,
    subjects: nextSubjects,
    dday,
    sharedMemo,
    days,
  };
}

export function loadStore(): PlannerStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialStore();
    const parsed = JSON.parse(raw);
    return validateAndSanitizeStore(parsed) ?? createInitialStore();
  } catch {
    return createInitialStore();
  }
}

export function saveStore(store: PlannerStore): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function hasDayContent(day: DayEntry | undefined): boolean {
  if (!day) return false;
  if (day.comment.trim().length > 0) return true;
  if (Object.keys(day.slots).length > 0) return true;
  if (day.plannedHours && Object.keys(day.plannedHours).length > 0) return true;
  return day.tasks.some((t) => t.text.trim().length > 0 || t.completed);
}

export function exportStoreAsJson(store: PlannerStore): void {
  const payload = JSON.stringify(store, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `십분플래너_백업_${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
