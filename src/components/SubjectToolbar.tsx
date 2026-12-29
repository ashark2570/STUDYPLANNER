import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Pencil,
  Plus,
  Trash2,
  X,
  Check,
} from 'lucide-react';
import {
  ActiveTool,
  SUBJECT_PALETTE,
  Subject,
} from '../types/planner';
import { formatShortDate } from '../utils/dateUtils';
import { PWAInstallButton } from './PWAInstallButton';

interface SubjectToolbarProps {
  selectedDate: string;
  todayKey: string;
  subjects: Subject[];
  activeTool: ActiveTool;
  onPrevDay: () => void;
  onNextDay: () => void;
  onGoToday: () => void;
  onSelectTool: (tool: ActiveTool) => void;
  onAddSubject: (name: string, color: string) => void;
  onUpdateSubject: (id: string, name: string, color: string) => void;
  onDeleteSubject: (id: string) => void;
}

export function SubjectToolbar({
  selectedDate,
  todayKey,
  subjects,
  activeTool,
  onPrevDay,
  onNextDay,
  onGoToday,
  onSelectTool,
  onAddSubject,
  onUpdateSubject,
  onDeleteSubject,
}: SubjectToolbarProps) {
  const [isManageOpen, setIsManageOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState<string>(SUBJECT_PALETTE[4].hex);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState<string>(SUBJECT_PALETTE[0].hex);

  const isToday = selectedDate === todayKey;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddSubject(trimmed, newColor);
    setNewName('');
    const nextColor =
      SUBJECT_PALETTE[(subjects.length + 1) % SUBJECT_PALETTE.length].hex;
    setNewColor(nextColor);
  };

  const startEdit = (subj: Subject) => {
    setEditingId(subj.id);
    setEditName(subj.name);
    setEditColor(subj.color);
  };

  const commitEdit = () => {
    if (!editingId) return;
    const trimmed = editName.trim();
    if (!trimmed) return;
    onUpdateSubject(editingId, trimmed, editColor);
    setEditingId(null);
  };

  return (
    <div className="no-print mb-4 flex flex-col gap-3">
      {/* Row 1: Date switcher & Subject Manager trigger */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPrevDay}
            aria-label="이전 날짜"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-[#CCC6BC] bg-[#FAF8F3] text-[#2C2A27] hover:bg-[#F1EDE4] transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-2.5 text-sm font-medium text-[#2C2A27] font-mono tabular-nums whitespace-nowrap">
            {formatShortDate(selectedDate)}
          </span>
          <button
            type="button"
            onClick={onNextDay}
            aria-label="다음 날짜"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-[#CCC6BC] bg-[#FAF8F3] text-[#2C2A27] hover:bg-[#F1EDE4] transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          {!isToday && (
            <button
              type="button"
              onClick={onGoToday}
              className="ml-1 h-9 px-3 rounded-md border border-[#CCC6BC] bg-[#FAF8F3] text-xs font-medium text-[#2C2A27] hover:bg-[#F1EDE4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              오늘
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton variant="toolbar" />
          <button
            type="button"
            onClick={() => setIsManageOpen((prev) => !prev)}
            className="inline-flex h-9 items-center gap-1.5 px-3 rounded-md border border-[#CCC6BC] bg-[#FAF8F3] text-xs font-medium text-[#2C2A27] hover:bg-[#F1EDE4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5 text-[#6E6A63]" />
            {isManageOpen ? '과목 편집 닫기' : '과목 편집'}
          </button>
        </div>
      </div>

      {/* Row 2: Active highlighter pen selector */}
      <div
        role="toolbar"
        aria-label="과목 형광펜 선택"
        className="flex flex-wrap items-center gap-1.5 border-y border-[#D5D0C6] py-2.5"
      >
        <span className="mr-1.5 text-xs font-medium text-[#6E6A63] whitespace-nowrap">
          형광펜
        </span>
        {subjects.map((subject) => {
          const isSelected =
            activeTool.type === 'subject' && activeTool.subjectId === subject.id;
          return (
            <button
              key={subject.id}
              type="button"
              onClick={() => onSelectTool({ type: 'subject', subjectId: subject.id })}
              aria-pressed={isSelected}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                isSelected
                  ? 'bg-[#2C2A27] text-[#FAF8F3] border-[#2C2A27] shadow-sm'
                  : 'bg-[#FAF8F3] text-[#2C2A27] border-[#D5D0C6] hover:border-[#9E978B]'
              }`}
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-[2px] shrink-0"
                style={{ backgroundColor: subject.color }}
              />
              {subject.name}
            </button>
          );
        })}

        <span aria-hidden="true" className="mx-1 h-4 w-px bg-[#CCC6BC]" />

        <button
          type="button"
          onClick={() => onSelectTool({ type: 'eraser' })}
          aria-pressed={activeTool.type === 'eraser'}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
            activeTool.type === 'eraser'
              ? 'bg-[#2C2A27] text-[#FAF8F3] border-[#2C2A27] shadow-sm'
              : 'bg-[#FAF8F3] text-[#6E6A63] border-[#D5D0C6] hover:text-[#2C2A27] hover:border-[#9E978B]'
          }`}
        >
          <Eraser className="h-3.5 w-3.5" />
          지우개
        </button>

        <span className="ml-auto hidden lg:inline text-[11px] text-[#6E6A63] whitespace-nowrap">
          형광펜을 선택해 계획 칸과 실행(10분) 칸을 클릭·드래그하세요
        </span>
      </div>

      {/* Inline expandable Subject Manager panel */}
      {isManageOpen && (
        <div className="rounded-md border border-[#CCC6BC] bg-[#FAF8F3] p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#2C2A27]">과목 및 색상 관리</h3>
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setIsManageOpen(false);
              }}
              aria-label="닫기"
              className="rounded p-1 text-[#6E6A63] hover:bg-[#EAE6DF] hover:text-[#2C2A27] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <ul className="divide-y divide-[#E4DFD5]">
            {subjects.map((subj) => {
              const isEditing = editingId === subj.id;
              return (
                <li
                  key={subj.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  {isEditing ? (
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={editName}
                        maxLength={20}
                        onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit();
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="h-8 w-36 rounded border border-[#B9B3A8] bg-white px-2 text-xs text-[#2C2A27] focus:border-[#3B5B8C] focus:outline-none"
                        autoFocus
                      />
                      <div className="flex flex-wrap items-center gap-1">
                        {SUBJECT_PALETTE.map((swatch) => (
                          <button
                            key={swatch.hex}
                            type="button"
                            title={swatch.name}
                            onClick={() => setEditColor(swatch.hex)}
                            className={`h-5 w-5 rounded-[3px] cursor-pointer transition-transform ${
                              editColor === swatch.hex
                                ? 'scale-110 ring-2 ring-[#2C2A27] ring-offset-1'
                                : 'opacity-80 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: swatch.hex }}
                          />
                        ))}
                      </div>
                      <div className="ml-auto flex items-center gap-1">
                        <button
                          type="button"
                          onClick={commitEdit}
                          className="inline-flex h-7 items-center gap-1 rounded bg-[#2C2A27] px-2.5 text-xs text-[#FAF8F3] hover:bg-[#413E39] cursor-pointer"
                        >
                          <Check className="h-3 w-3" />
                          저장
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="h-7 rounded px-2 text-xs text-[#6E6A63] hover:bg-[#EAE6DF] cursor-pointer"
                        >
                          취소
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3.5 w-3.5 rounded-[2px] shrink-0"
                          style={{ backgroundColor: subj.color }}
                        />
                        <span className="text-sm font-medium text-[#2C2A27]">
                          {subj.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(subj)}
                          className="rounded px-2 py-1 text-xs text-[#6E6A63] hover:bg-[#EAE6DF] hover:text-[#2C2A27] cursor-pointer"
                        >
                          수정
                        </button>
                        {subjects.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteSubject(subj.id)}
                            aria-label={`${subj.name} 삭제`}
                            className="rounded p-1 text-[#969187] hover:bg-[#B85D6E]/12 hover:text-[#A34557] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>

          {/* Add new subject form */}
          <form
            onSubmit={handleAdd}
            className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#D5D0C6] pt-3"
          >
            <input
              type="text"
              value={newName}
              maxLength={20}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="새 항목 이름 (예: 학원, 인강, 한국사, 자습)"
              className="h-9 flex-1 min-w-[160px] rounded border border-[#CCC6BC] bg-white px-3 text-xs text-[#2C2A27] placeholder:text-[#969187] focus:border-[#3B5B8C] focus:outline-none"
            />
            <div className="flex flex-wrap items-center gap-1">
              {SUBJECT_PALETTE.map((swatch) => (
                <button
                  key={swatch.hex}
                  type="button"
                  title={swatch.name}
                  onClick={() => setNewColor(swatch.hex)}
                  className={`h-5 w-5 rounded-[3px] cursor-pointer transition-transform ${
                    newColor === swatch.hex
                      ? 'scale-110 ring-2 ring-[#2C2A27] ring-offset-1'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              ))}
            </div>
            <button
              type="submit"
              disabled={!newName.trim()}
              className="inline-flex h-9 items-center gap-1 rounded-md bg-[#2C2A27] px-3 text-xs font-medium text-[#FAF8F3] hover:bg-[#413E39] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              추가
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
