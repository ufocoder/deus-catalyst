// Both the orbital view and the last transmission show the same spacecraft.
const orbiters = new WeakMap<CanvasRenderingContext2D, CanvasRenderingContext2D>();

export function drawOrbiter(output: CanvasRenderingContext2D, time: number, power = 1) {
  let layer = orbiters.get(output);
  if (!layer) {
    const canvas = document.createElement('canvas');
    canvas.width = 224;
    canvas.height = 96;
    layer = canvas.getContext('2d')!;
    layer.translate(112, 60);
    orbiters.set(output, layer);
  }
  layer.clearRect(-112, -60, 224, 96);
  paintOrbiter(layer, time, power);
  // Filter the panel grid as a whole when it shrinks to a few pixels in orbit.
  output.save();
  output.imageSmoothingEnabled = true;
  output.imageSmoothingQuality = 'high';
  output.drawImage(layer.canvas, -112, -60);
  output.restore();
}

function paintOrbiter(c: CanvasRenderingContext2D, time: number, power: number) {
  function plate(x: number, y: number, w: number, h: number, color: string | CanvasGradient) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function finish(y: number, h: number, colors: string[]) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  const steel = ['#879bb9', '#fbf7da', '#a8bdd2', '#405576', '#1b2546', '#587495'];
  const foil = ['#f9df92', '#ef9651', '#743b3b', '#ce7241'];
  const blue = finish(-19, 38, ['#588eda', '#2356a5', '#1d317c', '#0b1647']);
  const sweep = 120 * Math.sin(time * .65);
  c.save();
  // The aft radiator and folded service arms sit in the shadow of the hull.
  plate(-5, 14, 10, 10, finish(14, 10, steel));
  plate(-9, 20, 18, 3, '#34395b');
  plate(-8, 23, 16, 1, '#70a0bf');
  plate(-37, -3, 74, 7, finish(-3, 7, steel));
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    c.beginPath();
    c.moveTo(6, -9);
    c.lineTo(22, -19);
    c.lineTo(24, -19);
    c.lineTo(15, -9);
    c.moveTo(7, 9);
    c.lineTo(25, 16);
    c.lineTo(25, 20);
    c.lineTo(6, 14);
    c.fillStyle = '#465779';
    c.fill();
    c.strokeStyle = '#bbd7e4';
    c.lineWidth = 1;
    c.stroke();
    plate(20, -23, 3, 8, '#d6e0d9');
    plate(20, -8, 8, 16, finish(-8, 16, foil));
    for (let x = 33; x < 100; x += 35) {
      plate(x, -19, 33, 39, '#101632');
      plate(x, -19, 33, 2, '#c6e8fe');
      plate(x + 1, -17, 31, 36, blue);
      for (let j = 0; j < 5; j++) {
        const u = x + j * 6 + 1;
        plate(u, -17, 1, 36, '#8bcafa99');
        const glint = Math.max(0, 1 - Math.abs(u - sign * sweep) / 19);
        c.globalAlpha = glint * .6;
        plate(u, -17, 6, 36, '#80eaff');
        c.globalAlpha = 1;
      }
      for (let j = -9; j <= 10; j += 9) plate(x, j, 33, 1, '#a3d8e796');
      plate(x, 0, 33, 2, '#152552');
      plate(x, 18, 33, 1, '#85aebe');
      for (const j of [-15, 13]) plate(x - 2, j, 3, 3, '#e1be98');
    }
    // The central truss casts a diagonal shadow on the inner cells.
    c.beginPath();
    c.moveTo(33, -10);
    c.lineTo(48, 18);
    c.lineTo(33, 18);
    c.fillStyle = '#07133166';
    c.fill();
    plate(6, -11, 14, 23, finish(-11, 23, steel));
    plate(16, -11, 2, 23, '#21284388');
    plate(8, -3, 7, 6, '#10132d');
    plate(9, -9, 6, 1, '#ffffec');
    plate(9, 7, 7, 1, '#93abc0');
    c.globalAlpha = power;
    plate(9, -2, 5, 3, '#75ffff');
    c.restore();
  }
  plate(-3, -23, 6, 10, '#768eb3');
  plate(-8, -15, 16, 31, finish(-15, 31, steel));
  plate(-8, 8, 16, 3, '#dd7849');
  const hatch = c.createRadialGradient(-2, -3, 0, 0, 0, 7);
  hatch.addColorStop(0, '#9de3eb');
  hatch.addColorStop(.55, '#223651');
  hatch.addColorStop(.7, '#132341');
  hatch.addColorStop(.83, '#ecbd78');
  hatch.addColorStop(1, '#6d533f');
  c.beginPath();
  c.arc(0, 0, 7, 0, Math.PI * 2);
  c.fillStyle = hatch;
  c.fill();
  for (let j = -7; j <= 7; j += 14) plate(j, -15, 1, 31, '#394565');
  c.beginPath();
  c.moveTo(-16, -32);
  c.bezierCurveTo(-13, -16, 13, -16, 16, -32);
  c.fillStyle = finish(-32, 13, steel);
  c.fill();
  c.beginPath();
  c.ellipse(0, -32, 16, 4, 0, 0, Math.PI * 2);
  c.fillStyle = finish(-36, 8, ['#17253e', '#5882a2', '#b6faff']);
  c.fill();
  c.strokeStyle = '#e0edff';
  c.lineWidth = 1.5;
  c.stroke();
  c.beginPath();
  c.moveTo(-10, -31);
  c.lineTo(0, -41);
  c.lineTo(10, -31);
  c.stroke();
  plate(-2, -43, 4, 5, '#71304a');
  c.globalAlpha = power * (.72 + .28 * Math.cos(time * 6));
  c.shadowBlur = 8;
  c.shadowColor = '#ff714d';
  plate(-2, -43, 4, 4, '#ffb060');
  c.restore();
}
