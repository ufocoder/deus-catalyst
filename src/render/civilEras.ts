import type { CivilHistory, EraScene } from '../game/civilHistory.ts';
import { arch, gold, jade, motes, ridge, rose, skyline, violet, type Brush, type Cast } from './epilogueStage.ts';
import { atmosphere, fronds, habitatCity, livingShelf, platform } from './epilogueHabitat.ts';
import { aqua, blend, cool, dark, warm, white, type Color, type PixelScene } from './pixelScene.ts';
import { hash } from './noise.ts';

export const hues = { bio:rose, eco:jade, info:cool, sym:gold, nomad:aqua, engineer:warm };
const { sin, cos, round } = Math;

function lamp(b: Brush, x:number, y:number, color:Color, power = 1) {
  b.glow(x,y,9,color,.72 * power);
  b.oval(x,y,2,2,color,power);
  b.dot(x,y,white,power);
}

function canopy(b: Brush, x:number, y:number, height:number, tint:Color, ribs:number) {
  const width = height * .63;
  for (let i = -round(width); i <= width; i++) {
    const k = i / width;
    const top = y - height * Math.sqrt(Math.max(0,1-k*k));
    b.line(x+i,y,x+i,top,blend(dark,tint,.19-.12*k),.92);
    b.dot(x+i,top,tint);
    if (i % 5 === 0) b.dot(x+i,y-4,gold);
  }
  for (let i=0; i<=ribs; i++) {
    const dx = (i/ribs-.5)*width*2;
    b.line(x+dx,y,x+dx*.6,y-height*.75,tint,.62);
    b.line(x+dx*.6,y-height*.75,x,y-height,tint,.4);
  }
  b.oval(x,y,5,9,dark);
  lamp(b,x,y-10,tint);
}

function relay(b: Brush, x:number, y:number, h:number, color:Color, t:number) {
  for (const sign of [-1,1]) {
    b.line(x+sign*7,y,x,y-h,color,.75);
    b.line(x+sign*7,y,x,y-h*.55,dark);
  }
  b.oval(x,y-h,8,4,dark);
  b.oval(x,y-h,7,3,color,.55);
  lamp(b,x,y-h,color,.7+.3*sin(t*3+x));
}

