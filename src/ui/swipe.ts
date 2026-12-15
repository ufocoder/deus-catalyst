export function swipe(move: (direction: number) => void) {
  let start: Touch | undefined;
  return {
    onTouchStart(e: TouchEvent) {
      start = e.touches.length === 1 && !(e.target as Element).closest('button') ? e.touches[0] : undefined;
    },
    onTouchCancel() { start = undefined; },
    onTouchEnd(e: TouchEvent) {
      const first = start;
      start = undefined;
      if (!first || e.touches.length) return;
      const end = e.changedTouches[0];
      const dx = end.clientX - first.clientX;
      if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(end.clientY - first.clientY) * 1.6)
        move(dx < 0 ? 1 : -1);
    }
  };
}
