import { blade } from './ribbon.ts';
import { drawStonebloom } from './stonebloom.ts';
import { drawDragonfly, drawClawhorn } from './lineageSprites.ts';
import { msg } from '../locales/index.ts';
import type { Appearance } from './appearance';
import type { Specialization } from '../morphology';
import { pixelBrush } from './specimen';

export function drawSpecialist(
  c: CanvasRenderingContext2D,
  t: number,
  form: Specialization,
  look: Appearance,
  grip?: number,
  growth = 1,
  age = 1,
  walking = false,
) {
  const { sin, PI } = Math;
  const { box, oval, dot } = pixelBrush(c);
  if (form === msg.forms.armoured) return drawClawhorn(c, t, grip, age, walking);
  if (form === msg.forms.glider) return drawDragonfly(c, t, age);
  const dragon = form === msg.forms.fourWinged;
  if (form === msg.forms.sixLegged) return drawStonebloom(c, look, t, .36 + .64 * age, grip);
  const swimmer = form === msg.forms.flipper;
  const { colors: [shade, , base, light, tip], pigment: accent } = look;
  const ink = '#060f24';
  function line(x: number, y: number, u: number, v: number, r: number, color: string) {
    const n = Math.ceil(Math.hypot(u - x, v - y));
    for (let i = 0; i <= n; i++) {
      const f = i / (n || 1);
      dot(x + (u - x) * f, y + (v - y) * f, r, color);
    }
  }
  c.translate(0, Math.round(sin(t * (dragon ? 3 : 2)) * (dragon ? 5 : dragon ? 1 : 4)));
  if (form === msg.forms.balloon) {
    for (let j = -4; j <= 4; j++) {
      const length = Math.round(44 + 18 * age - Math.abs(j) * (3 + 2 * age));
      for (let i = 0; i < length; i++) {
        const x = j * 7 + sin(t * 2 + i * 0.13 + j) * i * 0.17;
        const curl = (grip ?? 0) * (i / length) ** 2;
        const u = x * (1 - .86 * curl), v = i - 16 * curl;
        dot(u, v, 1, i % 9 ? base : light);
        if (i === length - 1) dot(u, v, 2, accent);
      }
    }
    for (const side of [-1, 1]) {
      if (age) blade(c, look, 27 * side, 0, 39 * age * side, age * (8 + 9 * sin(t * 2)), 9 * age, -8 * age);
    }
    for (const side of [-1, 1, 0]) {
      const x = side * 29, y = side ? -12 : -23;
      const r = (side ? 11 + 11 * age : 27) + sin(t * 2 + side);
      oval(x, y, r, 35, shade);
      oval(x, y - 2, r - 2, 31, base);
      oval(x - 4, y - 8, r - 8, 24, light);
      oval(x - 8, y - 21, 5, 8, tip);
      for (const sign of [-1, 1]) {
        for (let j = 0; j < 49 * age; j++) {
          const u = j / 48;
          dot(x + sign * (r - 5) * sin(PI * u) * .68, y + 19 - j, 1, base);
        }
      }
      for (let j = -2; j <= 2; j++) dot(x + 6 * j, y + 19 - j * j, 2, accent);
    }
    if (!age) return;
    oval(0, 13, 20 * age, 11 * age, shade);
    oval(0, 12, 16 * age, 8 * age, base);
    oval(0, 13, 11 * age, 4 * age, ink);
    for (let i = -2; i <= 2; i++) dot(i * 4 * age, 13, 1, sin(t * 4 + i) > 0 ? tip : accent);
    return;
  }
  if (form === msg.forms.lightTrap) {
    // Each comb closes towards the mouth as plankton enters the filter.
    const close = Math.max(grip ?? 0, .35 + .35 * sin(t * 2.4));
    for (const s of [-1, 1]) {
      const span = 38 + 25 * age;
      for (let i = 0; i <= 12; i++) {
        const a = -.2 - i * (.13 - close * .06) - close * .5;
        const x = s * (10 + (span - .46 * (i - 6) ** 2) * Math.cos(a));
        const y = (span - .46 * (i - 6) ** 2) * sin(a);
        line(s * 7, 1, x, y, 2, ink);
        line(s * 7, 1, x, y, 1, i % 3 ? '#4acdc5' : '#97f7cf');
        dot(x,y,2,i%3 ? '#96eeea' : '#ffe392');
      }
      for (let j=0;j<3;j++){
        for (let i=0;i<42;i++){
          const x=s*(4+j*4+i*.29)+sin(t*3+i*.16+j)*4;
          dot(x,9+i-j*5,i<24?2:1, j===1 ? '#77fad4' : '#387496');
        }
      }
    }
    oval(0,6,18,24,ink); oval(0,5,16,22,'#1e6381');
    oval(-2,1,12,16,'#36c1b2'); oval(-5,-4,6,9,'#a5fff0');
    oval(0,-7,11,7,ink);
    for(let i=-2;i<=2;i++)box(i*4-1,-10,2,7,'#ffdb85');
    return;
  }
  if (form === msg.forms.sail) {
    // Three hollow lobes unfurl from a suspended keel at different angles.
    for (let j = 0; j < 3; j++) {
      const angle = -2.57 + j * .97 + .18 * sin(t * 1.8 + j);
      const length = (j===1?79:72) * (.52 + .48 * growth);
      const dx = Math.cos(angle), dy = sin(angle);
      for(let pass=0;pass<3;pass++) for (let i = 0; i <= length; i++) {
        const u = i/length;
        const arch = 12 * sin(u*PI) + 5*u*sin(t+j);
        const x = dx*i - dy*arch, y = 9+dy*i+dx*arch;
        const r = 1 + 8 * sin(PI*u)**.7;
        if(pass===0)dot(x,y,r+2,shade);
        else if(pass===1)dot(x,y,r,base);
        else dot(x-dy*r*.5,y+dx*r*.5,r*.45,light);
      }
      for (let k = 1; k < 6 && age > 0; k++) {
        const u = k / 7, v = 12 * sin(u * PI) + 5 * u * sin(t + j);
        const x = dx * length * u - dy * v, y = 9 + dy * length * u + dx * v;
        const h = 8 * age * sin(PI * u);
        line(x + dy * h, y - dx * h, x - dy * h, y + dx * h - 4, 0, tip);
      }
      for(let i=8;i<length-3;i++){
        const u=i/length, v=12*sin(u*PI)+5*u*sin(t+j);
        dot(dx*i-dy*v,9+dy*i+dx*v,1,i%10<3?tip:shade);
      }
    }
    for(const s of [-1,0,1]){
      const len=(s?47:66)*(.5+.5*growth);
      for(let i=0;i<len;i++){
        const x=s*(10+i*.6)+sin(i*.1-t*3+s)*i*.16;
        dot(x,11+i,2-i/len,s?light:tip);
        if(i+1>=len)dot(x,11+i,3,accent);
      }
    }
    for (const side of [-1, 1]) {
      if (age) blade(c, look, side * 16, 9, side * 29 * age, (14 + 5 * sin(t * 2)) * age, 7 * age, 4 * age);
    }
    oval(0, 10, 23, 13, ink);
    oval(0, 8, 21, 11, base);
    oval(0, 6, 18, 8, light);
    for (const side of [-1, 0, 1]) {
      const x = side * 13, y = side ? 10 : 6, r = side ? 4 : 7;
      dot(x, y, r + 1, ink);
      dot(x, y, r, '#74f6d2');
      oval(x, y, side ? 2 : 4, r - 1, ink);
      dot(x - 1, y - 2, 1, '#ffffff');
    }
    return;
  }
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    if (dragon) {
      for (let j = 0; j < 3; j++) {
        const stride = sin(t * 5 + PI * j + (side * PI) / 2) * 2;
        const knee = 15 + 9 * age + (j === 1 ? 10 : 0),
          y = -9 + j * 10,
          dy = (j - 1) * 17;
        line(6, y, knee, y + dy, 2, shade);
        line(6, y - 1, knee, y + dy - 1, 1, base);
        line(knee, y + dy, knee + 10, y + dy + stride + (j === 0 ? -14 : 15), 1, light);
        dot(knee, y + dy, 3, accent);
        dot(knee + 10, y + dy + stride + (j === 0 ? -14 : 15), 2, tip);
      }
      const end = 14 + 10 * age + sin(t * 3) * 4;
      line(5, -23, 14, -39, 1, base);
      line(14, -39, end, -46, 1, light);
      dot(end, -46, 2, accent);
    }
    // Each cross section follows the sweep, camber and taper of one wing.
    for (let pair = dragon ? 1 : 0; pair >= 0; pair--) {
      const beat = sin(t * (swimmer ? 3 : dragon ? 10 : 7) + pair * 1.6);
      // Short roots still carry broad juvenile membranes before the tips lengthen.
      const juvenile = 1 - age;
      const span = (swimmer ? 61 + 3 * juvenile : 64) * (.36 + .64 * growth + .39 * juvenile * (1 - growth)) *
        (.85 + .15 * beat + .055 * juvenile * (1 - beat));
      for (let x = 6; x <= span; x++) {
        const f = x / span;
        const lead = dragon
          ? (pair ? 0 : -14) + f * (pair ? 18 : -22)
          : swimmer
            ? -8 + f * 28
            : -16 - f * 26;
        const top = lead + beat * f * f * 14;
        const width =
          1 + (.42 + .58 * growth + .43 * juvenile * (1 - growth)) *
          Math.pow(sin(PI * f), 0.62) * (dragon ? 14 + 5 * juvenile : swimmer ? 24 + 14 * juvenile : 42) * (1.2 - 0.5 * f);
        box(x, top, 1, width, shade);
        box(x, top + 1, 1, width * 0.83, base);
        box(x, top + 2, 1, width * 0.47, light);
        box(x, top, 1, 1, tip);
        box(x, top + width * 0.68, 1, 1, light);
        if (f > 0.79 && f < 0.91) box(x, top + 1, 1, width * 0.32, accent);
        if (x % 9 === 0) line(x, top + 2, x - 4, top + width * 0.85, 0, shade);
      }
    }
    if (swimmer && age > 0) {
      blade(c, look, 0, 24, 17 + 5 * age, 24 + 9 * age, 3 + 5 * age, -4 * age);
    } else if (!dragon) {
      line(0, 24, 17, 48, 3, base);
      line(0, 24, 18, 48, 1, light);
    }
    c.restore();
  }
  const segments = dragon ? 10 : 4 + Math.round(2 * age);
  for (let j = segments; j > 0; j--) {
    const y = 5 + j * (.5 + .5 * growth) * (dragon ? 5 : 6),
      r = dragon ? 5 - j * 0.2 : 13 - j;
    oval(0, y, r + 1, 6, ink);
    oval(0, y, r, 5, base);
    oval(-1, y - 2, r * 0.76, 2, j % 3 ? light : accent);
  }
  oval(0, -5, 15, 18, ink);
  oval(0, -5, 13, 16, base);
  oval(-3, -8, 8, 12, light);
  for (const side of [-1, 1]) {
    if (!dragon) line(0, -22, side * 6, -39, 2, accent);
  }
  oval(0, -23, 13, 11, shade);
  oval(0, -25, 11, 8, base);
  for (const s of [-1, 1]) {
    dot(s * 9, -26, dragon ? 7 : 5, light);
    dot(s * 9, -26, dragon ? 5 : 4, ink);
    dot(s * 9 - 1, -28, 2, tip);
  }
  dot(0, -10, 4, shade);
  dot(0, -10, 2, accent);
}
