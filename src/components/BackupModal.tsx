import { useRef, useState } from 'react';
import { Download, Printer, Trash2, Upload, X } from 'lucide-react';
import { formatKoreanDate } from '../utils/dateUtils';
import { PWAInstallButton } from './PWAInstallButton';

interface BackupModalProps {
  selectedDate: string;
  onClose: () => void;
  onExportJson: () => void;
  onImportJson: (rawText: string) => boolean;
  onClearCurrentDay: () => void;
}

export function BackupModal({
  selectedDate,
  onClose,
  onExportJson,
  onImportJson,
  onClearCurrentDay,
}: BackupModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const ok = onImportJson(text);
      if (ok) {
        setStatusMessage({
          type: 'ok',
          text: '백업 파일을 성공적으로 불러왔습니다.',
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: '올바른 십분 플래너 백업 파일(JSON)이 아닙니다.',
        });
      }
    } catch {
      setStatusMessage({
        type: 'error',
        text: '파일을 읽는 중 문제가 발생했습니다.',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#2C2A27]/35 p-4 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-md border border-[#CCC6BC] bg-[#FAF8F3] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#D5D0C6] pb-3">
          <div>
            <h2
              id="backup-modal-title"
              className="text-base font-semibold text-[#2C2A27]"
            >
              백업 및 인쇄
            </h2>
            <p className="mt-0.5 text-xs text-[#6E6A63]">
              기록은 현재 브라우저에 자동 저장됩니다. 다른 기기로 옮기거나 보관하려면 JSON 백업을 활용하세요.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded p-1 text-[#6E6A63] hover:bg-[#EAE6DF] hover:text-[#2C2A27] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          <PWAInstallButton variant="modal" />
          <button
            type="button"
            onClick={() => {
              onExportJson();
              setStatusMessage({
                type: 'ok',
                text: '백업 파일(JSON)을 내려받았습니다.',
              });
            }}
            className="flex w-full items-center gap-3 rounded-md border border-[#D5D0C6] bg-white/75 px-4 py-3 text-left text-sm font-medium text-[#2C2A27] hover:bg-[#F1EDE4] transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4 text-[#4B6E9E] shrink-0" />
            <div>
              <div>전체 기록 백업 파일 저장</div>
              <div className="text-[11px] font-normal text-[#6E6A63]">
                과목, 디데이, 공통 메모, 계획표, 모든 날짜 기록을 JSON으로 저장
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full items-center gap-3 rounded-md border border-[#D5D0C6] bg-white/75 px-4 py-3 text-left text-sm font-medium text-[#2C2A27] hover:bg-[#F1EDE4] transition-colors cursor-pointer"
          >
            <Upload className="h-4 w-4 text-[#548269] shrink-0" />
            <div>
              <div>백업 파일 불러오기</div>
              <div className="text-[11px] font-normal text-[#6E6A63]">
                저장해 둔 JSON 백업 파일로 현재 기록을 복원
              </div>
            </div>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="sr-only"
          />

          <button
            type="button"
            onClick={() => {
              onClose();
              setTimeout(() => window.print(), 120);
            }}
            className="flex w-full items-center gap-3 rounded-md border border-[#D5D0C6] bg-white/75 px-4 py-3 text-left text-sm font-medium text-[#2C2A27] hover:bg-[#F1EDE4] transition-colors cursor-pointer"
          >
            <Printer className="h-4 w-4 text-[#6E6A63] shrink-0" />
            <div>
              <div>현재 페이지 인쇄</div>
              <div className="text-[11px] font-normal text-[#6E6A63]">
                스프링과 버튼을 숨기고 종이 양식만 깔끔하게 인쇄
              </div>
            </div>
          </button>
        </div>

        {/* Safe inline clear day action */}
        <div className="mt-5 border-t border-[#D5D0C6] pt-4">
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 text-xs text-[#6E6A63] hover:text-[#A34557] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {formatKoreanDate(selectedDate)} 기록 비우기
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-[#BA6576]/10 px-3 py-2 text-xs">
              <span className="text-[#7E3443]">
                이 날짜의 내용을 모두 비울까요?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="text-[#6E6A63] hover:text-[#2C2A27] cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearCurrentDay();
                    setConfirmClear(false);
                    setStatusMessage({
                      type: 'ok',
                      text: `${formatKoreanDate(selectedDate)} 기록을 비웠습니다.`,
                    });
                  }}
                  className="rounded bg-[#A34557] px-2.5 py-1 font-medium text-white hover:bg-[#8E3A4A] cursor-pointer"
                >
                  비우기
                </button>
              </div>
            </div>
          )}
        </div>

        {statusMessage && (
          <p
            role="status"
            className={`mt-3 text-xs font-medium ${
              statusMessage.type === 'ok' ? 'text-[#3D6A51]' : 'text-[#A34557]'
            }`}
          >
            {statusMessage.text}
          </p>
        )}
      </div>
    </div>
  );
}
