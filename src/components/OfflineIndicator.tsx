import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      className="no-print fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-md border border-[#2C2A27] bg-[#2C2A27] px-3.5 py-2 text-xs font-medium text-[#FAF8F3] shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 text-[#E8C587] shrink-0" />
      <span>오프라인 모드 — 기기에 저장된 플래너로 계속 기록 중입니다</span>
    </div>
  );
}
