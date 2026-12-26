import type { CivilHistory, EraScene } from '../game/civilHistory';
import type { Game } from '../game/createGame';
import { hues, settlementScene } from './civilEras';
import { finaleCast } from './heritage';
import { renderPixels } from './pixelScene';
import { draw, planetRadius } from './planet';
import { hash } from './noise';

export function civilPainter(c: CanvasRenderingContext2D, g: Game, h: CivilHistory, scene: EraScene) {
  if (scene !== 'orbit') return renderPixels(c,settlementScene(h,scene,finaleCast(g,h.neighbour)));
  const world = g.planet(), life = g.surface();
  const r = planetRadius(world,400,180,true,'biosphere');
  const layer = document.createElement('canvas');
  layer.width = 400;
  layer.height = 180;
  const base = layer.getContext('2d')!;
  draw(base,400,180,g.decisions(),g.stats(),'biosphere',world,false,[],0,1,false,true,undefined,undefined,life);
  const tint = 'rgb(' + hues[h.way].join(',') + ')';
  const sites = Array.from({ length: 10 + Math.round(14*h.scale) },(_,i) => {
    const u = hash(h.seed,i)*1.76-.88;
    const v = (hash(i,h.seed)*1.6-.8)*Math.sqrt(1-u*u);
    return [Math.round(200+r*u),Math.round(90+r*v)];
  }).sort((a,b) => a[0]-b[0]);
  return (t:number) => {
    c.drawImage(layer,0,0);
    c.fillStyle = tint;
    if (h.way === 'nomad' || h.way === 'bio') {
      for (let k=-1; k<=1; k++) for (let i=0; i<100; i++) {
        const f = (i/100+(h.way === 'nomad' ? t*.055 : 0))%1;
        const x = r*(f-.5)*1.64, y = r*(.33*k+.16*Math.sin(f*7+h.choice));
        if (h.way === 'nomad' && i%10>3) continue;
        const u = Math.round(200+x), v = Math.round(90+y);
        c.globalAlpha = .38+.4*Math.sin(i*.15+t)**2;
        if (h.way === 'bio') {
          const drift = Math.round(hash(i,h.seed+k)*8-4);
          c.fillRect(u,v+drift,2,2);
          if (i%6 === 0) {
            c.fillRect(u-1,v-1,4,3);
            c.fillStyle='#ffdec5';
            c.fillRect(u,v,2,1);
            c.fillStyle=tint;
          }
        } else c.fillRect(u,v,2,1);
      }
    } else sites.forEach(([x,y],i) => {
      const f = (t*.55+i*.22)%1;
      c.globalAlpha = .5+.5*Math.sin(i+t)**2;
      if (h.way === 'info' && i) {
        const [u,v] = sites[i-1];
        for (let j=0;j<20;j+=2) c.fillRect(Math.round(x+(u-x)*j/20),Math.round(y+(v-y)*j/20),1,1);
        c.fillRect(Math.round(x+(u-x)*f),Math.round(y+(v-y)*f),3,3);
      }
      if (h.way === 'eco') {
        for (let j=0;j<17;j++) c.fillRect(x+Math.round(6*hash(i,j))-3,y+Math.round(6*hash(j,i))-3,2,2);
      } else {
        c.fillRect(x,y,2,2);
        if (h.way === 'sym') {
          c.fillStyle='#73fced';
          c.fillRect(x+3,y-2,2,2);
          c.fillStyle=tint;
        }
      }
    });
    c.globalAlpha = 1;
    if (life.orbit) {
      const x = Math.round(200+(r+32)*Math.cos(.6*t)), y = Math.round(90+(r+7)*Math.sin(.6*t));
      c.fillStyle='#78bdff';
      c.fillRect(x-6,y-1,13,3);
      c.fillStyle='#fff4c2';
      c.fillRect(x-1,y-2,3,5);
    }
  };
}
