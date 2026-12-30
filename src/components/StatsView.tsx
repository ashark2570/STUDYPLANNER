import { usePageDrag } from '../hooks/usePageDrag';
import { turnPage } from '../utils/turnPage';
import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DayEntry, Subject } from '../types/planner';
import {
  addDays,
  addMonths,
  formatKoreanDuration,
  getDayMinutes,
  getMonthDateKeys,
  getWeekDateKeys,
  getWeekdayKo,
  parseDateKey,
} from '../utils/dateUtils';
import { SpiralBinding } from './SpiralBinding';

interface StatsViewProps {
  selectedDate: string;
  days: Record<string, DayEntry>;
  subjects: Subject[];
  onGoToPlanner: () => void;
}

type StatsPeriod = 'week' | 'month';

export function StatsView({
  selectedDate,
  days,
  subjects,
  onGoToPlanner,
}: StatsViewProps) {
  const [period, setPeriod] = useState<StatsPeriod>('week');
  const [anchorDate, setAnchorDate] = useState(selectedDate);

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const anchorParsed = parseDateKey(anchorDate);
  const anchorYear = anchorParsed.getFullYear();
  const anchorMonth = anchorParsed.getMonth();

  const dateKeys = useMemo(() => {
    return period === 'week'
      ? getWeekDateKeys(anchorDate)
      : getMonthDateKeys(anchorYear, anchorMonth);
  }, [period, anchorDate, anchorYear, anchorMonth]);

  const periodLabel = useMemo(() => {
    if (period === 'week') {
      const start = dateKeys[0];
      const end = dateKeys[6];
      return `${start.slice(5).replace('-', '.')} – ${end.slice(5).replace('-', '.')}`;
    }
    return `${anchorYear}년 ${anchorMonth + 1}월`;
  }, [period, dateKeys, anchorYear, anchorMonth]);

  const handleShift = (delta: number) => {
    if (period === 'week') {
      setAnchorDate((prev) => addDays(prev, delta * 7));
    } else {
      const next = addMonths(anchorYear, anchorMonth, delta);
      const nextKey = `${next.year}-${String(next.monthIndex + 1).padStart(2, '0')}-01`;
      setAnchorDate(nextKey);
    }
  };

  // Build stacked chart rows and aggregated totals (actual + planned per subject)
  const analytics = useMemo(() => {
    let totalMinutes = 0;
    let totalPlannedMinutes = 0;
    let studiedDays = 0;
    let totalTasks = 0;
    let completedTasks = 0;
    const subjectTotals: Record<string, number> = {};
    const subjectPlannedTotals: Record<string, number> = {};

    const chartData = dateKeys.map((dk) => {
      const entry = days[dk];
      const row: Record<string, string | number> = {
        dateKey: dk,
        label:
          period === 'week'
            ? `${Number(dk.slice(8))}일(${getWeekdayKo(dk)})`
            : `${Number(dk.slice(8))}`,
      };

      const minutes = getDayMinutes(entry?.slots);
      totalMinutes += minutes;
      if (minutes > 0) studiedDays += 1;

      if (entry?.tasks) {
        for (const t of entry.tasks) {
          if (t.text.trim().length > 0) {
            totalTasks += 1;
            if (t.completed) completedTasks += 1;
          }
        }
      }

      if (entry?.slots) {
        for (const subjId of Object.values(entry.slots)) {
          const key = subjectMap.has(subjId) ? subjId : '__other__';
          subjectTotals[key] = (subjectTotals[key] ?? 0) + 10;
          row[key] = ((row[key] as number) ?? 0) + 10 / 60; // hours
        }
      }

      if (entry?.plannedHours) {
        for (const subjId of Object.values(entry.plannedHours)) {
          const key = subjectMap.has(subjId) ? subjId : '__other__';
          subjectPlannedTotals[key] = (subjectPlannedTotals[key] ?? 0) + 60;
          totalPlannedMinutes += 60;
        }
      }

      return row;
    });

    // Include all active subjects so the user can see 0-minute subjects too
    const allIds = new Set<string>([
      ...subjects.map((s) => s.id),
      ...Object.keys(subjectTotals),
      ...Object.keys(subjectPlannedTotals),
    ]);

    const subjectBreakdown = Array.from(allIds)
      .map((id) => {
        const subj = subjectMap.get(id);
        const minutes = subjectTotals[id] ?? 0;
        const plannedMinutes = subjectPlannedTotals[id] ?? 0;
        const slotCount = Math.round(minutes / 10);
        return {
          id,
          name: subj?.name ?? '삭제된 과목',
          color: subj?.color ?? '#969187',
          minutes,
          slotCount,
          avgMinutes: studiedDays > 0 ? Math.round(minutes / studiedDays) : 0,
          plannedMinutes,
          planRate:
            plannedMinutes > 0
              ? Math.round((minutes / plannedMinutes) * 100)
              : null,
          percent:
            totalMinutes > 0 ? Math.round((minutes / totalMinutes) * 100) : 0,
        };
      })
      .sort((a, b) => {
        if (b.minutes !== a.minutes) return b.minutes - a.minutes;
        return b.plannedMinutes - a.plannedMinutes;
      });

    const donutData = subjectBreakdown.filter((item) => item.minutes > 0);

    return {
      totalMinutes,
      totalPlannedMinutes,
      studiedDays,
      avgMinutes: studiedDays > 0 ? Math.round(totalMinutes / studiedDays) : 0,
      taskRate:
        totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : null,
      completedTasks,
      totalTasks,
      chartData,
      subjectBreakdown,
      donutData,
      hasAnyPlan: totalPlannedMinutes > 0,
    };
  }, [dateKeys, days, period, subjectMap, subjects]);

  const hasDeletedSubjects = analytics.donutData.some(
    (s) => s.id === '__other__'
  );

  const pageDrag = usePageDrag(handleShift, () => setAnchorDate(anchorDate));

  return (
    <div {...pageDrag} className="flex items-stretch touch-pan-y touch-pinch-zoom select-none">
      <SpiralBinding />

      <section className="paper-sheet flex-1 min-w-0 rounded-r-md rounded-l-[2px] border border-[#D7D1C6] pl-5 sm:pl-12 pr-5 sm:pr-8 py-6 sm:py-8">
        {/* Header: Segmented period toggle & range switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-[1.5px] border-[#7E786E] pb-4">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold text-[#2C2A27] whitespace-nowrap">
              공부 통계
            </h1>
            <div className="flex items-center rounded-md border border-[#CCC6BC] bg-[#EFEBE2] p-0.5">
              <button
                type="button"
                onClick={() => period !== 'week' && turnPage(false, () => setPeriod('week'))}
                className={`px-3 py-1 text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                  period === 'week'
                    ? 'bg-[#FAF8F3] text-[#2C2A27] shadow-sm'
                    : 'text-[#6E6A63] hover:text-[#2C2A27]'
                }`}
              >
                주간
              </button>
              <button
                type="button"
                onClick={() => period !== 'month' && turnPage(true, () => setPeriod('month'))}
                className={`px-3 py-1 text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                  period === 'month'
                    ? 'bg-[#FAF8F3] text-[#2C2A27] shadow-sm'
                    : 'text-[#6E6A63] hover:text-[#2C2A27]'
                }`}
              >
                월간
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => turnPage(false, () => handleShift(-1))}
              aria-label="이전 기간"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[#CCC6BC] bg-white/70 text-[#2C2A27] hover:bg-[#F1EDE4] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-mono text-sm font-medium tabular-nums text-[#2C2A27] whitespace-nowrap">
              {periodLabel}
            </span>
            <button
              type="button"
              onClick={() => turnPage(true, () => handleShift(1))}
              aria-label="다음 기간"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[#CCC6BC] bg-white/70 text-[#2C2A27] hover:bg-[#F1EDE4] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 4-column unboxed editorial summary strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 border-b border-[#CFCAC0]">
          <div className="py-5 pr-4 border-b md:border-b-0 md:border-r border-[#E2DDD3]">
            <div className="text-[11px] font-medium text-[#6E6A63]">총 공부 시간</div>
            <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#2C2A27]">
              {formatKoreanDuration(analytics.totalMinutes)}
            </div>
            {analytics.hasAnyPlan && (
              <div className="mt-1 text-[11px] font-mono tabular-nums text-[#6E6A63]">
                계획 {formatKoreanDuration(analytics.totalPlannedMinutes)}
              </div>
            )}
          </div>
          <div className="py-5 pl-4 md:px-5 border-b md:border-b-0 md:border-r border-[#E2DDD3]">
            <div className="text-[11px] font-medium text-[#6E6A63]">일 평균 시간</div>
            <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#2C2A27]">
              {formatKoreanDuration(analytics.avgMinutes)}
            </div>
          </div>
          <div className="py-5 pr-4 md:px-5 md:border-r border-[#E2DDD3]">
            <div className="text-[11px] font-medium text-[#6E6A63]">기록한 날</div>
            <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#2C2A27]">
              {analytics.studiedDays}
              <span className="ml-1 text-sm font-normal text-[#6E6A63]">
                / {dateKeys.length}일
              </span>
            </div>
          </div>
          <div className="py-5 pl-4 md:pl-5">
            <div className="text-[11px] font-medium text-[#6E6A63]">할 일 달성률</div>
            <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#2C2A27]">
              {analytics.taskRate !== null ? (
                <>
                  {analytics.taskRate}%
                  <span className="ml-1.5 text-xs font-normal text-[#6E6A63]">
                    ({analytics.completedTasks}/{analytics.totalTasks})
                  </span>
                </>
              ) : (
                <span className="text-lg font-normal text-[#969187]">—</span>
              )}
            </div>
          </div>
        </div>

        {/* Empty state or Charts */}
        {analytics.totalMinutes === 0 && !analytics.hasAnyPlan ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-base font-medium text-[#2C2A27]">
              아직 이 기간에 기록된 공부 시간이 없습니다.
            </p>
            <p className="mt-1.5 text-sm text-[#6E6A63]">
              오늘의 기록 화면에서 시간별 계획을 세우고 타임테이블 10분 칸을 색칠하면 통계가 자동으로 채워집니다.
            </p>
            <button
              type="button"
              onClick={onGoToPlanner}
              className="mt-5 rounded-md bg-[#2C2A27] px-5 py-2.5 text-xs font-medium text-[#FAF8F3] hover:bg-[#413E39] transition-colors cursor-pointer"
            >
              오늘의 기록 작성하기
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-8">
            {/* Subject Study Volume: Donut Chart + Detailed Table */}
            <div>
              <div className="mb-4 flex items-baseline justify-between gap-2">
                <h2 className="text-xs font-semibold text-[#5B564E]">
                  과목별 공부량
                </h2>
                <span className="text-[11px] text-[#6E6A63]">
                  {analytics.hasAnyPlan
                    ? '실제 기록 시간 · 10분 칸 수 · 계획 대비 달성률'
                    : '실제 기록 시간 · 10분 칸 수 · 비중'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[210px_minmax(0,1fr)] gap-6 items-center">
                {/* Donut Chart */}
                <div className="relative h-[200px] w-full flex items-center justify-center">
                  {analytics.totalMinutes > 0 ? (
                    <>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={analytics.donutData}
                            dataKey="minutes"
                            nameKey="name"
                            innerRadius={56}
                            outerRadius={84}
                            paddingAngle={1.5}
                            stroke="none"
                          >
                            {analytics.donutData.map((item) => (
                              <Cell key={item.id} fill={item.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#FAF8F3',
                              borderColor: '#C6C0B4',
                              borderRadius: '6px',
                              fontSize: '12px',
                              color: '#2C2A27',
                            }}
                            formatter={(value: unknown, name: unknown) => {
                              const mins =
                                typeof value === 'number'
                                  ? value
                                  : Number(value) || 0;
                              return [formatKoreanDuration(mins), String(name)];
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-[10px] text-[#6E6A63]">합계</span>
                        <span className="font-mono text-sm font-semibold tabular-nums text-[#2C2A27]">
                          {formatKoreanDuration(analytics.totalMinutes)}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="flex h-40 w-40 items-center justify-center rounded-full border-2 border-dashed border-[#D5D0C6] text-center text-xs text-[#6E6A63] px-4">
                      계획만 등록됨
                    </div>
                  )}
                </div>

                {/* Detailed Subject Study Volume Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#B9B3A8] text-[11px] font-medium text-[#6E6A63]">
                        <th className="py-2 pr-3 font-medium">과목</th>
                        <th className="py-2 px-2 font-medium text-right">공부 시간</th>
                        <th className="py-2 px-2 font-medium text-right hidden sm:table-cell">
                          칸 수
                        </th>
                        <th className="py-2 px-2 font-medium text-right hidden sm:table-cell">
                          기록일 평균
                        </th>
                        <th className="py-2 px-2 font-medium text-right">비중</th>
                        {analytics.hasAnyPlan && (
                          <th className="py-2 pl-2 font-medium text-right whitespace-nowrap">
                            계획 대비
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4DFD5]">
                      {analytics.subjectBreakdown.map((item) => {
                        const isEmpty =
                          item.minutes === 0 && item.plannedMinutes === 0;
                        return (
                          <tr
                            key={item.id}
                            className={isEmpty ? 'text-[#969187]' : 'text-[#2C2A27]'}
                          >
                            <td className="py-2.5 pr-3">
                              <div className="flex items-center gap-2 min-w-[78px]">
                                <span
                                  aria-hidden="true"
                                  className="h-2.5 w-2.5 rounded-[2px] shrink-0"
                                  style={{
                                    backgroundColor: item.color,
                                    opacity: isEmpty ? 0.45 : 1,
                                  }}
                                />
                                <span className="text-sm font-medium truncate">
                                  {item.name}
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 w-full max-w-[160px] overflow-hidden rounded-[1px] bg-[#E8E2D7]">
                                <div
                                  className="h-full transition-all duration-300"
                                  style={{
                                    width: `${item.minutes > 0 ? Math.max(item.percent, 3) : 0}%`,
                                    backgroundColor: item.color,
                                  }}
                                />
                              </div>
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono text-sm font-semibold tabular-nums whitespace-nowrap">
                              {formatKoreanDuration(item.minutes)}
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums text-[#6E6A63] whitespace-nowrap hidden sm:table-cell">
                              {item.slotCount}칸
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums text-[#6E6A63] whitespace-nowrap hidden sm:table-cell">
                              {item.minutes > 0
                                ? formatKoreanDuration(item.avgMinutes)
                                : '—'}
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                              {item.percent}%
                            </td>
                            {analytics.hasAnyPlan && (
                              <td className="py-2.5 pl-2 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                                {item.plannedMinutes > 0 ? (
                                  <span className="text-[#2C2A27]">
                                    {item.planRate}%
                                    <span className="ml-1 text-[10px] text-[#6E6A63]">
                                      ({formatKoreanDuration(item.plannedMinutes)})
                                    </span>
                                  </span>
                                ) : (
                                  <span className="text-[#ABA59A]">—</span>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Stacked Bar Chart */}
            {analytics.totalMinutes > 0 && (
              <div className="border-t-[1.5px] border-[#7E786E] pt-5">
                <div className="mb-3 flex items-baseline justify-between gap-2">
                  <h2 className="text-xs font-semibold text-[#5B564E]">
                    일별 공부 시간 (시간)
                  </h2>
                  <span className="text-[11px] text-[#6E6A63]">
                    막대 위에 마우스를 올려 과목별 시간을 확인하세요
                  </span>
                </div>
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analytics.chartData}
                      margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#DCD6CA"
                      />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: '#6E6A63' }}
                        tickLine={false}
                        axisLine={{ stroke: '#B9B3A8' }}
                        interval={period === 'month' ? 2 : 0}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#6E6A63' }}
                        tickLine={false}
                        axisLine={false}
                        allowDecimals={true}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(44,42,39,0.05)' }}
                        contentStyle={{
                          backgroundColor: '#FAF8F3',
                          borderColor: '#C6C0B4',
                          borderRadius: '6px',
                          fontSize: '12px',
                          color: '#2C2A27',
                        }}
                        formatter={(value: unknown, name: unknown) => {
                          const hoursNum =
                            typeof value === 'number'
                              ? value
                              : Number(value) || 0;
                          const mins = Math.round(hoursNum * 60);
                          const label =
                            name === '__other__'
                              ? '삭제된 과목'
                              : subjectMap.get(String(name))?.name ??
                                String(name);
                          return [formatKoreanDuration(mins), label];
                        }}
                      />
                      {subjects.map((subj) => (
                        <Bar
                          key={subj.id}
                          dataKey={subj.id}
                          stackId="study"
                          fill={subj.color}
                          maxBarSize={period === 'week' ? 38 : 16}
                        />
                      ))}
                      {hasDeletedSubjects && (
                        <Bar
                          dataKey="__other__"
                          stackId="study"
                          fill="#969187"
                          maxBarSize={period === 'week' ? 38 : 16}
                        />
                      )}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
