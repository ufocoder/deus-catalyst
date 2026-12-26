import type { Medium } from '../game/settlements';
import type { Mind } from '../game/mind';
import { pixelBrush } from './specimen';

// One persistent landmark, anchored to the ground in the existing scene.
export function workshop(c: CanvasRenderingContext2D, x: number, y: number, t: number,
  decision: number | undefined, sense: Mind['sense'], medium: Medium) {
  if (decision == null || decision >= 3) return;
  const { box, oval } = pixelBrush(c);
  const dark = '#111631', gold = '#ffc669', sky = medium === 'air';
  const swim = medium === 'water' || medium === 'ice';
  oval(x,y,16,2,dark);
  box(x-13,y-2,27,1,'#886467');
  if (decision === 0) {
    // The domesticated brood stays with the shared stores.
    for (const sign of [-1,1]) {
      const px = x + sign*7;
      const py = y - 6 - (sky || swim ? 4 + 2*Math.sin(t+sign) : 0);
      oval(px,py,6,4,dark);
      oval(px,py-1,5,3,gold);
      oval(px-sign,py-2,2,1,'#ffecac');
      box(px-sign*3,py-2,1,2,dark);
      const lift = 3 + Math.sin(4*t+sign);
      if (sky) oval(px+sign*2,py-lift,3,2,'#cffdf6');
      else if (swim) oval(px+sign*6,py+lift-3,2,2,'#f38754');
      else oval(px,py+3,4,1,'#e39855');
    }
    return;
  }
  if (decision === 2) {
    for (const dx of [-6,6]) {
      box(x+dx-5,y-12,11,11,dark);
      box(x+dx-4,y-11,9,9,'#744758');
      box(x+dx-4,y-11,3,9,'#bc6956');
      for (const h of [5,10]) box(x+dx-4,y-h,9,1,gold);
    }
    return;
  }
  box(x-2,y-17,5,16,dark);
  box(x-1,y-16,2,14,'#438eac');
  oval(x,y-16,5,4,dark);
  const u = (t*.55)%1;
  oval(x,y-16,3,2,sense === 'light' && u < .33 ? '#fffeda' : '#70eedd');
  if (sense === 'chemical') {
    for (let i=0;i<5;i++) {
      const v = (u+i/5)%1;
      oval(x+Math.sin(i+5*v)*5,y-19-9*v,1,1,'#83de94');
    }
  } else for (const s of [-1,1]) {
    const radius = 6+u*7;
    if (sense === 'light') box(x+s*radius-1,y-16,3,1,gold);
    else for (let j=-4;j<=4;j++) box(x+s*(radius-j*j*.14),y-16+j,1,1,'#74ccff');
  }
}
