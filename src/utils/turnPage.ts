import { flushSync } from 'react-dom';

export function canTurnPage() {
  return !matchMedia('(prefers-reduced-motion: reduce)').matches;
}

let clearTurn: (() => void) | undefined;

function layer(parent: HTMLElement, className = '') {
  const element = document.createElement('div');
  element.className = className;
  parent.append(element);
  return element;
}

// Keep the live form editable. Only inert copies are clipped and reflected.
export function turnPage(forward: boolean, update: () => void, dragging = false) {
  clearTurn?.();
  const old = document.querySelector<HTMLElement>('main .paper-sheet');
  if (!old || !canTurnPage()) {
    update();
    return;
  }
  const previous = old.cloneNode(true) as HTMLElement;
  flushSync(update);
  const live = document.querySelector<HTMLElement>('main .paper-sheet');
  if (!live) return;

  const rect = live.getBoundingClientRect();
  const { width: w, height: h } = rect;
  const overlay = layer(document.body, 'page-curl no-print');
  overlay.inert = true;
  Object.assign(overlay.style, {
    top: rect.top + scrollY + 'px', left: rect.left + scrollX + 'px',
    width: w + 'px', height: h + 'px',
  });
  if (!forward) overlay.append(previous);
  const front = forward ? previous : live.cloneNode(true) as HTMLElement;
  overlay.append(front);
  const shade = layer(overlay);
  const flap = layer(overlay);
  const back = layer(flap, 'curl-back');
  back.append(front.cloneNode(true));
  const gloss = layer(overlay);

  let frame = 0;
  let progress = 0;
  let top = true;
  let lift = w * .22;
  const visibleTop = Math.max(0, -rect.top);
  const visibleBottom = Math.min(h, innerHeight - rect.top);

  function draw(value: number) {
    progress = value;
    const p = forward ? value : 1 - value;
    const dx = 2 * w * p;
    const dy = (top ? 1 : -1) * Math.min(dx * .62, Math.max(0, lift)) * Math.sin(Math.PI * p);
    // The fold bisects the line between the corner and its dragged position.
    const angle = Math.atan2(-dy, dx);
    const x = w - dx / 2;
    const y = (top ? visibleTop : visibleBottom) + dy / 2;
    const edge = (row: number) => x - (row - y) * Math.tan(angle);
    const clip = `polygon(0 0, ${edge(0)}px 0, ${edge(h)}px 100%, 0 100%)`;
    front.style.clipPath = flap.style.clipPath = clip;

    // Reflect the printed side across the fold to show faint ink on the back.
    const c = Math.cos(2 * angle);
    const s = Math.sin(2 * angle);
    back.style.transform = `matrix(${-c},${-s},${-s},${c},${x * (1+c) + y*s},${y * (1-c) + x*s})`;
    const radius = Math.min(48, w * .1, dx * .4, (2*w - dx) * .4);
    const line = `translate(${x}px,${y}px) rotate(${angle}rad)`;
    const length = Math.hypot(w, h);
    shade.style.transform = line + ` translateY(-${length}px) scale(${radius*1.8/w},${2*length/h})`;
    gloss.style.transform = line + ` translateY(-${length}px) scale(${-radius/w},${2*length/h})`;
  }
  shade.style.background = 'linear-gradient(to right, #39271555, transparent)';
  gloss.style.background = 'linear-gradient(to right, #74593566, #fffefa 42%, transparent)';

  function clear() {
    cancelAnimationFrame(frame);
    overlay.remove();
    if (clearTurn === clear) clearTurn = undefined;
  }
  clearTurn = clear;

  const finish = (commit: boolean) => {
    // Preserve the revealed page while React restores a cancelled drag.
    if (!commit && forward) overlay.prepend(live.cloneNode(true));
    const start = progress;
    const end = commit ? 1 : 0;
    const duration = 180 + 280 * Math.abs(end - start);
    const time = performance.now();
    function tick(now: number) {
      const t = Math.max(0, Math.min(1, (now - time) / duration));
      draw(start + (end - start) * (1 - (1 - t) ** 3));
      if (t === 1) clear();
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  draw(0);
  if (!dragging) finish(true);
  return {
    move(distance: number, startY: number, currentY: number) {
      top = startY - rect.top < (visibleTop + visibleBottom) / 2;
      lift = w * .22 + (currentY - startY) * (top ? 1 : -1);
      draw(Math.min(.999, Math.max(0, distance * .825 / w)));
    },
    finish,
  };
}
