import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'toolbar' | 'modal';
}

export function PWAInstallButton({
  variant = 'toolbar',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const label = isInstallable
    ? '앱으로 설치'
    : isIOS
      ? '홈 화면에 추가'
      : '앱 설치 안내';

  // In toolbar mode, render when installable or on iOS directly so toolbar stays quiet
  if (variant === 'toolbar' && !isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      {variant === 'modal' ? (
        <button
          type="button"
          onClick={handleClick}
          className="flex w-full items-center gap-3 rounded-md border border-[#D5D0C6] bg-white/75 px-4 py-3 text-left text-sm font-medium text-[#2C2A27] hover:bg-[#F1EDE4] transition-colors cursor-pointer"
        >
          <Download className="h-4 w-4 text-[#716194] shrink-0" />
          <div>
            <div>{label}</div>
            <div className="text-[11px] font-normal text-[#6E6A63]">
              {isInstallable
                ? '기기 홈 화면·바탕화면에 설치해 오프라인에서도 단독 실행'
                : '브라우저에서 홈 화면이나 바탕화면 앱으로 추가하는 방법 보기'}
            </div>
          </div>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#2C2A27] bg-[#2C2A27] px-3 text-xs font-medium text-[#FAF8F3] hover:bg-[#413E39] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          {label}
        </button>
      )}

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-[#2C2A27]/40 p-4 backdrop-blur-[1px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="w-full max-w-sm rounded-md border border-[#CCC6BC] bg-[#FAF8F3] p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#D5D0C6] pb-3">
              <h3
                id="pwa-guide-title"
                className="text-base font-semibold text-[#2C2A27]"
              >
                {isIOS ? 'iPhone · iPad 앱 설치' : '앱으로 설치하는 방법'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="닫기"
                className="rounded p-1 text-[#6E6A63] hover:bg-[#EAE6DF] hover:text-[#2C2A27] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-3.5 space-y-2.5 text-sm text-[#2C2A27] leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-semibold text-[#6E6A63] mt-0.5">
                    1.
                  </span>
                  <span>
                    Safari 하단(또는 상단)의{' '}
                    <span className="inline-flex items-center gap-0.5 font-semibold">
                      공유 <Share className="inline h-3.5 w-3.5" />
                    </span>{' '}
                    버튼을 누르세요.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-semibold text-[#6E6A63] mt-0.5">
                    2.
                  </span>
                  <span>
                    메뉴를 내려 <strong>홈 화면에 추가</strong>를 선택하고
                    오른쪽 위 <strong>추가</strong>를 누르면 앱처럼 실행됩니다.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-3.5 space-y-2.5 text-sm text-[#2C2A27] leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-semibold text-[#6E6A63] mt-0.5">
                    1.
                  </span>
                  <span>
                    <strong>PC (Chrome / Edge):</strong> 주소창 오른쪽의{' '}
                    <strong>설치</strong> 아이콘(또는 메뉴 → 앱 설치)을 누르세요.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-semibold text-[#6E6A63] mt-0.5">
                    2.
                  </span>
                  <span>
                    <strong>Android (Chrome):</strong> 오른쪽 위 점 세 개 메뉴 →{' '}
                    <strong>홈 화면에 추가 / 앱 설치</strong>를 누르세요.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-semibold text-[#6E6A63] mt-0.5">
                    3.
                  </span>
                  <span>
                    <strong>iPhone · iPad (Safari):</strong> 공유 버튼 →{' '}
                    <strong>홈 화면에 추가</strong>를 선택하세요.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-md bg-[#2C2A27] py-2 text-xs font-medium text-[#FAF8F3] hover:bg-[#413E39] transition-colors cursor-pointer"
            >
              확인
            </button>
          </div>
        </div>
      )}
    </>
  );
}
