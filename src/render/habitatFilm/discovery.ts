import type { DiscoveryFilm } from '../../game/films';
import { filmArt, layer, W, H } from './landscape.ts';
import { noise } from '../noise.ts';

const { sin, cos, sqrt, PI, round } = Math;
const mint = '#85ffea', white = '#fff6cf', amber = '#ffb556', ink = '#060b20';

// Projected discs, uniform stellar surface. Magnify the depth only on the plot.
export function obscuredArea(d: number, R: number, r: number) {
  if (d >= R+r) return 0;
  if (d <= R-r) return PI*r*r;
  const x = (d*d + R*R - r*r)/(2*d);
  const acos = (v: number) => Math.acos(Math.min(1, Math.max(-1,v)));
  return R*R*acos(x/R) + r*r*acos((d-x)/r) - d*sqrt(Math.max(0,R*R-x*x));
}

export function transitFrame(t: number) {
  const x = (t - 3.25) * 39;
  const covered = obscuredArea(Math.hypot(x, 8), 52, 12);
  return { x: 200 + x, y: 80, flux: 1 - covered / (PI * 52 ** 2) };
}

export function discoveryFilm(c: CanvasRenderingContext2D, scene: DiscoveryFilm) {
  const bg = layer();
  const sky = filmArt(bg);
  const { glow, oval, line, pixel, box, alpha, smooth, flare, vignette } = filmArt(c);
  sky.grad(0,H,[[0,'#03081b'],[.65,'#17173d'],[1,'#482853']]);
  for (let i=0;i<620;i++) {
    const x=sky.rand(i)*W, y=sky.rand(i+910)*H;
    sky.pixel(x,y,i%6 ? '#647396' : white);
    if (i%37===0) sky.glow(x,y,7,'#77caff66');
  }
  if (scene==='transit') {
    sky.glow(200,88,122,'#ff8026bd');
    sky.oval(200,88,54,54,'#ff8134');
    for (let j=-52;j<=52;j++) for (let i=-52;i<=52;i++) {
      const r=Math.hypot(i,j);
      if (r>52) continue;
      const n=noise(i*.13,j*.13)+.6*sky.rand(i+130*j);
      sky.pixel(200+i,88+j,r>49 ? amber : n>1.18 ? white : n>.71 ? '#ffdb83' : '#ffc159');
    }
  }
  if (scene==='insertion') {
    sky.glow(200,120,112,'#3989ffb0');
    sky.oval(200,120,63,63,'#7adaff');
    for (let j=-61;j<=61;j++) for(let i=-61;i<=61;i++){
      const z=61*61-i*i-j*j;
      if (z<0) continue;
      const light=(sqrt(z)-i-j*.6)/70;
      const n=noise(i*.085,j*.14)+.3*noise(i*.28,j*.3);
      sky.pixel(200+i,120+j,light<.06 ? '#101836' : light<.32 ? '#23406d'
        : n>.91 ? '#c1e7df' : n>.63 ? '#389a91' : '#2463a0');
    }
  }
  function dish(x: number,y: number,s: number,t: number) {
    c.save();
    c.translate(x,y);
    c.scale(s,s);
    for(const sign of [-1,1]){
      line(sign*16,0,0,-36,ink,6);
      line(sign*16,0,0,-36,'#9099c6',2);
    }
    c.translate(0,-37);
    c.rotate(.53+.09*sin(t*.85));
    for(let i=-37;i<=37;i++){
      const h=i*i/68;
      line(i,-h,i,-h+6,'#293657');
      pixel(i,-h,white);
      pixel(i,-h+1,'#91cbec');
    }
    for(const d of [-1,1]) line(36*d,-19,0,-36,'#acc4dd');
    oval(0,-36,4,3,ink);
    glow(0,-36,9,'#71ffeeab');
    oval(0,-36,2,1,mint);
    c.restore();
  }
  return (t: number) => {
    c.drawImage(bg.canvas,0,0);
    if (scene==='insertion') {
      // Schematic transfer. Finish tangent to a circle at constant angular speed.
      const orbit = (s: number) => {
        const a = -PI*.82 + .89 * (s < 1.8 ? s*s/3.6 : s-.9);
        const r = 62 + 33*smooth(0,1.8,s);
        return [200+r*cos(a),120+r*sin(a)];
      };
      for(let j=0;j<90;j++) {
        const a=2*PI*j/90;
        pixel(200+95*cos(a),120+95*sin(a),'#729fdd');
      }
      const [x,y]=orbit(t), [u,v]=orbit(t+.02);
      for(let j=1;j<=140;j++){
        const [a,b]=orbit(Math.max(0,t-j*.013));
        alpha(1-j/140,()=>pixel(a,b,mint));
      }
      c.save();
      c.translate(round(x),round(y));
      c.rotate(Math.atan2(v-y,u-x));
      alpha(1-smooth(1.7,2.1,t),()=>{
        glow(-11,0,19,'#ff813dc0');
        line(-18-3*sin(24*t),0,-5,0,amber,2);
        line(-13,0,-5,0,white);
      });
      box(-6,-4,9,9,ink);
      box(-6,-3,9,6,'#78a4ca');
      oval(3,0,5,3,white);
      box(2,-2,3,3,'#267697');
      for(const d of [-1,1]) box(-5,d*4-1,6,2,amber);
      c.restore();
    } else {
      const transit = scene==='transit';
      const pulses = (s:number) => {
        const f=(s+.18)%1.56;
        return Math.exp(-((f-.36)**2)/.0018)+.68*Math.exp(-((f-.61)**2)/.003);
      };
      if (transit) {
        const { x, y } = transitFrame(t);
        glow(x,y,17,'#90dcff63');
        oval(x,y,12,12,ink);
      } else {
        const pulse=pulses(t);
        glow(300,32,28+pulse*36,'#9bdeffb0');
        flare(300,32,3+6*pulse,white);
        for(let j=0;j<5;j++){
          const r=12+((t*68+j*45)%225);
          for(let a=2.3;a<2.96;a+=.005) pixel(300+r*cos(a),32+r*sin(a),'#6995bc');
        }
        for(let x=0;x<W;x++) line(x,127+noise(x*.034,0)*26,x,163,'#111831');
        dish(233,150,.61,t);
        dish(92,152,1.12,t);
      }
      box(29,164,342,59,'#050e20ec');
      for(let j=0;j<4;j++) line(40,175+12*j,360,175+12*j,'#192e47');
      for(let i=0;i<=320;i+=32) line(40+i,171,40+i,215,'#192e47');
      let last=0;
      for(let i=0;i<=320*t/6.5;i++){
        const s=i*6.5/320;
        const y=transit ? 178 + 30 * (1 - transitFrame(s).flux) * (52 / 12) ** 2
          : 209-32*pulses(s)+5*(sky.rand(i)-.5);
        if(i) line(39+i,last,40+i,y,mint);
        if(i===Math.floor(320*t/6.5)) flare(40+i,y,3,white);
        last=y;
      }
    }
    vignette(t*10/6.5);
  };
}
