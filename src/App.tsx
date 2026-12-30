import { turnPage } from './utils/turnPage';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActiveTool,
  DayEntry,
  DdaySettings,
  PlannerStore,
  TaskItem,
  ViewMode,
} from './types/planner';
import { addDays, getTodayKey } from './utils/dateUtils';
import {
  createEmptyDayEntry,
  exportStoreAsJson,
  hasDayContent,
  loadStore,
  saveStore,
  validateAndSanitizeStore,
} from './utils/storage';
import { TopBar } from './components/TopBar';
import { SubjectToolbar } from './components/SubjectToolbar';
import { PlannerPage } from './components/PlannerPage';
import { CalendarView } from './components/CalendarView';
import { StatsView } from './components/StatsView';
import { BackupModal } from './components/BackupModal';
import { OfflineIndicator } from './components/OfflineIndicator';

export default function App() {
  const todayKey = useMemo(() => getTodayKey(), []);
  const [store, setStore] = useState<PlannerStore>(() => loadStore());
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [view, setView] = useState<ViewMode>('planner');
  const changeView = (next: ViewMode) => {
    const order = ['planner', 'calendar', 'stats'];
    if (next !== view) turnPage(order.indexOf(next) > order.indexOf(view), () => setView(next));
  };
  const changeDate = (next: string) => {
    if (next !== selectedDate) turnPage(next > selectedDate, () => setSelectedDate(next));
  };

  const [activeTool, setActiveTool] = useState<ActiveTool>(() => {
    const initial = loadStore();
    return initial.subjects[0]
      ? { type: 'subject', subjectId: initial.subjects[0].id }
      : { type: 'eraser' };
  });
  const [backupOpen, setBackupOpen] = useState(false);

  // Persist to localStorage whenever store changes
  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveStore(store);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [store]);

  // Ensure active subject tool points to a valid subject when subjects change
  useEffect(() => {
    if (
      activeTool.type === 'subject' &&
      !store.subjects.some((s) => s.id === activeTool.subjectId)
    ) {
      setActiveTool(
        store.subjects[0]
          ? { type: 'subject', subjectId: store.subjects[0].id }
          : { type: 'eraser' }
      );
    }
  }, [store.subjects, activeTool]);

  const currentDay: DayEntry = useMemo(
    () => store.days[selectedDate] ?? createEmptyDayEntry(selectedDate),
    [store.days, selectedDate]
  );

  const mutateDay = useCallback(
    (dateKey: string, updater: (prev: DayEntry) => DayEntry) => {
      setStore((prev) => {
        const base = prev.days[dateKey] ?? createEmptyDayEntry(dateKey);
        const updated: DayEntry = {
          ...updater(base),
          dateKey,
          updatedAt: new Date().toISOString(),
        };
        const nextDays = { ...prev.days };
        if (hasDayContent(updated)) {
          nextDays[dateKey] = updated;
        } else {
          delete nextDays[dateKey];
        }
        return {
          ...prev,
          days: nextDays,
        };
      });
    },
    []
  );

  const handleUpdateComment = useCallback(
    (comment: string) => {
      mutateDay(selectedDate, (prev) => ({ ...prev, comment }));
    },
    [mutateDay, selectedDate]
  );

  const handleUpdateSharedMemo = useCallback((sharedMemo: string) => {
    setStore((prev) => ({ ...prev, sharedMemo }));
  }, []);

  const handleUpdateTask = useCallback(
    (index: number, patch: Partial<TaskItem>) => {
      mutateDay(selectedDate, (prev) => {
        const tasks = prev.tasks.map((t, i) =>
          i === index ? { ...t, ...patch } : t
        );
        return { ...prev, tasks };
      });
    },
    [mutateDay, selectedDate]
  );

  const handleApplySlots = useCallback(
    (updates: { slotIndex: number; subjectId: string | null }[]) => {
      if (updates.length === 0) return;
      mutateDay(selectedDate, (prev) => {
        const nextSlots = { ...prev.slots };
        let changed = false;
        for (const { slotIndex, subjectId } of updates) {
          if (subjectId === null) {
            if (slotIndex in nextSlots) {
              delete nextSlots[slotIndex];
              changed = true;
            }
          } else if (nextSlots[slotIndex] !== subjectId) {
            nextSlots[slotIndex] = subjectId;
            changed = true;
          }
        }
        return changed ? { ...prev, slots: nextSlots } : prev;
      });
    },
    [mutateDay, selectedDate]
  );

  const handleApplyPlannedHours = useCallback(
    (updates: { hourIndex: number; subjectId: string | null }[]) => {
      if (updates.length === 0) return;
      mutateDay(selectedDate, (prev) => {
        const nextPlanned = { ...(prev.plannedHours ?? {}) };
        let changed = false;
        for (const { hourIndex, subjectId } of updates) {
          if (subjectId === null) {
            if (hourIndex in nextPlanned) {
              delete nextPlanned[hourIndex];
              changed = true;
            }
          } else if (nextPlanned[hourIndex] !== subjectId) {
            nextPlanned[hourIndex] = subjectId;
            changed = true;
          }
        }
        return changed ? { ...prev, plannedHours: nextPlanned } : prev;
      });
    },
    [mutateDay, selectedDate]
  );

  const prevDateKey = useMemo(() => addDays(selectedDate, -1), [selectedDate]);
  const prevDayPlanned = store.days[prevDateKey]?.plannedHours;
  const hasPrevPlan = Boolean(
    prevDayPlanned && Object.keys(prevDayPlanned).length > 0
  );

  const handleCopyPrevPlan = useCallback(() => {
    if (!prevDayPlanned || Object.keys(prevDayPlanned).length === 0) return;
    mutateDay(selectedDate, (prev) => ({
      ...prev,
      plannedHours: { ...prevDayPlanned },
    }));
  }, [mutateDay, prevDayPlanned, selectedDate]);

  const handleUpdateDday = useCallback((dday: DdaySettings) => {
    setStore((prev) => ({ ...prev, dday }));
  }, []);

  const handleAddSubject = useCallback((name: string, color: string) => {
    const newId = `subj-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    setStore((prev) => ({
      ...prev,
      subjects: [
        ...prev.subjects,
        { id: newId, name, color, order: prev.subjects.length },
      ],
    }));
    setActiveTool({ type: 'subject', subjectId: newId });
  }, []);

  const handleUpdateSubject = useCallback(
    (id: string, name: string, color: string) => {
      setStore((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) =>
          s.id === id ? { ...s, name, color } : s
        ),
      }));
    },
    []
  );

  const handleDeleteSubject = useCallback((id: string) => {
    setStore((prev) => {
      if (prev.subjects.length <= 1) return prev;
      return {
        ...prev,
        subjects: prev.subjects
          .filter((s) => s.id !== id)
          .map((s, idx) => ({ ...s, order: idx })),
      };
    });
  }, []);

  const handleImportJson = useCallback((rawText: string): boolean => {
    try {
      const parsed = JSON.parse(rawText);
      const validated = validateAndSanitizeStore(parsed);
      if (!validated) return false;
      setStore(validated);
      saveStore(validated);
      if (validated.subjects[0]) {
        setActiveTool({ type: 'subject', subjectId: validated.subjects[0].id });
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  const handleClearCurrentDay = useCallback(() => {
    setStore((prev) => {
      const nextDays = { ...prev.days };
      delete nextDays[selectedDate];
      return { ...prev, days: nextDays };
    });
  }, [selectedDate]);

  return (
    <div className="desk-surface min-h-screen flex flex-col">
      <TopBar
        view={view}
        onChangeView={changeView}
        onOpenBackup={() => setBackupOpen(true)}
      />

      <main className="mx-auto w-full max-w-[1080px] flex-1 px-3 sm:px-6 pt-5 sm:pt-7 pb-12">
        {view === 'planner' && (
          <>
            <SubjectToolbar
              selectedDate={selectedDate}
              todayKey={todayKey}
              subjects={store.subjects}
              activeTool={activeTool}
              onPrevDay={() => turnPage(false, () => setSelectedDate((d) => addDays(d, -1)))}
              onNextDay={() => turnPage(true, () => setSelectedDate((d) => addDays(d, 1)))}
              onGoToday={() => changeDate(todayKey)}
              onSelectTool={setActiveTool}
              onAddSubject={handleAddSubject}
              onUpdateSubject={handleUpdateSubject}
              onDeleteSubject={handleDeleteSubject}
            />
            <PlannerPage
              dateKey={selectedDate}
              day={currentDay}
              sharedMemo={store.sharedMemo}
              dday={store.dday}
              subjects={store.subjects}
              activeTool={activeTool}
              hasPrevPlan={hasPrevPlan}
              onDragDate={setSelectedDate}
              onChangeDate={changeDate}
              onUpdateDday={handleUpdateDday}
              onUpdateComment={handleUpdateComment}
              onUpdateSharedMemo={handleUpdateSharedMemo}
              onUpdateTask={handleUpdateTask}
              onApplySlots={handleApplySlots}
              onApplyPlannedHours={handleApplyPlannedHours}
              onCopyPrevPlan={handleCopyPrevPlan}
            />
          </>
        )}

        {view === 'calendar' && (
          <CalendarView
            selectedDate={selectedDate}
            todayKey={todayKey}
            days={store.days}
            subjects={store.subjects}
            dday={store.dday}
            onSelectDate={(dateKey) => turnPage(false, () => {
              setSelectedDate(dateKey);
              setView('planner');
            })}
          />
        )}

        {view === 'stats' && (
          <StatsView
            selectedDate={selectedDate}
            days={store.days}
            subjects={store.subjects}
            onGoToPlanner={() => changeView('planner')}
          />
        )}
      </main>

      {backupOpen && (
        <BackupModal
          selectedDate={selectedDate}
          onClose={() => setBackupOpen(false)}
          onExportJson={() => exportStoreAsJson(store)}
          onImportJson={handleImportJson}
          onClearCurrentDay={handleClearCurrentDay}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
