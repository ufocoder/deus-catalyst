import type { Appearance } from './appearance';
import { pixelBrush } from './specimen.ts';

export function drawShoreForm(c: CanvasRenderingContext2D, mode: 'paws' | 'bird', t: number, look: Appearance, peck = 0, growth = 1, age = 1, walking = false, portrait = false) {
  const { oval, dot, box } = pixelBrush(c);
  const { colors: [ink, shade, skin, light, tip], pigment } = look;
  const { sin, cos, round } = Math;
  const bird = mode === 'bird';
  const beat = t * (bird ? 4 : 5);
  const bob = walking ? round(2 * cos(beat * 2)) : round(1.25 * sin(t * 1.8));
  const progress = Math.min(1, Math.max(0, (age - .5) * 2));
  const rise = bird ? 0 : progress * progress * (3 - 2 * progress);
  const hipX = -30 + 22 * rise;
  const angle = rise * 1.26;
  const dx = cos(angle), dy = -sin(angle);
  const hipY = 3 * rise;
  const shoulderX = hipX + 46 * dx, shoulderY = hipY + 46 * dy;

  function stroke(x: number, y: number, u: number, v: number, a: number, b: number, color = skin) {
    const n = Math.ceil(Math.hypot(u-x, v-y)) || 1;
    for (let i = 0; i <= n; i++) {
      const f = i/n;
      dot(x+(u-x)*f, y+(v-y)*f, round(a+(b-a)*f), color);
    }
  }
  function shell(x: number, y: number, w: number, h: number) {
    oval(x, y, w, h, ink);
    oval(x, y-1, w-2, h-2, shade);
    oval(x, y-3, w-3, h-5, skin);
    oval(x-2, y-h+5, round(w*.55), 2, light);
  }
  function eye(x: number, y: number) {
    dot(x, y, 6, ink);
    dot(x, y, 4, pigment);
    oval(x+1, y, 1, 4, ink);
    dot(x-1, y-2, 1, tip);
    dot(x-8, y+1, 2, tip);
  }
  function feet(near: boolean) {
    for (const sign of bird ? [near ? 1 : -1] : [-1, 1]) {
      const phase = beat + (sign < 0 ? Math.PI : 0) + (!bird && !near ? Math.PI : 0);
      const fore = !bird && sign > 0;
      const hip = bird ? 0 : (fore ? shoulderX : hipX) + (near ? -4 : 4) * rise;
      const top = bob + 4 + (bird ? 0 : fore ? shoulderY : hipY);
      if (fore && rise > 0) {
        const elbow = hip - 8 + 14 * rise;
        const wrist = hip + (near ? 18 : 28) * rise + (near ? -3 : 3);
        const y = 32 - 51 * rise + (near ? 2 : -3) * rise + bob * rise;
        const color = near ? skin : shade;
        stroke(hip, top, elbow, top + 16, 7, 5, color);
        stroke(elbow, top + 16, wrist, y, 5, 3, color);
        for (const toe of [-1,1]) stroke(wrist,y,wrist + 5 + toe * 3,y + 2 + rise * 3,2,1,near ? light : skin);
        continue;
      }
      // In the tracking view a planted foot travels left, then swings forward in the air.
      const lift = walking ? Math.max(0, sin(phase)) : 0;
      const x = hip + (near ? -3 : 3) + (near ? -7 : 7) * rise - (walking ? (bird ? 6 + 9 * growth : 11)*cos(phase) : near ? 4 : -4);
      const y = (bird ? 24 + 33 * growth : 32) - (bird ? 10 : 7)*lift;
      const knee = hip + (x-hip)*.55 - (bird ? 11 : 9) - 3*lift + 23 * rise;
      const mid = bird ? 15 + 17 * growth : 20;
      const r = bird ? 3 : 5;
      const color = near ? skin : shade;
      stroke(hip, top, knee, mid, r+2+4*rise, r+2*rise, color);
      stroke(knee, mid, x, y, r, 2, color);
      oval(x+2, y, r+2, 3, ink);
      for (const toe of [-1, 1]) stroke(x, y-2, x+toe*9+3, y+1, 2, 1, near ? light : skin);
    }
  }
  feet(false);
  c.translate(0, bob);
  if (bird) {
    const neck = round(26 * (1 - growth));
    const tail = round(28 * (1 - growth));
    for (let i = 0; i < 3; i++) {
      const y = -24 + i*14 + 4*sin(t+i);
      stroke(-13, 1, -69+tail+i*6, y, 9, 1, i === 1 ? pigment : shade);
      dot(-65+tail+i*6, y, 3, tip);
    }
    stroke(11, -6, 27 + 8 * peck, -39 + neck + 20 * peck, 15, 9);
    shell(0, -3, 32 + 8 * (1-growth), 23);
    for (let i = 0; i < 5; i++) {
      const y = -10+i*6+2*sin(t*2);
      stroke(7, -9, -42+tail*.6+i*5, y, 10-i, 2, i%2 ? skin : shade);
      dot(-36+tail*.6+i*5, y, 2, pigment);
    }
    c.save();
    c.translate(28 + peck * 8, -41 + neck + peck * 20);
    c.rotate(peck * .62);
    c.translate(-28, 41);
    for (let i = 0; i < 3; i++) stroke(27, -48, -4+i*8+tail*.7, -56-i*6*growth, 5, 1, i===1 ? pigment : light);
    stroke(36, -39, 66-tail*.7, -33, 9, 1, light);
    stroke(39, -37, 61-tail*.7, -33, 2, 0, shade);
    shell(28, -41, 18, 15);
    eye(32, -43);
    c.restore();
  } else {
    const length = 29 + round(26 * age);
    // At rest the tail is the third support. Portraits show the free tail stroke.
    const plantedTail = !walking && !portrait;
    const flick = plantedTail ? 0 : (1 + sin(2 * t)) ** 3 * 1.9 * rise;
    function tailY(u: number) {
      const free = 4 + 10 * sin(length * u * .08) + length * u * .16 * sin(t * 3 + length * u * .06);
      const planted = Math.min(35 - round(13 - 12 * u), 6 + 30 * (1 - (1 - u) ** 2)) - bob;
      return free + (planted - free) * rise - flick * u * u;
    }
    for (let i = 0; i < 8; i++) {
      const u = .24 + .093 * i;
      const x = hipX + 4 - length * u * (1 + rise * .21), y = tailY(u);
      const h = (8 + 11 * sin(Math.PI * (i + 1) / 10)) * growth;
      stroke(x, y - 3, x - 6, y - h, 5, 1, ink);
      stroke(x, y - 3, x - 6, y - h + 1, 4, 1, light);
      stroke(x - 2, y - 3, x - 6, y - h + 1, 2, 0, pigment);
      dot(x - 6, y - h, 1, tip);
    }
    for (let i = 0; i <= length; i++) {
      const u = i / length;
      const y = tailY(u);
      const x = hipX + 4 - i - rise * i * .21;
      dot(x, y, round(13-12*u), shade);
      if (plantedTail && rise === 1 && u > .5) box(x, 35 - bob, 2, 1, shade);
      dot(x, y-2, round(11-11*u), i%10<3 ? light : skin);
    }
    const cx = hipX + dx*27, cy = hipY + dy*27;
    for (let i = -4; i <= 4; i++) {
      const h = 20 + 13*age - Math.abs(i)*3;
      const x = cx + i*8*dx, y = cy + i*8*dy;
      const endX = x-7*dx+h*dy, endY = y-7*dy-h*dx;
      stroke(x+8*dy, y-8*dx, endX, endY, 6, 1, shade);
      stroke(x + 9 * dy, y - 9 * dx, endX, endY, 3, 1, skin);
      stroke(x + 13 * dy, y - 13 * dx, endX, endY, 1, 0, light);
      dot(endX, endY, 2, pigment);
    }
    // Rasterize the tilted torso along its spine to keep the pixel grid intact.
    for(let pass=0;pass<3;pass++) {
      for(let i=-26;i<=26;i++) {
        const r = round(17 - 4*(i/26)**2) - pass*2;
        dot(cx+i*dx, cy+i*dy-pass*2, r, [ink,shade,skin][pass]);
      }
    }
    for (let i = -3; i <= 3; i++) dot(cx+i*8*dx, cy+i*8*dy-4+3*sin(i), 3, pigment);
    const hx = hipX + 72*dx + 7*rise, hy = hipY + 55*dy - 7;
    stroke(shoulderX, shoulderY, hx, hy, 13, 10);
    shell(hx, hy, 23, 15);
    stroke(hx+11, hy+1, hx+30, hy+4, 10, 4);
    box(hx+7, hy+7, 23, 2, ink);
    stroke(hx + 12, hy - 5, hx + 26, hy + 1, 3, 1, light);
    dot(hx + 25, hy + 1, 1, ink);
    for (let j = 0; j < 4; j++)stroke(hx - 10 - j * 2, hy + 5 + j * 5, hx - 2 - j * 2, hy + 7 + j * 5, 1, 1, light);
    eye(hx+4, hy-4);
  }
  c.translate(0, -bob);
  feet(true);
}
