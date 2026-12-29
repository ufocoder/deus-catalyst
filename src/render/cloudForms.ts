import { drawHalo } from './halo.ts';
import type { CloudForm } from '../morphology';
import type { Appearance } from './appearance';
import { light } from './hazardLight.ts';
import { pixelBrush, tau } from './specimen.ts';

const { sin, cos, PI, sqrt, abs, round } = Math;

export function drawCloudForm(c: CanvasRenderingContext2D, t: number, form: CloudForm, look: Appearance, grip = 0, age = 1, wind = 1) {
  if (form === 'halo') return drawHalo(c, t, age >= .8 ? 4 : 3, wind, age);
  const { box, dot, oval } = pixelBrush(c);
  const { colors: [ink, shade, skin, sun, pearl], pigment } = look;
  const glow = '#96fff4';

  if (form === 'cloudWhale') {
    // The streamer pair steers the animal. Each row is filled exactly once.
    const beat = t * 1.65;
    const juvenile = age < 0;
    const size = juvenile ? .65 + .13 * (1 + age) : .83 + .17 * age;
    const span = round(60 * size);
    for (const side of [-1, 1]) {
      const length = round((25 + 6 * sin(beat + side)) * size);
      for (let i = 0; i <= length; i++) {
        const f = i / length;
        const x = -span + 14 - 34 * size * f + 6 * sin(f * PI) * sin(beat - f * 3);
        const y = 6 + side * i;
        const r = 2 + 5 * sin(PI * f);
        box(x - r, y, 2*r+2, 1, shade);
        box(x - r + 1, y, r, 1, skin);
        box(x + r, y, 1, 1, glow);
      }
    }
    // A row of hanging filter combs streams aft in the wind.
    const count = juvenile ? 5 : 9;
    for (let j = 0; j < count; j++) {
      const x = span * (1.45 * j / (count-1) - .55);
      const length = round(size * (28 + 12 * cos(j * .85) + 4 * sin(beat + j)));
      for(let i=0;i<length;i++){
        const f=i/length, drift=f*(8*sin(beat-j*.5-f*3)-18+grip*10);
        box(x+drift,6+i,3,2,shade);
        box(x+drift+1,6+i,1,1,glow);
        if(i===length-1)dot(x+drift+1,6+i,2,pearl);
      }
    }
    // Ribbed gas chambers share a narrow luminous keel.
    const chambers = juvenile ? (age < -.5 ? 3 : 5) : 7;
    for(let x=-span;x<=span;x++){
      const u=x/span, arch=sqrt(1-u*u);
      const rib=(u+1)*chambers*.5;
      const h=arch*(34+5*sin(beat-u*2)+7*abs(sin(PI*rib)))*size;
      const y=round(6+3*sin(beat-u*3)-4*arch);
      const top=y-round(h);
      box(x,top,1,y-top+5,shade);
      box(x,top,1,round(h*.84)+1,'#995779');
      box(x,top,1,round(h*.55)+1,'#ed906f');
      box(x,top,1,round(h*.23)+1,'#ffd991');
      box(x,top,1,2,pearl);
      if(abs(rib-round(rib))<.035)box(x,top+1,1,h,sun);
      if(x%6===0)dot(x,y-h*.28,1,glow);
      box(x,y,1,4+arch*7,ink);
      box(x,y,1,2,skin);
      if(x>0 && x%4===0)box(x,y+3,1,arch*6,glow);
      box(x,y+4+arch*7,1,2,sun);
    }
    for(let j=0;j<3;j++){
      const x=span-10-j*9,y=1-j*2+3*sin(beat-2);
      dot(x,y,5-j,ink);
      dot(x,y,3-j,glow);
      dot(x+1,y-1,1,pearl);
    }
    return;
  }

  if (form === 'thunder') {
    // Pulses travel from the tips of the filaments to the central bell.
    for (let j = 0; j < 8; j++) {
      const offset = j - 3.5;
      const length = 45 + round(30 * age) - round(4 * abs(offset)) + round(5 * sin(j * 3));
      const pulse = (t * .32 + j * .37) % 1;
      for (let i = length; i >= 0; i--) {
        const f = i / length;
        const curl = grip * f * f;
        const x = (offset * (7 + f * 2) + (6 + f * 6) * sin(t * 1.6 + j * .6 - i * .11)) * (1 - .86 * curl);
        const y = i - 16 - 16 * curl;
        const lit = abs(1 - f - pulse) < .07;
        box(x - 1, y, 4, 1, '#201735');
        box(x, y, 2, 1, lit ? glow : '#8478ec');
        if (i % 13 === 4 || i === length) {
          dot(x, y, 2, lit ? glow : pigment);
          if (lit) light(c, x, y, 8, '#5edfff', .65);
        }
      }
    }
    for (let x = -51; x <= 51; x++) {
      const f = x / 51, dome = sqrt(1 - f * f);
      const top = -6 - (44 + 2 * cos(t * 2)) * dome;
      const r = dome * (31 + 2 * cos(f * 20));
      box(x, top - 1, 1, r + 4, ink);
      box(x, top, 1, r, '#483274');
      box(x, top, 1, r * (.58 + .14 * cos(f * 21)), '#7962be');
      box(x, top, 1, r * .24, skin);
      box(x, top, 1, 2, sun);
      box(x, top + r - 2, 1, 2, glow);
    }
    for (let j = -3; j <= 3; j++) {
      for (let i = 0; i < 23; i++) {
        const x = j * (6 + i * .31) + 1.3 * sin(i * .6 + j);
        const y = -44 + i + j * j * 1.6;
        box(x, y, 2, 1, '#95baff');
      }
    }
    oval(0, -23, 8, 11, ink);
    oval(0, -23, 4, 8, glow);
    light(c, 0, -23, 22, '#47dcff', .62 + .18 * sin(2 * t));
    return;
  }

  if (form === 'skyReef') {
    const coral = '#ff9272';
    for (let j = -4; j <= 4; j++) {
      const x = j * 10, y = 11 - j * j * .63;
      for (let i = 0; i < 42 + 7 * age - abs(j) * (3 + 2 * age); i++) {
        const dx = i * .21 * sin(i * .16 - t * 1.3 + j);
        box(x + dx, y + i, 2, 1, i % 9 === 0 ? pigment : '#6ec6bd');
      }
      const h = (47 - j * j * 1.65 + 6 * sin(j * 4)) * (.5 + .5 * age);
      for (let i = 0; i < h; i++) {
        const dx = x + j * i * .1 + sin(i * .18 + t * .9 + j) * i * .1;
        const r = 1 + 4 * (1 - i / h);
        box(dx - r - 1, y - i, 2 * r + 3, 2, ink);
        box(dx - r, y - i, 2 * r, 1, skin);
        if (i % 10 === 4 && i > 10) {
          const side = i % 20 < 10 ? -1 : 1;
          for (let k = 0; k < 8; k++) dot(dx + k * side, y - i - k, 1, coral);
          dot(dx + side * 8, y - i - 8, 2, pearl);
        }
        if (i + 1 >= h) {
          for (let k = -2; k <= 2; k++) {
            oval(dx + k * 3, y - i - 4 + k * k, 2, 4, coral);
            dot(dx + k * 3, y - i - 8 + k * k, 1, pearl);
          }
        }
      }
    }
    for (const j of [-3, 3, -2, 2, -1, 1, 0]) {
      const x = j * 16, y = 8 - j * j + 2 * sin(t * 1.4 + j);
      const r = 18 - 2 * abs(j);
      oval(x, y, r + 1, r, ink);
      oval(x, y - 1, r, r - 2, '#216375');
      oval(x, y - 4, r - 2, r - 5, '#34a59f');
      oval(x - 3, y - 7, r - 6, 4, '#73dfbb');
      oval(x - 4, y - 9, 3, 2, pearl);
      for (let i = -2; i < 3; i++) dot(x + i * 4, y + r * .5 - i * i, 1, pigment);
    }
    return;
  }

  if (form === 'vortex') {
    // Paint each curved vane from its dark outline inwards, then draw the collecting groove.
    const layers = [[1.12, 0, ink], [.95, 0, shade], [.65, .24, skin], [.19, .65, sun]] as const;
    for (let arm = 0; arm < 6; arm++) {
      const curve = Array.from({ length: 49 }, (_, i) => {
        const f = i / 48, r = 10 + (34 + 20 * age) * f;
        const a = arm * tau / 6 + t * .48 - (.74 + .91 * age) * f + .1 * sin(3 * f + t);
        const width = 1 + 10 * sin(PI * f ** .79);
        return { x: r * cos(a), y: r * sin(a) * .89, width, dx: width * cos(a + .7), dy: width * sin(a + .7) };
      });
      for (const [radius, offset, color] of layers) {
        for (const { x, y, width, dx, dy } of curve)
          dot(x + offset * dx, y + offset * dy, round(width * radius), color);
      }
      // A branching vein follows each vane all the way to its collecting tip.
      for (let j = 5; j < 46; j++) {
        const { x, y, dx, dy } = curve[j];
        dot(x - dx * .09, y - dy * .09, 1, '#972c44');
        dot(x + dx * .05, y + dy * .05, 0, pearl);
        if (j % 7 === 0) {
          const next = curve[j + 3];
          for (let k = 0; k < 8; k++) {
            const f = k / 8;
            dot(x + (next.x - x - next.dx * .7) * f, y + (next.y - y - next.dy * .7) * f, 0, '#ff9b59');
          }
        }
      }
      const end = curve[45]; dot(end.x, end.y, 3, ink); dot(end.x, end.y, 2, glow);
      for (let i = 9; i < curve.length; i += 5) {
        const { x, y, dx, dy } = curve[i];
        dot(x - dx * .46, y - dy * .46, 1, pigment);
      }
      const drop = curve[round(48 * (1 - (t * .42 + arm * .36) % 1))];
      dot(drop.x, drop.y, 2, glow);
      dot(drop.x, drop.y - 1, 1, pearl);
    }
    oval(0, 0, 17, 15, ink);
    oval(0, 0, 15, 13, '#893153');
    for (let j = 0; j < 6; j++) {
      const angle = t * .48 + j * tau / 6;
      dot(14 * cos(angle), 12 * sin(angle), 2, pearl);
    }
    for (let i = 0; i < 100; i++) {
      const a = t * .48 - i * .106;
      dot(i * .14 * cos(a), i * .12 * sin(a), 1, i < 45 ? pearl : pigment);
    }
    light(c, 0, 0, 20, sun, .12);
    return;
  }

  // Each sail folds about the body. The ribs stay attached as its span changes.
  for (const side of [-1, 1]) {
    for (const lobe of [1, -1]) {
      const span = round((lobe > 0 ? 19 + 30 * age : 49 + 19 * age) * (.93 + .07 * sin(t * 1.25 + .2 * side)));
      for (let i = 0; i <= span; i++) {
        const f = i / span;
        const x = i * side;
        const y = lobe * ((lobe > 0 ? 14 + 30 * age : 29 + 23 * age) * f ** 1.4 + 6 * f * sin(1.25 * t - f));
        const r = (lobe > 0 ? 14 : 22) * sin(PI * f) ** .77;
        box(x, y - r - 2, 1, r * 2 + 5, ink);
        box(x, y - r, 1, r * 2 + 1, '#166660');
        box(x, y - r, 1, r * 1.6, '#27ad79');
        box(x, y - r, 1, r * .38, '#8cdb77');
        box(x, y - r - 1, 1, 2, pearl);
        box(x, y + r, 1, 1, sun);
        for (const sign of [-1, 1]) {
          const u = (f * 6) % 1;
          box(x, y + sign * r * u, 1, 2, '#b8ee88');
        }
        box(x, y, 1, 2, sun);
        if (i % 9 === 0) dot(x, y, 1, pearl);
      }
    }
    for (let i = 0; i < 25; i++) box(side * (4 + .7 * i), -13 - i + i * i * .02, 2, 1, pigment);
  }
  for (let j = 4; j >= -2; j--) {
    const r = 8 - abs(j);
    oval(0, j * 7, r + 2, 7, ink);
    oval(0, j * 7 - 1, r, 5, skin);
    oval(-1, j * 7 - 2, r - 2, 2, sun);
  }
  dot(0, -15, 3, pearl);
}

