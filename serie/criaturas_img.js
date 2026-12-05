'use strict';
// ===== Criaturas con los dibujos de Felipe (de su presentación), animadas =====
// Cada dibujo se corta en franjas para poder "doblarlo" un poco: respira, se balancea,
// salta, parpadea y se estira cuando ataca. Los ojos están marcados a mano (en proporción).
const DIBUJOS_FELIPE = {
  flamartija: { alto: 132, mira: 1, piel: '#f2873a', cabeza: [0.745, 0.3], ojos: [[0.674, 0.278, 0.0385, 0.09], [0.888, 0.226, 0.012, 0.046]], cola: [0.03, 0.2] },
  ajolodo: { alto: 120, mira: 1, piel: '#3b5ed0', cabeza: [0.667, 0.453], ojos: [[0.547, 0.4, 0.047, 0.069], [0.788, 0.347, 0.021, 0.053]] },
  ramoa: { alto: 150, mira: 1, piel: '#f2c78f', cabeza: [0.722, 0.363], ojos: [[0.668, 0.317, 0.029, 0.059], [0.787, 0.367, 0.018, 0.05]] },
  hornerito: { alto: 112, mira: -1, piel: '#a8784a', cabeza: [0.25, 0.33], ojos: [[0.262, 0.324, 0.06, 0.065], [0.071, 0.316, 0.02, 0.04]] },
};
for (const id in DIBUJOS_FELIPE) {
  if (typeof IMAGENES_SERIE === 'undefined' || !IMAGENES_SERIE[id]) { delete DIBUJOS_FELIPE[id]; continue; }
  const D = DIBUJOS_FELIPE[id];
  D.img = new Image(); D.img.src = IMAGENES_SERIE[id];
}

function dibujoFelipe(c, id, o) {
  const D = DIBUJOS_FELIPE[id];
  if (!D || !D.img.complete || !D.img.naturalWidth) return false;
  const img = D.img, W = img.naturalWidth, H = img.naturalHeight, k = D.alto / H;
  const t = o.tiempo || 0, habla = (o.boca || 0) > 0.05;
  c.save(); c.translate(o.x, o.y);
  const sgn = (o.flip ? -1 : 1) * D.mira;
  c.scale(sgn * o.s, o.s);
  sombraPiso(c, 0, 0, W * k * 0.32, 9);
  let alza = 0;
  if (o.saltitos) alza += Math.abs(Math.sin(t * 5)) * 12;
  if (o.vuela) alza += 44 + Math.sin(t * 3) * 10;
  const resp = Math.sin(t * 2.6), sy = 1 + 0.02 * resp + (habla ? 0.045 * Math.sin(t * 19) : 0), sx = 1 - 0.01 * resp;
  c.translate(0, -alza);
  if (o.vuela) c.rotate(Math.sin(t * 3) * 0.06);
  if (o.brilloBlanco) c.filter = 'brightness(3) saturate(0)';
  // balanceo: la parte de arriba se mueve más que los pies
  const sway = Math.sin(t * 1.7) * W * 0.008 + (habla ? Math.sin(t * 13) * W * 0.008 : 0);
  const desplaz = (v) => sway * Math.pow(1 - v, 2);
  const N = 22, fh = H / N;
  for (let i = 0; i < N; i++) {
    const v = (i + 0.5) / N, dx = desplaz(v);
    c.drawImage(img, 0, i * fh, W, fh + 1, (-W / 2 + dx) * k * sx, (-H + i * fh) * k * sy, W * k * sx, (fh + 1) * k * sy);
  }
  c.filter = 'none';
  // párpados
  const est = o.ojos || (Math.sin(t * 0.8 + (o.semilla || 0) + 1.7) > 0.986 ? 'cerrado' : 'normal');
  if (est === 'cerrado' || est === 'feliz' || est === 'llanto') {
    for (const [fx, fy, rx, ry] of D.ojos) {
      const ex = (fx * W - W / 2 + desplaz(fy)) * k * sx, ey = (fy * H - H) * k * sy, erx = rx * W * k * 1.25, ery = ry * H * k * 1.15;
      c.fillStyle = D.piel; c.beginPath(); c.ellipse(ex, ey, erx, ery, 0, 0, TAU); c.fill();
      c.beginPath();
      if (est === 'cerrado') { c.moveTo(ex - erx * 0.9, ey); c.quadraticCurveTo(ex, ey + ery * 0.45, ex + erx * 0.9, ey); }
      else { c.moveTo(ex - erx * 0.9, ey + ery * 0.2); c.quadraticCurveTo(ex, ey - ery * 0.6, ex + erx * 0.9, ey + ery * 0.2); }
      c.lineWidth = Math.max(2, erx * 0.18); c.strokeStyle = '#2a1418'; c.lineCap = 'round'; c.stroke();
    }
  }
  // brasas que salen de la cola de Flamartija
  if (D.cola && (o.llamaFuerte || 1) > 0.5) {
    const cx = (D.cola[0] * W - W / 2 + desplaz(D.cola[1])) * k, cy = (D.cola[1] * H - H) * k;
    for (let i = 0; i < 5; i++) {
      const f = ((t * 0.9 + i / 5) % 1), x = cx + Math.sin(t * 3 + i * 2) * 8 - f * 10, y = cy - f * 40 * (o.llamaFuerte || 1);
      c.globalAlpha = 1 - f; c.fillStyle = i % 2 ? '#ffd24a' : '#ff7a1a';
      c.beginPath(); c.ellipse(x, y, 3 * (1 - f) + 1, 4 * (1 - f) + 1, 0, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }
  c.restore();
  return true;
}
const _criaturaVectorial = criatura;
criatura = function (c, id, o) { if (!dibujoFelipe(c, id, o)) _criaturaVectorial(c, id, o); };
function cabezaDibujoFelipe(a) {
  const D = DIBUJOS_FELIPE[a.ref];
  if (!D || !D.img.naturalWidth) return null;
  const W = D.img.naturalWidth, H = D.img.naturalHeight, k = D.alto / H;
  const sgn = (a.flip ? -1 : 1) * D.mira;
  return { x: a.x + sgn * (D.cabeza[0] * W - W / 2) * k * a.s, y: a.y - (H - D.cabeza[1] * H) * k * a.s };
}
