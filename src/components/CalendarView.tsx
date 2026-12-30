import { usePageDrag } from '../hooks/usePageDrag';
import { turnPage } from '../utils/turnPage';
import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DayEntry, DdaySettings, Subject } from '../types/planner';
import {
  addMonths,
  formatKoreanDuration,
  getCalendarGrid,
  getDayMinutes,
  getMonthDateKeys,
} from '../utils/dateUtils';
import { SpiralBinding } from './SpiralBinding';

interface CalendarViewProps {
  selectedDate: string;
  todayKey: string;
  days: Record<string, DayEntry>;
  subjects: Subject[];
  dday: DdaySettings;
  onSelectDate: (dateKey: string) => void;
}

const WEEKDAY_HEADERS = ['일', '월', '화', '수', '목', '금', '토'] as const;

export function CalendarView({
  selectedDate,
  todayKey,
  days,
  subjects,
  dday,
  onSelectDate,
}: CalendarViewProps) {
  const initialDate = new Date(
    Number(selectedDate.slice(0, 4)),
    Number(selectedDate.slice(5, 7)) - 1,
    1
  );
  const [cursor, setCursor] = useState({
    year: initialDate.getFullYear(),
    monthIndex: initialDate.getMonth(),
  });

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const cells = useMemo(
    () => getCalendarGrid(cursor.year, cursor.monthIndex),
    [cursor.year, cursor.monthIndex]
  );

  const monthStats = useMemo(() => {
    const keys = getMonthDateKeys(cursor.year, cursor.monthIndex);
    let totalMinutes = 0;
    let studiedDays = 0;
    for (const key of keys) {
      const m = getDayMinutes(days[key]?.slots);
      totalMinutes += m;
      if (m > 0) studiedDays += 1;
    }
    return {
      totalMinutes,
      studiedDays,
      avgMinutes: studiedDays > 0 ? Math.round(totalMinutes / studiedDays) : 0,
    };
  }, [cursor.year, cursor.monthIndex, days]);

  const goTodayMonth = () => {
    const now = new Date();
    const year = now.getFullYear();
    const monthIndex = now.getMonth();
    const delta = (year - cursor.year) * 12 + monthIndex - cursor.monthIndex;
    if (delta) turnPage(delta > 0, () => setCursor({ year, monthIndex }));
  };

  const pageDrag = usePageDrag(delta => setCursor(addMonths(cursor.year, cursor.monthIndex, delta)), () => setCursor(cursor));

  return (
    <div {...pageDrag} className="flex items-stretch touch-pan-y touch-pinch-zoom select-none">
      <SpiralBinding />

      <section className="paper-sheet flex-1 min-w-0 rounded-r-md rounded-l-[2px] border border-[#D7D1C6] pl-5 sm:pl-12 pr-5 sm:pr-8 py-6 sm:py-8">
        {/* Header controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-[1.5px] border-[#7E786E] pb-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                turnPage(false, () => setCursor((c) => addMonths(c.year, c.monthIndex, -1)))
              }
              aria-label="이전 달"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#CCC6BC] bg-white/70 text-[#2C2A27] hover:bg-[#F1EDE4] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <h1 className="px-2 font-mono text-xl font-semibold tabular-nums text-[#2C2A27] whitespace-nowrap">
              {cursor.year}년 {cursor.monthIndex + 1}월
            </h1>
            <button
              type="button"
              onClick={() =>
                turnPage(true, () => setCursor((c) => addMonths(c.year, c.monthIndex, 1)))
              }
              aria-label="다음 달"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#CCC6BC] bg-white/70 text-[#2C2A27] hover:bg-[#F1EDE4] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goTodayMonth}
              className="ml-1 h-9 px-3 rounded-md border border-[#CCC6BC] bg-white/70 text-xs font-medium text-[#2C2A27] hover:bg-[#F1EDE4] whitespace-nowrap cursor-pointer"
            >
              이번 달
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#6E6A63] whitespace-nowrap">
            <span>
              월 누적{' '}
              <strong className="font-mono font-semibold text-[#2C2A27] tabular-nums">
                {formatKoreanDuration(monthStats.totalMinutes)}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              기록한 날{' '}
              <strong className="font-mono font-semibold text-[#2C2A27] tabular-nums">
                {monthStats.studiedDays}일
              </strong>
            </span>
            {monthStats.studiedDays > 0 && (
              <>
                <span aria-hidden="true" className="hidden sm:inline">
                  ·
                </span>
                <span className="hidden sm:inline">
                  일 평균{' '}
                  <strong className="font-mono font-semibold text-[#2C2A27] tabular-nums">
                    {formatKoreanDuration(monthStats.avgMinutes)}
                  </strong>
                </span>
              </>
            )}
          </div>
        </div>

        {/* Weekday header */}
        <div className="grid grid-cols-7 border-b border-[#B9B3A8]">
          {WEEKDAY_HEADERS.map((label, idx) => (
            <div
              key={label}
              className={`py-2.5 text-center text-xs font-semibold ${
                idx === 0
                  ? 'text-[#A65A5A]'
                  : idx === 6
                    ? 'text-[#4B6E9E]'
                    : 'text-[#5B564E]'
              }`}
            >
              {label}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 border-b-[1.5px] border-[#7E786E]">
          {cells.map((cell, idx) => {
            const entry = days[cell.dateKey];
            const minutes = getDayMinutes(entry?.slots);
            const isToday = cell.dateKey === todayKey;
            const isSelected = cell.dateKey === selectedDate;
            const isDday = dday.targetDate === cell.dateKey;
            const weekday = idx % 7;

            // Compute subject segments for proportional mini bar
            const subjectCounts: Record<string, number> = {};
            if (entry?.slots) {
              for (const subjId of Object.values(entry.slots)) {
                subjectCounts[subjId] = (subjectCounts[subjId] ?? 0) + 1;
              }
            }
            const sortedSubjs = Object.entries(subjectCounts)
              .map(([id, count]) => ({
                id,
                count,
                color: subjectMap.get(id)?.color ?? '#969187',
                name: subjectMap.get(id)?.name ?? '기타',
              }))
              .sort((a, b) => b.count - a.count);

            const taskCount =
              entry?.tasks.filter((t) => t.text.trim().length > 0).length ?? 0;
            const doneCount =
              entry?.tasks.filter((t) => t.text.trim().length > 0 && t.completed)
                .length ?? 0;

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => onSelectDate(cell.dateKey)}
                className={`group relative flex flex-col justify-between min-h-[82px] sm:min-h-[104px] p-1.5 sm:p-2 text-left transition-colors cursor-pointer border-b border-[#D5D0C6] ${
                  weekday < 6 ? 'border-r border-[#E2DDD3]' : ''
                } ${
                  !cell.inCurrentMonth
                    ? 'bg-[#F3EFE6]/60 text-[#ABA59A]'
                    : isSelected
                      ? 'bg-[#EAE4D8]'
                      : 'hover:bg-[#F3EFE6]'
                } focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#3B5B8C]`}
              >
                {/* Top row: day number + D-Day marker */}
                <div className="flex items-start justify-between gap-1 w-full">
                  <span
                    className={`inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-sm font-mono text-xs tabular-nums ${
                      isToday
                        ? 'bg-[#2C2A27] text-[#FAF8F3] font-semibold px-1'
                        : !cell.inCurrentMonth
                          ? 'text-[#ABA59A]'
                          : weekday === 0
                            ? 'text-[#A65A5A] font-medium'
                            : weekday === 6
                              ? 'text-[#4B6E9E] font-medium'
                              : 'text-[#2C2A27] font-medium'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>
                  {isDday && (
                    <span className="text-[10px] font-semibold font-mono text-[#A34557] truncate max-w-[48px]">
                      D-DAY
                    </span>
                  )}
                </div>

                {/* Middle: study duration */}
                <div className="mt-auto pt-1 w-full space-y-1">
                  {minutes > 0 ? (
                    <>
                      <div className="font-mono text-[11px] sm:text-xs font-semibold tabular-nums text-[#2C2A27] leading-none">
                        {formatKoreanDuration(minutes)}
                      </div>
                      <div className="flex h-1.5 w-full overflow-hidden rounded-[1px] bg-[#E2DDD3]">
                        {sortedSubjs.map((s) => (
                          <span
                            key={s.id}
                            title={`${s.name} ${s.count * 10}분`}
                            style={{
                              width: `${(s.count / (minutes / 10)) * 100}%`,
                              backgroundColor: s.color,
                            }}
                          />
                        ))}
                      </div>
                    </>
                  ) : taskCount > 0 ? (
                    <div className="text-[10px] font-mono tabular-nums text-[#6E6A63]">
                      할 일 {doneCount}/{taskCount}
                    </div>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom hint & legend */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6A63]">
          <div className="flex flex-wrap items-center gap-3">
            {subjects.map((subj) => (
              <span key={subj.id} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-[2px]"
                  style={{ backgroundColor: subj.color }}
                />
                <span>{subj.name}</span>
              </span>
            ))}
          </div>
          <span>날짜를 클릭하면 해당 일의 플래너로 이동합니다</span>
        </div>
      </section>
    </div>
  );
}
