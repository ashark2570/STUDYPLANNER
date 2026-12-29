import { ViewMode } from '../types/planner';

interface TopBarProps {
  view: ViewMode;
  onChangeView: (view: ViewMode) => void;
  onOpenBackup: () => void;
}

const NAV_ITEMS: { id: ViewMode; label: string }[] = [
  { id: 'planner', label: '오늘의 기록' },
  { id: 'calendar', label: '캘린더' },
  { id: 'stats', label: '공부 통계' },
];

export function TopBar({ view, onChangeView, onOpenBackup }: TopBarProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#D5D0C6]/90 bg-[#EAE6DF]/92 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1080px] items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 h-14">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onChangeView('planner')}
          className="text-base sm:text-lg font-semibold tracking-tight text-[#2C2A27] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3B5B8C] rounded-sm"
        >
          십분 플래너
        </button>

        {/* Zone 2: Clean typographic navigation links */}
        <nav aria-label="주요 메뉴" className="flex items-center gap-4 sm:gap-7 h-full">
          {NAV_ITEMS.map((item) => {
            const isActive = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`relative h-full flex items-center text-xs sm:text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#3B5B8C] ${
                  isActive
                    ? 'font-semibold text-[#2C2A27]'
                    : 'font-medium text-[#6E6A63] hover:text-[#2C2A27]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2C2A27]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenBackup}
            className="px-3 sm:px-4 py-1.5 text-xs font-medium text-[#FAF8F3] bg-[#2C2A27] hover:bg-[#413E39] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B5B8C]"
          >
            백업 · 인쇄
          </button>
        </div>
      </div>
    </header>
  );
}