// Three buoyancy chambers meet along a violet skirt before the bell closes.
export function drawThunderBuds(c: CanvasRenderingContext2D, t: number, progress: number) {
  const { dot, oval, box } = pixelBrush(c);
  const ink = '#291538', coral = '#ea6549', gold = '#ffbf67', light = '#a4ffef';
  for (let j = 0; j < 8; j++) {
    const k = j - 3.5;
    const length = round(24 + 14 * progress - abs(k) * 3);
    for (let i = 0; i <= length; i++) {
      const u = i / length;
      const x = k * (6 + u * (10 - 8 * progress)) + (3 + 6 * u) * sin(t * 1.6 + j * .6 - i * .11);
      const y = i - 6 + k * k * .5;
      dot(x, y, 2, ink);
      dot(x, y, 1, i < length * .35 ? coral : '#9588f2');
      if (i === length) dot(x, y, 2, light);
    }
  }
  for (let x = -49; x <= 49; x++) {
    const u = x / 49, dome = sqrt(1 - u * u);
    const y = 6 - (23 + 6 * progress) * dome;
    const h = dome * (18 + 3 * cos(13 * u + t * 2));
    box(x, y - 2, 1, h + 4, ink);
    box(x, y, 1, h, '#503679');
    box(x, y, 1, h * .65, '#9672ca');
    box(x, y + h, 1, 1, light);
  }
  for (const j of [-1, 1, 0]) {
    const x = j * (25 - progress * 3), y = -24 + j * j * 7 + sin(t * 2 + j);
    oval(x, y, 16, 16, ink);
    oval(x, y, 15, 15, coral);
    oval(x, y - 4, 14, 11, gold);
    oval(x - 4, y - 9, 6, 3, '#fff3b0');
    oval(x, y + 9, 10, 5, '#a8689f');
  }
  oval(0, -7, 10, 9, ink);
  oval(0, -8, 8, 7, '#9069c6');
  dot(0, -9, 5, light);
  dot(-1, -10, 2, '#ffffff');
}