// The same terrain, skyline anchors and building sites survive across shots.
export function settlementScene(h: CivilHistory, scene: EraScene, cast: Cast): PixelScene {
  return b => {
    const { way, seed, style, choice, plan } = h;
    const sky = plan.medium === 'air', frozen = plan.medium === 'ice';
    const camp = scene === 'community', mature = scene === 'growth';
    const scar = h.damage && (scene === 'trial' || mature);
    const tint = camp ? gold : hues[way];
    const ribs = 3 + style%4;
    const power = scene === 'trial' && !!h.crisis && !scar && !h.shortage ? .18 : 1;
    const atmosphereMotion = plan.medium === 'land' ? undefined : atmosphere(b,plan.medium,273);
    if (!atmosphereMotion) {
      b.space(seed % 37,[52,45,91]);
      b.glow(264,106,210,warm,.92,71);
      b.sun(265,85,.76);
      b.mountain(115,79,seed,[dark,[56,46,87],plan.snowy ? white : gold]);
      b.mountain(123,43,seed+7,[dark,[45,67,86],cool]);
    }
    const ledge = (x:number,y:number,r:number) => {
      if (sky && way === 'engineer') platform(b,x,y,r);
      else if (sky || plan.medium === 'water') livingShelf(b,sky,x,y,r);
      else b.oval(x,y+3,r,6,blend(dark,frozen ? cool : tint,.27));
    };
    if (!sky) ridge(b,137,seed,frozen ? cool : tint);
    if (mature && way === 'engineer' && !sky) skyline(b,119,seed,warm);
    const count = camp ? 2 : mature ? 7 : scene === 'trial' ? 5 : 3;
    const sites = Array.from({length:count},(_,i) => {
      const x = [101,300,210,47,357,151,257][i];
      const y = 124 - round(hash(seed,x)*18);
      const height = round((camp ? 21 : mature ? 55 + h.scale*20 : 37) * (.58+.47*hash(x,seed)));
      const ruined = (scar && i === 1) || (h.lost && i === 3);
      ledge(x,y,28);
      if (ruined) {
        for (let j=0;j<20;j++) {
          const u = x+j*2-20, r = round(hash(j,seed)*12);
          b.box(u,y-r,2,r,dark);
          b.dot(u,y-r,scene === 'trial' ? rose : jade);
        }
        b.line(x-12,y,x+17,y-18,blend(tint,dark,.55));
      } else if (camp) canopy(b,x,y,height,gold,ribs);
      else if (way === 'engineer') {
        habitatCity(b,plan.medium,x,y,height,cool,power);
        for (const s of [-1,1]) habitatCity(b,plan.medium,x+s*14,y,height*(.35+.05*ribs),warm,.8*power);
      } else if (way === 'bio') {
        canopy(b,x,y,height*.82,rose,4+style%5);
        arch(b,x,y,height*.54,height*.9,2,rose);
      } else if (way === 'sym') {
        canopy(b,x-9,y,height*.5,gold,ribs);
        canopy(b,x+10,y,height*.42,aqua,ribs);
        arch(b,x,y,23,height*.56,2,violet);
      } else if (way === 'nomad') {
        b.line(x,y,x,y-height,aqua);
        b.line(x-16,y,x,y-height*.74,aqua);
        b.line(x+16,y,x,y-height*.74,aqua);
        for (let j=0;j<13;j++) b.line(x-j,y,x,y-height*.69,gold,.12);
      }
      return { x,y,height,ruined };
    }).sort((a,d) => a.x-d.x);
    ledge(195,148,90);
    if (sky && mature) ledge(315,150,35);
    // Stockpiles show scarcity separately from physical damage to a site.
    if (!camp && h.shortage) {
      ledge(79,148,30);
      const n = scene === 'trial' ? 1 : mature ? 9 : 5;
      for (let k=0;k<3;k++) {
        const x = 56+k*16;
        b.oval(x+7,141,7,8,blend(tint,dark,.72));
        b.oval(x+7,141,5,7,dark);
        b.oval(x+7,135,5,1,tint,.8);
        for (let j=k;j<n;j+=3) {
          const y = 145-4*Math.floor(j/3);
          b.oval(x+7,y,4,2,blend(dark,warm,.64));
          b.line(x+5,y-1,x+8,y-1,gold,.82);
        }
      }
    }
    const actor = cast(b), guest = h.neighbour && mature ? cast(b,'visitor') : undefined;
    return t => {
      atmosphereMotion?.(t);
      motes(b,t,tint,seed,28);
      for (const [i,site] of sites.entries()) {
        const {x,y,height,ruined} = site;
        if (ruined) {
          if (mature) fronds(b,x,y,17,t,false);
          else lamp(b,x,y-6,rose,.55+.35*sin(t*3));
          continue;
        }
        if (camp) { lamp(b,x,y-8,warm,.8+.2*sin(t*6)); continue; }
        const next = sites[i+1];
        const f = (t*.32+i*.22)%1;
        if (power < 1 && i%2) {
          lamp(b,x,y-5,rose,.5+.28*sin(t*4));
          continue;
        }
        if (way === 'info') {
          relay(b,x,y,height,cool,t);
          if (next && !next.ruined) {
            b.line(x,y-height,next.x,next.y-next.height,cool,.45);
            lamp(b,x+(next.x-x)*f,(y-height)*(1-f)+(next.y-next.height)*f,white);
          }
        } else if (way === 'eco') {
          for (let k=-2;k<=2;k++) fronds(b,x+k*8,y,height*(.45+.4*hash(k,x)),t,sky);
          if (next && !next.ruined) {
            b.line(x,y-4,next.x,next.y-4,jade,.65);
            for (let j=0;j<3;j++) {
              const u = (f+j*.14)%1;
              b.oval(x+(next.x-x)*u,y+(next.y-y)*u-9+sin(j+t*4),3,2,gold);
            }
          }
        } else if (way === 'nomad') {
          b.line(x,y-height,x+12,y-height+3*sin(t*3+i),gold);
          if (next && !next.ruined) for (let j=0;j<14;j++)
            b.dot(x+(next.x-x)*j/14,y+(next.y-y)*j/14-3,aqua,.45);
        } else if (way === 'sym') {
          for (let j=0;j<5;j++) lamp(b,x+24*cos(t+j*1.25),y-16+13*sin(t+j*1.25),j%2 ? aqua : gold,.76);
        } else if (way === 'bio') {
          fronds(b,x,y-height*.88,14,t,false);
          lamp(b,x,y-height*.65,rose,.65+.32*sin(t*2+i));
        } else if (next && !next.ruined) {
          b.line(x,y-5,next.x,next.y-5,warm,.6);
          b.box(x+(next.x-x)*f-3,y+(next.y-y)*f-7,6,3,gold);
        }
      }
      // A small signal at the workshop keeps the ancestral sense recognizable.
      if (mature && h.workshop != null && h.workshop < 3) {
        const site = sites[3];
        const x = site.x, y = site.y - site.height - 4;
        if (!site.ruined && h.workshop === 1) {
          const cycle = (t*.55) % 1;
          if (h.sense === 'light') lamp(b,x,y,aqua,.7+.3*sin(t*4));
          else if (h.sense === 'chemical') {
            for (let i=0;i<5;i++) {
              const u = (cycle+i/5)%1;
              b.oval(x+sin(i+5*u)*5,y-12*u,1,1,jade,1-u);
            }
          } else for (const s of [-1,1]) {
            for (let j=-4;j<=4;j++) b.dot(x+s*(3+cycle*9-j*j*.14),y+j,cool,1-cycle);
          }
        }
        // Shared feeding grounds sustain a small tame brood beside the settlement.
        if (h.workshop === 0 && !h.shortage) for (let i=0;i<2;i++) {
          const px = 124+i*13, py = 145-(sky || frozen || plan.medium==='water' ? 8+3*sin(t+i) : 0);
          const wing = 2+sin(t*5+i);
          b.oval(px,py,6,4,dark);
          b.oval(px,py-1,5,3,gold);
          b.dot(px+3,py-2,dark);
          if (sky) b.oval(px-2,py-wing,3,2,white);
          else if (frozen || plan.medium==='water') b.line(px-4,py,px-8,py-wing,warm);
          else b.oval(px-2,py+3,3,1,warm);
        }
        if (h.workshop === 2) for (const dx of [-5,5]) {
          b.box(x+dx-4,site.y-9,8,9,dark);
          b.box(x+dx-3,site.y-8,6,7,blend(tint,dark,.58));
          b.line(x+dx-3,site.y-7,x+dx+2,site.y-7,gold);
        }
      }
      const moving = way === 'nomad' && !camp;
      const offset = moving ? 28*sin(.5*t+choice) : 0;
      const lead = 167 + offset;
      const flip = moving && cos(.5*t+choice)<0;
      actor(t,lead,149,84,{flip, light:tint});
      if (guest) {
        const far = h.relation === 'rival';
        guest(t+.7,far ? 316 : 236+offset,149,72,{flip:!far && moving ? flip : true});
        if (far) relay(b,262,150,29,rose,t);
        if (h.relation === 'ally') lamp(b,200+offset+30*sin(t*2),121-6*cos(t*4),gold);
      } else actor(t+1,231+offset,150,52,{flip:moving ? flip : true});
    };
  };
}
