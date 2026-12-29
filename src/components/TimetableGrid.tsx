import { useEffect, useRef, useState } from 'react';
import {
  ActiveTool,
  HOUR_SEQUENCE,
  SLOTS_PER_HOUR,
  Subject,
  getHourDisplayLabel,
} from '../types/planner';
import { getHourRangeLabel, getSlotRangeLabel } from '../utils/dateUtils';

interface TimetableGridProps {
  slots: Record<number, string>;
  plannedHours: Record<number, string>;
  subjectMap: Map<string, Subject>;
  activeTool: ActiveTool;
  hasPrevPlan: boolean;
  onApplySlots: (updates: { slotIndex: number; subjectId: string | null }[]) => void;
  onApplyPlannedHours: (updates: { hourIndex: number; subjectId: string | null }[]) => void;
  onCopyPrevPlan: () => void;
}

export function TimetableGrid({
  slots,
  plannedHours,
  subjectMap,
  activeTool,
  hasPrevPlan,
  onApplySlots,
  onApplyPlannedHours,
  onCopyPrevPlan,
}: TimetableGridProps) {
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);
  const [hoveredPlanHour, setHoveredPlanHour] = useState<number | null>(null);

  const dragModeRef = useRef<{
    active: boolean;
    kind: 'slot' | 'plan';
    paintValue: string | null;
    lastIndex: number | null;
  }>({ active: false, kind: 'slot', paintValue: null, lastIndex: null });

  const applySingleSlot = (slotIndex: number, paintValue: string | null) => {
    const current = slots[slotIndex] ?? null;
    if (current === paintValue) return;
    onApplySlots([{ slotIndex, subjectId: paintValue }]);
  };

  const applySinglePlan = (hourIndex: number, paintValue: string | null) => {
    const current = plannedHours[hourIndex] ?? null;
    if (current === paintValue) return;
    onApplyPlannedHours([{ hourIndex, subjectId: paintValue }]);
  };

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!dragModeRef.current.active) return;
      const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      if (!el) return;

      if (dragModeRef.current.kind === 'slot') {
        const slotEl = el.closest('[data-slot-index]') as HTMLElement | null;
        const slotAttr = slotEl?.getAttribute('data-slot-index');
        if (slotAttr === null || slotAttr === undefined) return;
        const slotIdx = Number(slotAttr);
        if (!Number.isInteger(slotIdx) || slotIdx === dragModeRef.current.lastIndex) return;

        const prev = dragModeRef.current.lastIndex;
        dragModeRef.current.lastIndex = slotIdx;
        setHoveredSlot(slotIdx);
        setHoveredPlanHour(null);

        const paintValue = dragModeRef.current.paintValue;
        if (prev !== null && Math.abs(slotIdx - prev) > 1 && Math.abs(slotIdx - prev) <= 12) {
          const step = slotIdx > prev ? 1 : -1;
          const batch: { slotIndex: number; subjectId: string | null }[] = [];
          for (let i = prev + step; step > 0 ? i <= slotIdx : i >= slotIdx; i += step) {
            batch.push({ slotIndex: i, subjectId: paintValue });
          }
          onApplySlots(batch);
        } else {
          onApplySlots([{ slotIndex: slotIdx, subjectId: paintValue }]);
        }
      } else {
        const planEl = el.closest('[data-plan-hour]') as HTMLElement | null;
        const planAttr = planEl?.getAttribute('data-plan-hour');
        if (planAttr === null || planAttr === undefined) return;
        const hourIdx = Number(planAttr);
        if (!Number.isInteger(hourIdx) || hourIdx === dragModeRef.current.lastIndex) return;

        const prev = dragModeRef.current.lastIndex;
        dragModeRef.current.lastIndex = hourIdx;
        setHoveredPlanHour(hourIdx);
        setHoveredSlot(null);

        const paintValue = dragModeRef.current.paintValue;
        if (prev !== null && Math.abs(hourIdx - prev) > 1) {
          const step = hourIdx > prev ? 1 : -1;
          const batch: { hourIndex: number; subjectId: string | null }[] = [];
          for (let i = prev + step; step > 0 ? i <= hourIdx : i >= hourIdx; i += step) {
            batch.push({ hourIndex: i, subjectId: paintValue });
          }
          onApplyPlannedHours(batch);
        } else {
          onApplyPlannedHours([{ hourIndex: hourIdx, subjectId: paintValue }]);
        }
      }
    };

    const handlePointerUp = () => {
      dragModeRef.current.active = false;
      dragModeRef.current.lastIndex = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [onApplySlots, onApplyPlannedHours]);

  const handleCellPointerDown = (e: React.PointerEvent, slotIndex: number) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    const existingSubjectId = slots[slotIndex] ?? null;

    const paintValue =
      activeTool.type === 'eraser'
        ? null
        : existingSubjectId === activeTool.subjectId
          ? null
          : activeTool.subjectId;

    dragModeRef.current = {
      active: true,
      kind: 'slot',
      paintValue,
      lastIndex: slotIndex,
    };
    setHoveredSlot(slotIndex);
    setHoveredPlanHour(null);
    applySingleSlot(slotIndex, paintValue);
  };

  const handlePlanPointerDown = (e: React.PointerEvent, hourIndex: number) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    const existingSubjectId = plannedHours[hourIndex] ?? null;

    const paintValue =
      activeTool.type === 'eraser'
        ? null
        : existingSubjectId === activeTool.subjectId
          ? null
          : activeTool.subjectId;

    dragModeRef.current = {
      active: true,
      kind: 'plan',
      paintValue,
      lastIndex: hourIndex,
    };
    setHoveredPlanHour(hourIndex);
    setHoveredSlot(null);
    applySinglePlan(hourIndex, paintValue);
  };

  const hoveredSubject =
    hoveredSlot !== null && slots[hoveredSlot]
      ? subjectMap.get(slots[hoveredSlot]) ?? null
      : null;

  const hoveredPlanSubject =
    hoveredPlanHour !== null && plannedHours[hoveredPlanHour]
      ? subjectMap.get(plannedHours[hoveredPlanHour]) ?? null
      : null;

  const hasCurrentPlan = Object.keys(plannedHours).length > 0;

  return (
    <div className="flex flex-col h-full">
      {/* Section heading matching photo + live readout / copy yesterday plan */}
      <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b-[1.5px] border-[#7E786E]">
        <div className="flex items-baseline gap-2 min-w-0">
          <h2 className="text-[11px] font-semibold tracking-[0.04em] text-[#5B564E] whitespace-nowrap shrink-0">
            계획 · 타임테이블
          </h2>
          {!hasCurrentPlan && hasPrevPlan && (
            <button
              type="button"
              onClick={onCopyPrevPlan}
              className="no-print text-[10px] font-medium text-[#3B5B8C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              어제 계획 복사
            </button>
          )}
        </div>
        <span className="text-[10px] font-mono tabular-nums text-[#6E6A63] truncate max-w-[185px] h-3.5 leading-tight">
          {hoveredSlot !== null ? (
            <>
              {getSlotRangeLabel(hoveredSlot)}
              {hoveredSubject ? ` · ${hoveredSubject.name}` : ''}
            </>
          ) : hoveredPlanHour !== null ? (
            <>
              {getHourRangeLabel(hoveredPlanHour)}
              {hoveredPlanSubject ? ` 계획: ${hoveredPlanSubject.name}` : ' 계획 지정'}
            </>
          ) : (
            '6시 – 익일 5시 · 10분'
          )}
        </span>
      </div>

      {/* Column sub-header row */}
      <div className="grid grid-cols-[2rem_3.75rem_minmax(0,1fr)] items-center h-6 border-b border-[#B9B3A8] text-[10px] font-medium text-[#6E6A63] bg-[#F3EFE6]/55">
        <span className="text-center border-r border-[#C4BEB3]">시</span>
        <span className="text-center border-r border-[#A9A398]">계획</span>
        <span className="text-center">실행 (10분)</span>
      </div>

      {/* 24-hour × (Plan column + 6 ten-minute actual slots) */}
      <div
        role="grid"
        aria-label="시간별 계획표 및 10분 단위 타임테이블"
        onPointerLeave={() => {
          if (!dragModeRef.current.active) {
            setHoveredSlot(null);
            setHoveredPlanHour(null);
          }
        }}
        className="flex flex-col border-b-[1.5px] border-[#7E786E] select-none touch-none flex-1"
      >
        {HOUR_SEQUENCE.map((hour24, rowIdx) => {
          const isMidnightBoundary = hour24 === 0;
          const isNoonBoundary = hour24 === 12;
          const plannedSubjectId = plannedHours[rowIdx];
          const plannedSubject = plannedSubjectId
            ? subjectMap.get(plannedSubjectId)
            : undefined;
          const isPlanHovered = hoveredPlanHour === rowIdx;

          return (
            <div
              key={hour24}
              role="row"
              className={`grid grid-cols-[2rem_3.75rem_repeat(6,minmax(0,1fr))] h-7 sm:h-[29px] items-stretch ${
                rowIdx > 0
                  ? isMidnightBoundary || isNoonBoundary
                    ? 'border-t border-[#9B958A]'
                    : 'border-t border-[#CFCAC0]'
                  : ''
              }`}
            >
              {/* Hour number column matching photo */}
              <div
                aria-hidden="true"
                className="flex items-center justify-center border-r border-[#C4BEB3] text-[11px] font-mono font-medium tabular-nums text-[#4E4A43] leading-none"
              >
                {getHourDisplayLabel(hour24)}
              </div>

              {/* Hourly Plan cell: click or drag vertically to schedule subject per hour */}
              <button
                type="button"
                role="gridcell"
                data-plan-hour={rowIdx}
                aria-label={`${getHourRangeLabel(rowIdx)} 계획${
                  plannedSubject ? `, ${plannedSubject.name}` : ', 비어 있음'
                }`}
                onPointerDown={(e) => handlePlanPointerDown(e, rowIdx)}
                onPointerEnter={() => {
                  setHoveredPlanHour(rowIdx);
                  setHoveredSlot(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (activeTool.type === 'eraser') {
                      applySinglePlan(rowIdx, null);
                    } else {
                      applySinglePlan(
                        rowIdx,
                        plannedHours[rowIdx] === activeTool.subjectId
                          ? null
                          : activeTool.subjectId
                      );
                    }
                  }
                }}
                className="relative flex items-center justify-center gap-1 px-1 border-r border-[#A9A398] text-[10px] font-medium cursor-pointer transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-[#2C2A27] overflow-hidden"
                style={
                  plannedSubject
                    ? {
                        backgroundColor: `${plannedSubject.color}22`,
                      }
                    : isPlanHovered
                      ? { backgroundColor: 'rgba(44,42,39,0.06)' }
                      : undefined
                }
              >
                {plannedSubject ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-[2px] shrink-0"
                      style={{ backgroundColor: plannedSubject.color }}
                    />
                    <span className="truncate text-[#2C2A27] leading-none">
                      {plannedSubject.name}
                    </span>
                  </>
                ) : isPlanHovered ? (
                  <span className="text-[10px] text-[#969187] leading-none">+</span>
                ) : null}
              </button>

              {/* 6 ten-minute execution slots */}
              {Array.from({ length: SLOTS_PER_HOUR }).map((_, colIdx) => {
                const slotIndex = rowIdx * SLOTS_PER_HOUR + colIdx;
                const subjectId = slots[slotIndex];
                const subject = subjectId ? subjectMap.get(subjectId) : undefined;
                const isHovered = hoveredSlot === slotIndex;
                const prevSame =
                  colIdx > 0 && slots[slotIndex - 1] && slots[slotIndex - 1] === subjectId;
                const nextSame =
                  colIdx < SLOTS_PER_HOUR - 1 &&
                  slots[slotIndex + 1] &&
                  slots[slotIndex + 1] === subjectId;

                return (
                  <button
                    key={slotIndex}
                    type="button"
                    role="gridcell"
                    data-slot-index={slotIndex}
                    aria-label={`${getSlotRangeLabel(slotIndex)}${
                      subject ? `, ${subject.name}` : ', 비어 있음'
                    }`}
                    onPointerDown={(e) => handleCellPointerDown(e, slotIndex)}
                    onPointerEnter={() => {
                      setHoveredSlot(slotIndex);
                      setHoveredPlanHour(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (activeTool.type === 'eraser') {
                          applySingleSlot(slotIndex, null);
                        } else {
                          applySingleSlot(
                            slotIndex,
                            slots[slotIndex] === activeTool.subjectId
                              ? null
                              : activeTool.subjectId
                          );
                        }
                      }
                    }}
                    className={`relative h-full w-full cursor-crosshair transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-[#2C2A27] ${
                      colIdx < SLOTS_PER_HOUR - 1
                        ? colIdx === 2
                          ? 'border-r border-dashed border-[#BEB8AD]'
                          : 'border-r border-dotted border-[#D3CEC4]'
                        : ''
                    }`}
                  >
                    {subject ? (
                      <span
                        aria-hidden="true"
                        className={`block absolute inset-y-[3px] transition-opacity ${
                          prevSame ? 'left-0 rounded-l-none' : 'left-[2px] rounded-l-[2px]'
                        } ${
                          nextSame ? 'right-0 rounded-r-none' : 'right-[2px] rounded-r-[2px]'
                        } ${isHovered ? 'opacity-90' : 'opacity-80'}`}
                        style={{ backgroundColor: subject.color }}
                      />
                    ) : isHovered ? (
                      <span
                        aria-hidden="true"
                        className="block absolute inset-[3px] rounded-[2px] bg-[#2C2A27]/10"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
