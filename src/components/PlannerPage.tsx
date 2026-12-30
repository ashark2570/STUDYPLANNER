import { usePageDrag } from '../hooks/usePageDrag';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  ActiveTool,
  DayEntry,
  DdaySettings,
  Subject,
  TASK_ROW_COUNT,
  TaskItem,
} from '../types/planner';
import {
  addDays,
  formatDdayBadge,
  formatPaperDateParts,
  formatTotalTimeClock,
  getDayMinutes,
} from '../utils/dateUtils';
import { SpiralBinding } from './SpiralBinding';
import { TimetableGrid } from './TimetableGrid';

interface PlannerPageProps {
  dateKey: string;
  day: DayEntry;
  sharedMemo: string;
  dday: DdaySettings;
  subjects: Subject[];
  activeTool: ActiveTool;
  hasPrevPlan: boolean;
  onDragDate: (dateKey: string) => void;
  onChangeDate: (dateKey: string) => void;
  onUpdateDday: (dday: DdaySettings) => void;
  onUpdateComment: (comment: string) => void;
  onUpdateSharedMemo: (memo: string) => void;
  onUpdateTask: (index: number, patch: Partial<TaskItem>) => void;
  onApplySlots: (updates: { slotIndex: number; subjectId: string | null }[]) => void;
  onApplyPlannedHours: (updates: { hourIndex: number; subjectId: string | null }[]) => void;
  onCopyPrevPlan: () => void;
}

function SectionRuleLabel({
  label,
  className = '',
}: {
  label: string;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span className="text-[11px] font-semibold tracking-[0.04em] text-[#5B564E] whitespace-nowrap shrink-0">
        {label}
      </span>
      <span aria-hidden="true" className="h-[1.5px] flex-1 bg-[#7E786E]" />
    </div>
  );
}

