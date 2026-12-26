import type { Gait } from '../game/locomotion';
import type { Appearance } from './appearance';
import { pixelBrush, tau } from './specimen.ts';

// Draw behind the inherited body, then leave its pose in the local coordinate system.
export function drawLocomotion(c: CanvasRenderingContext2D, mode: Exclude<Gait, 'bird' | 'paws' | 'climber'>, t: number, look: Appearance, heavy: boolean, rays: number, growth = 1, walking = false, braided = false) {
  const { sin, cos, PI, max } = Math;
  const { dot, oval, box } = pixelBrush(c);
  const { colors: [ink, shade, skin, light, tip], pigment } = look;
  const beat = (walking || look.env !== 'land' ? t : 0) * (heavy ? 3.6 : 5);
  const floor = heavy ? 39 : 51;
  function bone(x: number, y: number, u: number, v: number, r: number, end: number) {
    // Finish each layer along the entire limb before painting the next.
    // Interleaving outlines and fills leaves dark rings inside the segment.
    const n = Math.max(1, Math.ceil(Math.hypot(u - x, v - y)));
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i <= n; i++) {
        const f = i / n;
        const px = x + (u - x) * f, py = y + (v - y) * f;
        const width = Math.round(r + (end - r) * f);
        if (pass === 0) dot(px, py, width + 1, ink);
        else if (pass === 1) dot(px, py, width, skin);
        else if (width >= 3) dot(px - 1, py - 1, Math.floor(width / 3), light);
      }
    }
  }
  if (mode === 'spider') {
    // Keep all eight feet planted while the abdomen breathes.
    const bob = sin(t * 1.6);
    const belly = -6 - 13 * growth + 2 * bob;
    oval(0, belly, 29, 32, ink);
    oval(0, belly - 1, 26, 29, shade);
    oval(-2, belly - 5, 23, 24, skin);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const y = belly - 19 + i * 8;
        bone(side * (12 + i * 2), y, side * 3, y + 6, 2, 1);
        dot(side * (12 + i * 2), y, 2, pigment);
      }
      for (let i = 0; i < 4; i++) {
        const knee = side * (21 + ([39, 57, 55, 37][i] - 21) * growth);
        const y = [-40, -25, -5, 9][i] * (.45 + .55 * growth) + (heavy ? 8 : 0);
        const foot = side * (29 + ([64, 77, 61, 32][i] - 29) * growth);
        const ground = 12 + (floor - 12) * growth - (3 - i) * 9;
        const ankle = foot - side * 6;
        bone(side * 13, bob - 8 + i * 7, knee, y, 5, 3);
        bone(knee, y, ankle, ground - 8, 3, 1);
        bone(ankle, ground - 8, foot, ground, 2, 1);
        dot(knee, y, 5, ink);
        dot(knee, y, 4, shade);
        dot(knee - 1, y - 1, 2, pigment);
      }
    }
    oval(0, bob + 8, 25, 21, ink);
    oval(0, bob + 6, 22, 18, skin);
    oval(0, bob + 9, 21, 14, shade);
    for (const side of [-1, 1]) {
      const curl = sin(t * 1.6 + side);
      bone(side * 15, bob + 19, side * (19 + curl), bob + 31, 4, 2);
      bone(side * 7, bob + 21, side * 4, bob + 30, 3, 1);
      for (const [x, y, r] of [[8, 10, 7], [17, 5, 3], [12, -2, 2], [5, -4, 2]]) {
        dot(side * x, y + bob, r + 1, light);
        dot(side * x, y + bob, r, ink);
        dot(side * x - 1, y + bob - 1, r > 3 ? 3 : 1, tip);
        if (r > 3) dot(side * x - 2, y + bob - 2, 1, '#fff');
      }
    }
    return;
  }
  if (mode === 'roll') {
    if (!walking) t = 0;
    const curl = (1 - cos(t * 2)) / 2;
    c.translate(13 * sin(t*2), 5 - 8 * curl);
    c.rotate(t - sin(t*2)/2);
    dot(0,0,43,ink);
    dot(0,0,41,shade);
    for (let i=0; i<16; i++) {
      const a = i*tau/16, r = 41 + 4*curl;
      dot(cos(a)*r, sin(a)*r, 9, ink);
      dot(cos(a)*r, sin(a)*r, 7, skin);
      dot(cos(a)*r-2, sin(a)*r-3, 3, pigment);
    }
    c.scale(1-.27*curl,.7+.13*curl);
    return;
  }
  if (mode === 'snake') {
    // The undulating trunk is the animal itself. Give it one head and a tapering tail.
    const length = Math.round(44 + 23 * growth);
    const wave = (x: number) => 8 * sin(x * .085 - beat) + 1.5 * sin(t * 2) * max(0, x / length);
    for (let x = -length; x <= length; x++) {
      const u = (x + length) / (2 * length), y = wave(x);
      const h = Math.round(1 + Math.min(1, u * 3) * (6 + 5 * growth * sin(PI*u)));
      box(x,y-h-1,1,2*h+3,ink);
      box(x,y-h,1,2*h+1,shade);
      box(x,y-h,1,Math.round(h*1.35),skin);
      box(x,y-h+1,1,2,light);
      box(x,y+h-2,1,2,light);
      if (braided) {
        const offset = (h-3)*sin(x*.19);
        box(x,y+offset-1,1,3,pigment);
        box(x,y-offset-1,1,3,cos(x*.19)>0 ? light : shade);
      } else if (x%9===0) dot(x,y-h*.45,1,pigment);
    }
    const y = wave(length);
    oval(length,y,13,10,ink);
    oval(length,y-1,12,8,skin);
    oval(length-2,y-6,7,2,light);
    dot(length+3,y-2,4,ink);
    dot(length+4,y-3,1,tip);
    box(length+4,y+4,8,1,ink);
    return;
  }
  if (mode === 'sole') {
    for (let i=-66; i<=66; i++) {
      const y = 22+2*sin(i*.22-beat);
      const h = Math.sqrt(1-(i/66)**2)*9;
      box(i,y-h,1,2*h+2,ink);
      box(i,y-h+1,1,2*h,skin);
      box(i,y+h-2,1,2,light);
      if (i%6===0) box(i,y-h,1,h,pigment);
    }
    c.scale(1,.58);
    return;
  }
  if (mode === 'jet') {
    const pulse = (t*1.35)%1;
    const thrust = Math.exp(-5*pulse)*pulse*(1-pulse)*17;
    c.translate(0, Math.round(-12 * thrust));
    for (let i=0;i<32;i++) {
      const f = (pulse+i/32)%1;
      const x = sin(i*32)*(3+17*f);
      dot(x,26+55*f,Math.round((1-f)*2),f<.45 ? tip : light);
    }
    oval(0,25,11,8,shade);
    oval(0,29,6,3,light);
    c.scale(1-.18*thrust,.87+.1*thrust);
    return;
  }
  if (mode === 'sail' || mode === 'winged') {
    for (const side of [-1,1]) {
      const flap = sin(t*(mode==='winged'?7:2)+side*.4);
      for (let i=0;i<77;i++) {
        const f=i/77, y=-f*(28+24*flap), h=30*Math.sqrt(f*(1-f))*2;
        box(i*side,y-h,1,h*1.5,ink);
        box(i*side,y-h+2,1,h*1.46, i%9===0 ? light : shade);
        box(i*side,y-h+1,1,3,pigment);
        box(i*side,y-h+1,1,1,tip);
      }
    }
    if (mode==='sail') { c.scale(.7,.82); return; }
  }
  if (mode==='rays' || mode==='arms') {
    // Both sets of supports grow from the underside and meet the same ground plane.
    const count = mode==='arms' ? 8 : rays;
    for (let i=0;i<count;i++) {
      const side = i%2 ? 1 : -1;
      const lane = Math.floor(i/2);
      const phase = beat + i*2.4;
      const foot = side*(15+lane*15) + (walking ? 6*cos(phase) : 0);
      const end = floor - lane*3 - (walking ? 9*max(0,sin(phase)) : 0);
      for (let pass=0; pass<3; pass++) for(let j=0;j<=32;j++) {
        const f=j/32;
        const u=side*(4+lane*4)*(1-f)+foot*f+side*(mode==='arms'?6*sin(f*PI*2):10*sin(f*PI));
        const v=4+(end-4)*f-3*sin(f*PI);
        const r=Math.round(7-4*f);
        if (pass===0) dot(u,v,r+1,ink);
        else if (pass===1) dot(u,v,r,shade);
        else dot(u-1,v-1,r-1,skin);
      }
      oval(foot,end,5,3,pigment);
    }
    c.translate(0,-8);
    c.scale(.79,.74);
    return;
  }
  const many = mode==='many' || mode==='winged';
  const pairs = many ? (heavy ? 20 : mode === 'winged' ? 5 : 10) : mode==='crab' ? 4
    : mode==='piston' || mode==='upright' ? 3 : 2;
  const jump = mode==='jump' ? max(0,sin(beat*.68)) : 0;
  c.translate(0, Math.round(-23 * jump));
  for (const side of [-1,1]) {
    for (let i=0;i<pairs;i++) {
      const phase = beat + (many ? i*.65 : i*PI) + (side<0 ? PI : 0);
      const lift = walking ? max(0,sin(phase)) : 0;
      const x = many ? (i/(pairs-1)-.5)*88 : side*(6+i*5);
      const reach = many ? x+side*7 : side*(15+i*13);
      const foot = reach + (walking ? cos(phase)*(many?3:6) : 0);
      const y = (many ? 33 + side*5 : floor) - lift*(many?5:9) - jump*10;
      const knee = many ? x+side*4 : reach+side*(mode==='jump'?18:9);
      const ky = mode==='crab' ? 3+i*2
        : mode==='piston' ? 20-lift*12 : 18-lift*4-jump*12;
      const r = many ? (heavy ? 1 : 2) : heavy ? 6 : 5;
      bone(x,0,knee,ky,mode==='jump'?9:r+1,r);
      bone(knee,ky,foot,y,r,mode==='piston'?4:Math.max(1,r-2));
      dot(knee,ky,r+1,shade);
      dot(knee-1,ky-1,r-1,pigment);
      if (mode==='hoof') {
        box(foot-4,y-2,9,6,ink);
        box(foot-3,y-2,3,4,light);
      } else oval(foot,y,many?2:5,2,light);
    }
    if (mode==='crab') {
      bone(side*16,0,side*52,-17,5,4);
      oval(side*54,-18,11,10,skin);
      for (const k of [-1,1]) bone(side*55,-21,side*(55+k*(7+4*sin(beat))),-38,5,1);
    }
  }
  if (mode!=='upright') c.scale(many?1:.86,many ? .46 : .68);
}
