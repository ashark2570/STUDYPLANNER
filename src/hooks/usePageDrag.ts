import { useRef, type PointerEvent } from 'react';
import { canTurnPage, turnPage } from '../utils/turnPage';

type Drag = {
  id: number;
  x: number;
  y: number;
  width: number;
  direction?: 1 | -1;
  lastTime: number;
  distance: number;
  velocity: number;
  restore: () => void;
  turn?: ReturnType<typeof turnPage>;
};

export function usePageDrag(shift: (delta: number) => void, restore: () => void) {
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    drag.current = null;
    suppressClick.current = false;
    const target = e.target as Element;
    if (target.closest('input, textarea, select, a, [contenteditable], .touch-none, .overflow-x-auto')) return;
    drag.current = {
      id: e.pointerId, x: e.clientX, y: e.clientY, width: e.currentTarget.clientWidth,
      restore, lastTime: e.timeStamp, velocity: 0, distance: 0,
    };
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!e.buttons) { end(e); return; }
    const dx = d.x - e.clientX;
    if (!d.direction) {
      const dy = Math.abs(e.clientY - d.y);
      if (Math.max(Math.abs(dx), dy) < 10) return;
      if (Math.abs(dx) < dy * 1.3) {
        drag.current = null;
        return;
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      suppressClick.current = true;
      const delta = dx > 0 ? 1 : -1;
      d.direction = delta;
      if (canTurnPage()) d.turn = turnPage(delta > 0, () => shift(delta), true);
    }
    const distance = Math.max(0, dx * d.direction);
    d.velocity = (distance - d.distance) / Math.max(8, e.timeStamp - d.lastTime);
    d.lastTime = e.timeStamp;
    d.distance = distance;
    d.turn?.move(distance, d.y, e.clientY);
  }

  function end(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.direction) return;
    const distance = (d.x - e.clientX) * d.direction;
    const flick = distance > d.width * .09 && d.velocity > .7 && e.timeStamp - d.lastTime < 90;
    const commit = e.type === 'pointerup' && (distance >= d.width * .39 || flick);
    if (d.turn) {
      d.turn.finish(commit);
      if (!commit) d.restore();
    } else if (commit) {
      shift(d.direction);
    }
  }

  return {
    onPointerDown, onPointerMove, onPointerUp: end, onPointerCancel: end,
    onLostPointerCapture(e: PointerEvent<HTMLDivElement>) {
      if (e.target === e.currentTarget) end(e);
    },
    onClickCapture(e: React.MouseEvent) {
      if (suppressClick.current && e.detail > 0) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
  };
}