export function PlannerPage({
  dateKey,
  day,
  sharedMemo,
  dday,
  subjects,
  activeTool,
  hasPrevPlan,
  onDragDate,
  onChangeDate,
  onUpdateDday,
  onUpdateComment,
  onUpdateSharedMemo,
  onUpdateTask,
  onApplySlots,
  onApplyPlannedHours,
  onCopyPrevPlan,
}: PlannerPageProps) {
  const [ddayOpen, setDdayOpen] = useState(false);
  const [draftDdayTitle, setDraftDdayTitle] = useState(dday.title);
  const [draftDdayDate, setDraftDdayDate] = useState(dday.targetDate);
  const [openSubjectRow, setOpenSubjectRow] = useState<number | null>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);
  const ddayRef = useRef<HTMLDivElement>(null);
  const subjectMenuRef = useRef<HTMLDivElement>(null);

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const dateParts = formatPaperDateParts(dateKey);
  const totalMinutes = getDayMinutes(day.slots);
  const totalClock = formatTotalTimeClock(totalMinutes);
  const ddayBadge = formatDdayBadge(dateKey, dday.targetDate);

  useEffect(() => {
    setDraftDdayTitle(dday.title);
    setDraftDdayDate(dday.targetDate);
  }, [dday.title, dday.targetDate]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ddayRef.current && !ddayRef.current.contains(e.target as Node)) {
        setDdayOpen(false);
      }
      if (
        subjectMenuRef.current &&
        !subjectMenuRef.current.contains(e.target as Node)
      ) {
        setOpenSubjectRow(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSaveDday = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateDday({
      title: draftDdayTitle.trim().slice(0, 30),
      targetDate: draftDdayDate,
    });
    setDdayOpen(false);
  };

  const handleClearDday = () => {
    setDraftDdayTitle('');
    setDraftDdayDate('');
    onUpdateDday({ title: '', targetDate: '' });
    setDdayOpen(false);
  };

  const completedCount = day.tasks.filter(
    (t) => t.completed && t.text.trim().length > 0
  ).length;
  const activeTaskCount = day.tasks.filter((t) => t.text.trim().length > 0).length;
  const plannedHourCount = Object.keys(day.plannedHours ?? {}).length;

  const pageDrag = usePageDrag(delta => onDragDate(addDays(dateKey, delta)), () => onDragDate(dateKey));

  return (
    <div {...pageDrag} className="flex items-stretch touch-pan-y touch-pinch-zoom select-none">
      {/* Left black twin-wire spiral ring binding */}
      <SpiralBinding />

      {/* Main warm ivory paper sheet */}
      <article className="paper-sheet relative flex-1 min-w-0 rounded-r-md rounded-l-[2px] border border-[#D7D1C6] pl-5 sm:pl-12 pr-5 sm:pr-8 pt-6 sm:pt-8 pb-6 sm:pb-7">
        {/* TOP HEADER: 연 / 월 / 일  |  디데이 */}
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1.12fr)_minmax(240px,1fr)] gap-x-6 gap-y-4">
          {/* Date Header */}
          <div className="flex flex-col justify-between">
            <SectionRuleLabel label="연 / 월 / 일" />
            <div className="relative flex items-baseline gap-2 pt-2.5 pb-1.5">
              <button
                type="button"
                onClick={() => dateInputRef.current?.showPicker?.() ?? dateInputRef.current?.focus()}
                className="group flex items-baseline gap-2 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B5B8C] rounded-sm"
                title="날짜 변경"
              >
                <span className="font-mono text-lg sm:text-xl font-medium tracking-wide tabular-nums text-[#2C2A27] group-hover:text-[#3B5B8C] transition-colors">
                  {dateParts.year}
                </span>
                <span className="text-[#969187] font-mono text-base">/</span>
                <span className="font-mono text-lg sm:text-xl font-medium tracking-wide tabular-nums text-[#2C2A27] group-hover:text-[#3B5B8C] transition-colors">
                  {dateParts.month}
                </span>
                <span className="text-[#969187] font-mono text-base">/</span>
                <span className="font-mono text-lg sm:text-xl font-medium tracking-wide tabular-nums text-[#2C2A27] group-hover:text-[#3B5B8C] transition-colors">
                  {dateParts.day}
                </span>
                <span className="ml-1 text-sm text-[#6E6A63]">
                  ({dateParts.weekday})
                </span>
              </button>
              <input
                ref={dateInputRef}
                type="date"
                value={dateKey}
                onChange={(e) => {
                  if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) {
                    onChangeDate(e.target.value);
                  }
                }}
                aria-label="플래너 날짜 선택"
                className="sr-only"
              />
            </div>
          </div>

          {/* D-Day Header */}
          <div ref={ddayRef} className="relative flex flex-col justify-between">
            <SectionRuleLabel label="디데이" />
            <div className="flex items-baseline justify-between gap-2 pt-2.5 pb-1.5">
              <button
                type="button"
                onClick={() => setDdayOpen((prev) => !prev)}
                className="flex flex-1 items-baseline justify-between gap-2 text-left cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B5B8C] rounded-sm min-w-0"
              >
                <span
                  className={`text-sm truncate ${
                    dday.title
                      ? 'font-note text-[15px] text-[#2C2A27] group-hover:text-[#3B5B8C]'
                      : 'text-[#969187] group-hover:text-[#6E6A63]'
                  }`}
                >
                  {dday.title || '목표를 설정하세요'}
                </span>
                <span className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-[#2C2A27] group-hover:text-[#3B5B8C] whitespace-nowrap shrink-0">
                  {ddayBadge ?? 'D-?'}
                </span>
              </button>
            </div>

            {/* Inline D-Day editor popover */}
            {ddayOpen && (
              <form
                onSubmit={handleSaveDday}
                className="no-print absolute right-0 top-full z-20 mt-1 w-72 rounded-md border border-[#C6C0B4] bg-[#FAF8F3] p-3.5 shadow-lg"
              >
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#2C2A27]">
                    디데이 목표 설정
                  </span>
                  <button
                    type="button"
                    onClick={() => setDdayOpen(false)}
                    aria-label="닫기"
                    className="rounded p-0.5 text-[#6E6A63] hover:bg-[#EAE6DF] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-2.5">
                  <label className="block">
                    <span className="mb-1 block text-[11px] text-[#6E6A63]">
                      목표 이름
                    </span>
                    <input
                      type="text"
                      maxLength={30}
                      value={draftDdayTitle}
                      onChange={(e) => setDraftDdayTitle(e.target.value)}
                      placeholder="예: 기말고사, 정보처리기사"
                      className="h-8 w-full rounded border border-[#CCC6BC] bg-white px-2.5 text-xs text-[#2C2A27] focus:border-[#3B5B8C] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[11px] text-[#6E6A63]">
                      목표 날짜
                    </span>
                    <input
                      type="date"
                      value={draftDdayDate}
                      onChange={(e) => setDraftDdayDate(e.target.value)}
                      className="h-8 w-full rounded border border-[#CCC6BC] bg-white px-2.5 font-mono text-xs text-[#2C2A27] focus:border-[#3B5B8C] focus:outline-none"
                    />
                  </label>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleClearDday}
                    className="text-xs text-[#6E6A63] hover:text-[#A34557] cursor-pointer"
                  >
                    초기화
                  </button>
                  <button
                    type="submit"
                    className="rounded bg-[#2C2A27] px-3 py-1.5 text-xs font-medium text-[#FAF8F3] hover:bg-[#413E39] cursor-pointer"
                  >
                    적용
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* SECOND ROW: 오늘의 한마디  |  총 공부 시간 */}
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-[minmax(0,1.12fr)_minmax(240px,1fr)] gap-x-6 gap-y-4">
          {/* Comment 3-line area */}
          <div>
            <SectionRuleLabel label="오늘의 한마디" />
            <textarea
              value={day.comment}
              maxLength={600}
              rows={2}
              onChange={(e) => onUpdateComment(e.target.value)}
              placeholder="오늘의 다짐이나 짧은 회고를 적어보세요"
              aria-label="오늘의 한마디"
              className="paper-comment-textarea mt-0.5 block w-full bg-transparent text-[15px] text-[#2C2A27] placeholder:text-[#ABA59A] focus:outline-none border-b-[1.5px] border-[#7E786E]"
            />
          </div>

          {/* Total Time display */}
          <div className="flex flex-col justify-between">
            <SectionRuleLabel label="총 공부 시간" />
            <div className="flex flex-1 flex-col items-end justify-center border-b-[1.5px] border-[#7E786E] py-2">
              <div className="flex items-baseline gap-2">
                <span
                  aria-live="polite"
                  className="font-mono text-3xl sm:text-[2.15rem] font-medium tracking-tight tabular-nums text-[#2C2A27] leading-none"
                >
                  {totalClock}
                </span>
              </div>
              <span className="mt-1 text-[11px] font-mono tabular-nums text-[#6E6A63]">
                {Object.keys(day.slots).length}칸 기록
                {plannedHourCount > 0 ? ` · 계획 ${plannedHourCount}시간` : ''}
                {activeTaskCount > 0 ? ` · 완료 ${completedCount}/${activeTaskCount}` : ''}
              </span>
            </div>
          </div>
        </div>

        {/* MAIN BODY: LEFT (할 일 16줄 + 공통 메모 3줄) | RIGHT (계획 + 타임테이블 24시간) */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1.12fr)_minmax(290px,1fr)] gap-x-6 gap-y-8 items-stretch">
          {/* LEFT COLUMN */}
          <div className="flex flex-col">
            {/* TASKS Header */}
            <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b-[1.5px] border-[#7E786E]">
              <h2 className="text-[11px] font-semibold tracking-[0.04em] text-[#5B564E] whitespace-nowrap">
                할 일
              </h2>
              <span className="text-[10px] text-[#6E6A63] whitespace-nowrap">
                왼쪽 칸을 눌러 과목 표시
              </span>
            </div>

            {/* 16 Task Rows matching photo */}
            <div className="border-b-[1.5px] border-[#7E786E]">
              {Array.from({ length: TASK_ROW_COUNT }).map((_, index) => {
                const task = day.tasks[index] ?? {
                  id: `${dateKey}-t-${index}`,
                  subjectId: null,
                  text: '',
                  completed: false,
                };
                const subj = task.subjectId
                  ? subjectMap.get(task.subjectId) ?? null
                  : null;
                const isMenuOpen = openSubjectRow === index;

                return (
                  <div
                    key={task.id}
                    className={`group relative grid grid-cols-[2.9rem_minmax(0,1fr)_2.4rem] sm:grid-cols-[3.6rem_minmax(0,1fr)_2.5rem] h-9 items-center ${
                      index > 0 ? 'border-t border-[#CFCAC0]' : ''
                    }`}
                  >
                    {/* Narrow left dotted margin for subject color label */}
                    <div className="relative h-full border-r border-dotted border-[#B8B2A7] flex items-center justify-center">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenSubjectRow(isMenuOpen ? null : index)
                        }
                        title="과목 선택"
                        aria-label={`할 일 ${index + 1} 과목 선택${
                          subj ? ` (현재: ${subj.name})` : ''
                        }`}
                        className="flex h-full w-full items-center justify-center gap-1 px-1 text-[10px] font-medium cursor-pointer hover:bg-[#ECE7DD]/70 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#3B5B8C]"
                      >
                        {subj ? (
                          <span className="inline-flex items-center gap-1 max-w-full truncate">
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 rounded-[2px] shrink-0"
                              style={{ backgroundColor: subj.color }}
                            />
                            <span className="hidden sm:inline truncate text-[#4E4A43]">
                              {subj.name}
                            </span>
                          </span>
                        ) : (
                          <span className="text-[#CBC5B9] group-hover:text-[#969187] text-xs leading-none">
                            +
                          </span>
                        )}
                      </button>

                      {/* Inline subject picker popover */}
                      {isMenuOpen && (
                        <div
                          ref={subjectMenuRef}
                          className="no-print absolute left-0 top-full z-20 mt-0.5 min-w-[136px] rounded-md border border-[#C6C0B4] bg-[#FAF8F3] p-1 shadow-lg"
                        >
                          {subjects.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => {
                                onUpdateTask(index, { subjectId: s.id });
                                setOpenSubjectRow(null);
                              }}
                              className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs text-left cursor-pointer ${
                                task.subjectId === s.id
                                  ? 'bg-[#EAE6DF] font-semibold text-[#2C2A27]'
                                  : 'text-[#2C2A27] hover:bg-[#F1EDE4]'
                              }`}
                            >
                              <span
                                className="h-2.5 w-2.5 rounded-[2px] shrink-0"
                                style={{ backgroundColor: s.color }}
                              />
                              <span className="truncate">{s.name}</span>
                            </button>
                          ))}
                          {task.subjectId && (
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateTask(index, { subjectId: null });
                                setOpenSubjectRow(null);
                              }}
                              className="mt-0.5 flex w-full items-center border-t border-[#E4DFD5] px-2 py-1.5 text-xs text-[#6E6A63] hover:bg-[#F1EDE4] cursor-pointer"
                            >
                              과목 해제
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Task title input + subtle hover clear */}
                    <div className="flex h-full items-center px-2.5 min-w-0">
                      <input
                        type="text"
                        value={task.text}
                        maxLength={80}
                        onChange={(e) => {
                          const value = e.target.value;
                          const patch: Partial<TaskItem> = { text: value };
                          // Auto-tag with currently selected subject highlighter when typing on an empty untagged row
                          if (
                            task.text === '' &&
                            value !== '' &&
                            !task.subjectId &&
                            activeTool.type === 'subject'
                          ) {
                            patch.subjectId = activeTool.subjectId;
                          }
                          onUpdateTask(index, patch);
                        }}
                        aria-label={`할 일 ${index + 1}`}
                        className={`h-full w-full min-w-0 bg-transparent font-note text-[15px] focus:outline-none placeholder:text-transparent focus:placeholder:text-[#C0BAB0] ${
                          task.completed
                            ? 'line-through decoration-[#969187] text-[#8E8980]'
                            : 'text-[#2C2A27]'
                        }`}
                        placeholder="할 일을 입력하세요"
                      />
                      {(task.text || task.completed || task.subjectId) && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTask(index, {
                              text: '',
                              subjectId: null,
                              completed: false,
                            })
                          }
                          aria-label={`할 일 ${index + 1} 지우기`}
                          className="no-print ml-1 hidden group-hover:flex group-focus-within:flex h-5 w-5 items-center justify-center rounded text-[#969187] hover:bg-[#EAE6DF] hover:text-[#2C2A27] shrink-0 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>

                    {/* Dotted square checkbox matching the photo */}
                    <div className="flex h-full items-center justify-center">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={task.completed}
                        aria-label={`할 일 ${index + 1} 완료 표시`}
                        onClick={() =>
                          onUpdateTask(index, { completed: !task.completed })
                        }
                        className="flex h-[20px] w-[20px] items-center justify-center rounded-[2px] border border-dashed border-[#A6A095] transition-colors cursor-pointer hover:border-[#5B564E] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3B5B8C]"
                        style={
                          task.completed
                            ? {
                                borderColor: subj?.color ?? '#2C2A27',
                                borderStyle: 'solid',
                                backgroundColor: subj
                                  ? `${subj.color}20`
                                  : 'rgba(44,42,39,0.08)',
                              }
                            : undefined
                        }
                      >
                        {task.completed && (
                          <Check
                            className="h-3.5 w-3.5 stroke-[2.5]"
                            style={{ color: subj?.color ?? '#2C2A27' }}
                          />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* MEMO Section (persistent across all days) */}
            <div className="mt-5 flex-1 flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold tracking-[0.04em] text-[#5B564E] whitespace-nowrap shrink-0">
                  메모
                </span>
                <span aria-hidden="true" className="h-[1.5px] flex-1 bg-[#7E786E]" />
                <span className="text-[10px] text-[#6E6A63] whitespace-nowrap shrink-0">
                  요일 상관없이 유지
                </span>
              </div>
              <div className="relative mt-0.5 flex-1 grid grid-cols-[2.9rem_minmax(0,1fr)] sm:grid-cols-[3.6rem_minmax(0,1fr)] border-b-[1.5px] border-[#7E786E]">
                <div
                  aria-hidden="true"
                  className="paper-ruled-textarea border-r border-dotted border-[#B8B2A7] min-h-[6rem]"
                />
                <textarea
                  value={sharedMemo}
                  maxLength={2000}
                  rows={3}
                  onChange={(e) => onUpdateSharedMemo(e.target.value)}
                  placeholder="요일이 바뀌어도 계속 유지되는 메모입니다. 목표, 암기 포인트, 고정 일정을 적어보세요"
                  aria-label="공통 메모"
                  className="paper-ruled-textarea block w-full min-h-[6rem] bg-transparent px-2.5 text-[14px] text-[#2C2A27] placeholder:text-[#ABA59A] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Hourly plan + 24-hour Timetable */}
          <TimetableGrid
            slots={day.slots}
            plannedHours={day.plannedHours ?? {}}
            subjectMap={subjectMap}
            activeTool={activeTool}
            hasPrevPlan={hasPrevPlan}
            onApplySlots={onApplySlots}
            onApplyPlannedHours={onApplyPlannedHours}
            onCopyPrevPlan={onCopyPrevPlan}
          />
        </div>

        {/* Quiet bottom-right stationery imprint */}
        <div className="mt-4 flex items-center justify-end">
          <span className="text-[11px] font-semibold tracking-[0.06em] text-[#9A948A]">
            십분 플래너
          </span>
        </div>
      </article>
    </div>
  );
}
