export function ease(value: number) {
  const x = Math.min(1, Math.max(0, value));
  return x * x * (3 - 2 * x);
}

export function light(c: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, power = 1) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(0.4, col + '66');
  g.addColorStop(1, col + '00');
  c.save();
  c.globalAlpha *= power;
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.restore();
}
