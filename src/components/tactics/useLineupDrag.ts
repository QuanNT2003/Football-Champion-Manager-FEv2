import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { locationKey, parseLocation, type LineupLocation } from '../../utils/lineupMove';

interface DragView { source: string; over: string | null; label: string; x: number; y: number }
interface Session { from: LineupLocation; label: string; x: number; y: number; pointerId: number; active: boolean; element: HTMLElement }

/** Pointer capture supports mouse, pen and touch without making the bench's scroll surface draggable. */
export function useLineupDrag({ enabled, resetKey, onDrop }: {
  enabled: boolean; resetKey: string; onDrop: (from: LineupLocation, to: LineupLocation) => void;
}) {
  const session = useRef<Session | null>(null);
  const ignoreUntil = useRef(0);
  const drop = useRef(onDrop);
  drop.current = onDrop;
  const [drag, setDrag] = useState<DragView | null>(null);
  const cancel = () => {
    const current = session.current;
    session.current = null;
    setDrag(null);
    if (current?.active) ignoreUntil.current = Date.now() + 350;
    if (current?.element.hasPointerCapture?.(current.pointerId)) current.element.releasePointerCapture(current.pointerId);
  };
  useEffect(() => { cancel(); }, [enabled, resetKey]);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') cancel(); };
    window.addEventListener('keydown', escape);
    window.addEventListener('blur', cancel);
    return () => { window.removeEventListener('keydown', escape); window.removeEventListener('blur', cancel); cancel(); };
  }, []);
  const targetAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest('[data-lineup-target]')?.getAttribute('data-lineup-target') || null;
  const dragEvents = (from: LineupLocation, label: string) => ({
    onDragStart: (event: { preventDefault: () => void }) => event.preventDefault(),
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      if (!enabled || event.button !== 0 || event.isPrimary === false) return;
      const target = event.target as HTMLElement;
      if (target.closest('button, a, input, select, textarea')) return;
      if (event.pointerType === 'touch' && !target.closest('[data-drag-handle]')) return;
      session.current = { from, label, x: event.clientX, y: event.clientY, pointerId: event.pointerId, active: false, element: event.currentTarget };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event: ReactPointerEvent<HTMLElement>) => {
      const current = session.current;
      if (!current || current.pointerId !== event.pointerId) return;
      if (!current.active && Math.hypot(event.clientX - current.x, event.clientY - current.y) < 7) return;
      current.active = true;
      event.preventDefault();
      const over = targetAt(event.clientX, event.clientY);
      setDrag({ source: locationKey(current.from), label: current.label, x: event.clientX, y: event.clientY, over });
      // Let a drag reach cards below the fold and the ends of a horizontally scrolling bench.
      if (typeof window !== 'undefined') {
        if (event.clientY < 55) window.scrollBy(0, -18);
        else if (event.clientY > window.innerHeight - 55) window.scrollBy(0, 18);
        const strip = document.elementFromPoint(event.clientX, event.clientY)?.closest('.bench-grid-list');
        if (strip) {
          const bounds = strip.getBoundingClientRect();
          if (event.clientX < bounds.left + 35) strip.scrollBy(-16, 0);
          else if (event.clientX > bounds.right - 35) strip.scrollBy(16, 0);
        }
        const column = document.elementFromPoint(event.clientX, event.clientY)?.closest('.tactics-reserve-rail .bench-player-list');
        if (column) {
          const bounds = column.getBoundingClientRect();
          if (event.clientY < bounds.top + 25) column.scrollBy(0, -16);
          else if (event.clientY > bounds.bottom - 25) column.scrollBy(0, 16);
        }
      }
    },
    onPointerUp: (event: ReactPointerEvent<HTMLElement>) => {
      const current = session.current;
      if (!current || current.pointerId !== event.pointerId) return;
      const target = current.active ? parseLocation(targetAt(event.clientX, event.clientY)) : null;
      cancel();
      if (target) { event.preventDefault(); drop.current(current.from, target); }
    },
    onPointerCancel: cancel,
    onLostPointerCapture: cancel,
  });
  return { drag, dragEvents, shouldIgnoreClick: () => Date.now() < ignoreUntil.current };
}
