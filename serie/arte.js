'use strict';
// ===== Dibujos estilo anime (vectoriales, con contorno y sombra de celda) =====
const OL = '#241a26';
const LW = 0.65; // grosor de línea (estilo serie: línea fina)
const TAU = Math.PI * 2;

function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgbHex(r, g, b) { return '#' + [r, g, b].map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join(''); }
function oscuro(h, f = 0.78) { const [r, g, b] = hexRgb(h); return rgbHex(r * f, g * f * 0.97, b * f * 1.02 + 6); }
function claro(h, f = 0.35) { const [r, g, b] = hexRgb(h); return rgbHex(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f); }
function mezcla(a, b, f) { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x[0] + (y[0] - x[0]) * f, x[1] + (y[1] - x[1]) * f, x[2] + (y[2] - x[2]) * f); }

function trazo(c, w = 4) { c.lineWidth = w * LW; c.strokeStyle = OL; c.lineJoin = 'round'; c.lineCap = 'round'; }
// relleno con sombra de celda (sombra abajo a la derecha) y contorno
function cel(c, path, col, dx = 7, dy = 6, w = 4, sombra = 0.78) {
  c.beginPath(); path(c); c.fillStyle = oscuro(col, sombra); c.fill();
  c.save(); c.beginPath(); path(c); c.clip();
  c.translate(-dx, -dy); c.beginPath(); path(c); c.fillStyle = col; c.fill();
  c.restore();
  if (w > 0) { c.beginPath(); path(c); trazo(c, w); c.stroke(); }
}
function plano(c, path, col, w = 4) { c.beginPath(); path(c); c.fillStyle = col; c.fill(); if (w > 0) { trazo(c, w); c.stroke(); } }
const elip = (x, y, rx, ry, rot = 0) => (c) => c.ellipse(x, y, rx, ry, rot, 0, TAU);
const poli = (pts) => (c) => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); };
function miembro(c, pts, ancho, color, borde = 7) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.strokeStyle = OL; c.lineWidth = ancho + borde * LW; c.stroke();
  c.strokeStyle = color; c.lineWidth = ancho; c.stroke();
}
function sombraPiso(c, x, y, rx, ry = rx * 0.22) { c.fillStyle = 'rgba(20,10,30,0.22)'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
function brilloEsp(c, x, y, r) { c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(x, y, r, r * 0.6, -0.6, 0, TAU); c.fill(); }

// ---------- ojos de anime ----------
function ojo(c, x, y, rx, ry, iris, est = 'normal', mirar = 0) {
  if (est === 'cerrado') { c.beginPath(); c.moveTo(x - rx, y); c.quadraticCurveTo(x, y + ry * 0.45, x + rx, y); trazo(c, 4.5); c.stroke(); return; }
  if (est === 'feliz') { c.beginPath(); c.moveTo(x - rx, y + ry * 0.2); c.quadraticCurveTo(x, y - ry * 0.75, x + rx, y + ry * 0.2); trazo(c, 5); c.stroke(); return; }
  if (est === 'llanto') { ojo(c, x, y, rx, ry, iris, 'feliz'); c.fillStyle = '#9ad8ff'; c.beginPath(); c.ellipse(x + rx * 0.6, y + ry * 0.8, rx * 0.25, ry * 0.45, 0, 0, TAU); c.fill(); return; }
  c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
  const esc = est === 'sorpresa' ? 0.55 : 0.8;
  const ix = x + mirar * rx * 0.18, iy = y + ry * 0.08;
  const g = c.createLinearGradient(ix, iy - ry, ix, iy + ry);
  g.addColorStop(0, oscuro(iris, 0.45)); g.addColorStop(0.55, iris); g.addColorStop(1, claro(iris, 0.45));
  c.fillStyle = g; c.beginPath(); c.ellipse(ix, iy, rx * esc, ry * esc * 1.02, 0, 0, TAU); c.fill();
  c.fillStyle = '#16101e'; c.beginPath(); c.ellipse(ix, iy, rx * esc * 0.45, ry * esc * 0.5, 0, 0, TAU); c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath(); c.arc(ix - rx * 0.3, iy - ry * 0.32, rx * 0.3, 0, TAU); c.fill();
  c.beginPath(); c.arc(ix + rx * 0.28, iy + ry * 0.3, rx * 0.13, 0, TAU); c.fill();
  // pestaña superior
  c.beginPath(); c.moveTo(x - rx * 1.12, y - ry * 0.45);
  c.quadraticCurveTo(x - rx * 0.2, y - ry * 1.25, x + rx * 1.15, y - ry * 0.75);
  c.lineWidth = 5.5; c.strokeStyle = OL; c.lineCap = 'round'; c.stroke();
  if (est === 'decidido' || est === 'enojado') {
    const dentro = x < 0 ? 1 : -1, k = est === 'enojado' ? 0.05 : 0.3;
    const yi = y - ry * k, yo = y - ry * 0.9;
    const yDer = dentro > 0 ? yi : yo, yIzq = dentro > 0 ? yo : yi;
    c.fillStyle = c._piel || '#f6cfa8'; c.beginPath();
    c.moveTo(x - rx * 1.35, y - ry * 1.6); c.lineTo(x + rx * 1.35, y - ry * 1.6);
    c.lineTo(x + rx * 1.35, yDer); c.lineTo(x - rx * 1.35, yIzq); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(x + rx * 1.15, yDer); c.lineTo(x - rx * 1.15, yIzq); c.lineWidth = 5; c.strokeStyle = OL; c.stroke();
  }
}

// ===== PERSONAJES =====
const PERS = {
  felipe: { nombre: 'Felipe', piel: '#f7d1ab', pelo: '#6b3f22', ojos: '#3c78c8', peinado: 'puntas', gorra: '#56aef0', remera: '#5aaef0', raya: '#ffffff', pant: '#2b3f74', zapa: '#e5483a', voz: { pitch: 1.08, rate: 1.03 }, color: '#7cc4ff' },
  tomi: { nombre: 'Tomi', piel: '#eab993', pelo: '#25202e', ojos: '#8a3c26', peinado: 'erizo', remera: '#d9432f', campera: '#30303c', pant: '#35353f', zapa: '#f2f2f2', voz: { pitch: 0.95, rate: 1.08 }, color: '#ff8a70' },
  ceibo: { nombre: 'Profe Ceibo', adulto: true, piel: '#f6cfa8', pelo: '#c93127', ojos: '#2f8f5c', peinado: 'largo', remera: '#7ac08a', guardapolvo: '#fbfbff', pant: '#3d6a4c', zapa: '#6b3a20', anteojos: true, voz: { pitch: 1.05, rate: 1.0, genero: 'f' }, color: '#ff9a8a' },
  mama: { nombre: 'Mamá', adulto: true, piel: '#f2c49c', pelo: '#7b4325', ojos: '#6b4222', peinado: 'cola', remera: '#e97b9c', delantal: '#fff3d6', pant: '#4c4c7c', zapa: '#3b2b2b', voz: { pitch: 1.0, rate: 0.98, genero: 'f' }, color: '#ffa8c8' },
  beto: { nombre: 'Don Beto', adulto: true, piel: '#dba476', pelo: '#bdbdbd', ojos: '#4a3020', peinado: 'corto', boina: '#2b2b33', bigote: '#d8d8d8', remera: '#f0ecd8', raya: '#c23434', pant: '#4a4038', zapa: '#2a2020', voz: { pitch: 0.75, rate: 0.92 }, color: '#e8d8a0' },
};

function persona(c, P, o) {
  const k = P.adulto ? { L: 150, T: 122, R: 47, W: 42 } : { L: 104, T: 92, R: 57, W: 36 };
  const t = o.tiempo || 0;
  c.save(); c.translate(o.x, o.y); c.scale((o.flip ? -1 : 1) * o.s, o.s);
  sombraPiso(c, 0, 0, 52);
  const salto = o.salto || 0;
  c.translate(0, -salto);
  const hipY = -k.L, shY = hipY - k.T;
  const resp = Math.sin(t * 2.3) * 1.6;
  const pose = o.pose || 'normal';
  // piernas
  let la = 0;
  if (pose === 'correr') la = Math.sin(t * 13) * 0.65;
  else if (pose === 'caminar') la = Math.sin(t * 8) * 0.38;
  const pierna = (hx, a) => {
    const kx = hx + Math.sin(a) * k.L * 0.5 + (a > 0 ? 8 : 0), ky = hipY + k.L * 0.5;
    const fx = hx + Math.sin(a) * k.L * 0.9, fy = -Math.max(0, -Math.sin(a)) * 26;
    miembro(c, [[hx, hipY], [kx, ky], [fx, fy - 12]], P.adulto ? 30 : 28, P.pant);
    cel(c, elip(fx + 8, fy - 8, 19, 11), P.zapa, 3, 3, 3.5);
  };
  pierna(-15, la); pierna(15, -la);
  // brazo de atrás
  const W = k.W;
  const sh = [[-W + 2, shY + 14], [W - 2, shY + 14]];
  const brazos = poseBrazos(pose, t, W, shY, k);
  const manga = P.guardapolvo || P.campera || P.remera;
  const brazo = (s, b) => {
    miembro(c, [s, b.codo], 24, manga);
    miembro(c, [b.codo, b.mano], 20, P.piel);
    cel(c, elip(b.mano[0], b.mano[1], 11, 11), P.piel, 2, 2, 3.5);
  };
  brazo(sh[0], brazos.atras);
  // torso
  const torso = (c2) => {
    c2.moveTo(-W, shY + 8); c2.quadraticCurveTo(-W - 3, hipY - 30, -W + 6, hipY + 4);
    c2.lineTo(W - 6, hipY + 4); c2.quadraticCurveTo(W + 3, hipY - 30, W, shY + 8);
    c2.quadraticCurveTo(0, shY - 6 + resp * 0.3, -W, shY + 8);
  };
  if (P.guardapolvo) {
    cel(c, (c2) => { c2.moveTo(-W - 4, shY + 6); c2.lineTo(-W - 14, hipY + 70); c2.lineTo(W + 14, hipY + 70); c2.lineTo(W + 4, shY + 6); c2.quadraticCurveTo(0, shY - 8, -W - 4, shY + 6); }, P.guardapolvo, 8, 4);
    plano(c, poli([[-12, shY + 2], [12, shY + 2], [16, hipY + 4], [-16, hipY + 4]]), P.remera, 3);
    plano(c, poli([[-12, shY + 2], [0, shY + 30], [12, shY + 2]]), P.guardapolvo, 3);
    c.fillStyle = '#4a7ad0'; c.fillRect(W - 22, shY + 40, 10, 16);
  } else {
    cel(c, torso, P.remera, 8, 5);
    if (P.raya) {
      c.save(); c.beginPath(); torso(c); c.clip();
      c.fillStyle = P.raya; c.fillRect(-W - 5, shY + 34, W * 2 + 10, 13);
      c.restore(); c.beginPath(); torso(c); trazo(c, 4); c.stroke();
    }
    if (P.campera) {
      cel(c, (c2) => { c2.moveTo(-W - 2, shY + 6); c2.quadraticCurveTo(-W - 5, hipY - 30, -W + 4, hipY + 8); c2.lineTo(-10, hipY + 8); c2.lineTo(-6, shY + 4); c2.quadraticCurveTo(-W / 2, shY - 4, -W - 2, shY + 6); }, P.campera, 5, 4);
      cel(c, (c2) => { c2.moveTo(W + 2, shY + 6); c2.quadraticCurveTo(W + 5, hipY - 30, W - 4, hipY + 8); c2.lineTo(14, hipY + 8); c2.lineTo(10, shY + 4); c2.quadraticCurveTo(W / 2, shY - 4, W + 2, shY + 6); }, P.campera, 5, 4);
    }
    if (P.delantal) plano(c, (c2) => { c2.roundRect ? c2.roundRect(-W + 8, shY + 38, W * 2 - 16, k.T + 30, 8) : c2.rect(-W + 8, shY + 38, W * 2 - 16, k.T + 30); }, P.delantal, 3);
    if (o.mochila) { miembro(c, [[-W + 10, shY + 10], [-W + 6, hipY - 10]], 7, '#b0602a', 4); }
  }
  // cuello
  c.fillStyle = oscuro(P.piel, 0.85); c.fillRect(-9, shY - 14, 18, 20);
  // cabeza
  const headY = shY - 10 - k.R * 0.9 + resp * 0.4;
  c.save(); c.translate(o.mira ? 4 : 0, headY); c.rotate(o.inclina || 0);
  cabeza(c, P, o, k.R, t);
  c.restore();
  // brazo de adelante
  brazo(sh[1], brazos.adelante);
  if (o.sostiene) boleadora(c, brazos.adelante.mano[0] + 6, brazos.adelante.mano[1] - 4, 0.7, t, o.sostiene === 'abierta');
  c.restore();
}

function poseBrazos(pose, t, W, shY, k) {
  const L = k.T * 0.48;
  const d = (dx, dy) => [dx, shY + 14 + dy];
  switch (pose) {
    case 'puno': return { atras: { codo: d(-W - 14, L), mano: d(-W - 12, L * 1.9) }, adelante: { codo: d(W + 30, -10), mano: d(W + 14, -L * 1.05) } };
    case 'senala': return { atras: { codo: d(-W - 12, L), mano: d(-W - 10, L * 1.9) }, adelante: { codo: d(W + 38, 4), mano: d(W + 78, -2) } };
    case 'festeja': { const w = Math.sin(t * 9) * 8; return { atras: { codo: d(-W - 26, -18), mano: d(-W - 22 + w, -L * 1.25) }, adelante: { codo: d(W + 26, -18), mano: d(W + 22 - w, -L * 1.25) } }; }
    case 'saluda': { const w = Math.sin(t * 10) * 14; return { atras: { codo: d(-W - 12, L), mano: d(-W - 10, L * 1.9) }, adelante: { codo: d(W + 32, -6), mano: d(W + 40 + w, -L * 1.05) } }; }
    case 'tira': return { atras: { codo: d(-W - 30, 10), mano: d(-W - 50, -10) }, adelante: { codo: d(W + 40, -6), mano: d(W + 82, -24) } };
    case 'cruzados': return { atras: { codo: d(-W - 6, L * 0.8), mano: d(W - 10, L * 0.75) }, adelante: { codo: d(W + 6, L * 0.8), mano: d(-W + 14, L * 0.7) } };
    case 'cabeza': return { atras: { codo: d(-W - 22, -20), mano: d(-W + 4, -L * 1.25) }, adelante: { codo: d(W + 22, -20), mano: d(W - 4, -L * 1.25) } };
    case 'sostener': return { atras: { codo: d(-W - 12, L), mano: d(-W - 8, L * 1.9) }, adelante: { codo: d(W + 18, L * 0.7), mano: d(W + 40, L * 0.65) } };
    case 'correr': { const a = Math.sin(t * 13) * 0.9; return { atras: { codo: d(-W - 8 - a * 20, L * 0.8), mano: d(-W + 6 - a * 38, L * 1.3) }, adelante: { codo: d(W + 8 + a * 20, L * 0.8), mano: d(W - 6 + a * 38, L * 1.3) } }; }
    case 'caminar': { const a = Math.sin(t * 8) * 0.5; return { atras: { codo: d(-W - 10 - a * 12, L), mano: d(-W - 6 - a * 22, L * 1.85) }, adelante: { codo: d(W + 10 + a * 12, L), mano: d(W + 6 + a * 22, L * 1.85) } }; }
    default: { const r = Math.sin(t * 2.3) * 2; return { atras: { codo: d(-W - 12, L), mano: d(-W - 10, L * 1.9 + r) }, adelante: { codo: d(W + 12, L), mano: d(W + 10, L * 1.9 + r) } }; }
  }
}

function cabeza(c, P, o, R, t) {
  const expr = o.expr || 'normal';
  const pest = (Math.sin(t * 0.9 + (o.semilla || 0)) > 0.985) || o.ojos === 'cerrado';
  // pelo de atrás
  if (P.peinado === 'largo') cel(c, (c2) => { c2.moveTo(-R * 1.1, -R * 0.2); c2.bezierCurveTo(-R * 1.4, R * 1.4, -R * 1.1, R * 2.3, -R * 0.3, R * 2.4); c2.lineTo(R * 0.6, R * 2.2); c2.bezierCurveTo(R * 1.2, R * 1.8, R * 1.3, R * 0.6, R * 1.1, -R * 0.2); c2.bezierCurveTo(R * 1.1, -R * 1.3, -R * 1.1, -R * 1.3, -R * 1.1, -R * 0.2); }, P.pelo, 8, 6);
  else if (P.peinado === 'cola') { cel(c, elip(-R * 0.95, -R * 0.35, R * 0.45, R * 0.4), P.pelo, 4, 4); cel(c, (c2) => { c2.moveTo(-R * 1.1, -R * 0.3); c2.quadraticCurveTo(-R * 1.8, R * 0.6, -R * 1.2, R * 1.4); c2.quadraticCurveTo(-R * 0.9, R * 0.6, -R * 0.7, -R * 0.1); }, P.pelo, 4, 4); cel(c, elip(0, -R * 0.15, R * 1.08, R * 1.04), P.pelo, 6, 5); }
  else cel(c, elip(0, -R * 0.12, R * 1.07, R * 1.05), P.pelo, 6, 5);
  // orejas
  cel(c, elip(-R * 0.98, R * 0.1, R * 0.17, R * 0.24), P.piel, 2, 2, 3.5);
  cel(c, elip(R * 0.98, R * 0.1, R * 0.17, R * 0.24), P.piel, 2, 2, 3.5);
  // cara
  const cara = (c2) => { c2.moveTo(-R, -R * 0.15); c2.bezierCurveTo(-R, R * 0.55, -R * 0.45, R * 0.97, 0, R * 1.02); c2.bezierCurveTo(R * 0.45, R * 0.97, R, R * 0.55, R, -R * 0.15); c2.bezierCurveTo(R, -R * 1.1, -R, -R * 1.1, -R, -R * 0.15); };
  cel(c, cara, P.piel, 6, 3, 4, 0.9);
  c._piel = P.piel;
  // rubor
  c.fillStyle = 'rgba(255,110,120,0.28)';
  c.beginPath(); c.ellipse(-R * 0.55, R * 0.45, R * 0.2, R * 0.11, 0, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(R * 0.62, R * 0.45, R * 0.2, R * 0.11, 0, 0, TAU); c.fill();
  // ojos
  const sx = R * 0.06;
  const ex = R * 0.4, ey = R * 0.12, erx = R * (P.adulto ? 0.17 : 0.21), ery = R * (P.adulto ? 0.23 : 0.29);
  let est = pest ? 'cerrado' : ({ feliz: 'feliz', risa: 'feliz', sorpresa: 'sorpresa', decidido: 'decidido', enojado: 'enojado', llanto: 'llanto', dormido: 'cerrado' }[expr] || 'normal');
  if (expr === 'feliz' && (o.boca || 0) < 0.05 && !pest) est = 'normal';
  ojo(c, -ex + sx, ey, erx, ery, P.ojos, est, o.mirar || 0);
  ojo(c, ex + sx, ey, erx, ery, P.ojos, est, o.mirar || 0);
  // cejas
  const ceja = { normal: 0, feliz: -0.05, risa: -0.08, sorpresa: -0.25, decidido: 0.32, enojado: 0.42, triste: -0.32, llanto: -0.3, dormido: 0 }[expr] || 0;
  c.strokeStyle = oscuro(P.pelo, 0.7); c.lineWidth = 5; c.lineCap = 'round';
  for (const s of [-1, 1]) {
    const cx = s * ex + sx, cy = ey - ery * 1.6 - (expr === 'sorpresa' ? 7 : 0);
    c.beginPath(); c.moveTo(cx - s * erx * 0.85, cy + ceja * 11); c.quadraticCurveTo(cx, cy - 3, cx + s * erx * 1.05, cy - ceja * 4);
    c.stroke();
  }
  // nariz
  c.beginPath(); c.moveTo(sx + R * 0.05, R * 0.38); c.lineTo(sx + R * 0.1, R * 0.5); c.lineTo(sx + R * 0.02, R * 0.52);
  c.strokeStyle = oscuro(P.piel, 0.7); c.lineWidth = 3; c.stroke();
  // boca
  boca(c, sx + R * 0.02, R * 0.72, R, expr, o.boca || 0);
  if (P.bigote) plano(c, (c2) => { c2.moveTo(sx - R * 0.35, R * 0.62); c2.quadraticCurveTo(sx, R * 0.45, sx + R * 0.38, R * 0.62); c2.quadraticCurveTo(sx, R * 0.6, sx - R * 0.35, R * 0.62); }, P.bigote, 3);
  // pelo de adelante / gorra
  if (P.peinado === 'puntas') {
    plano(c, poli([[-R * 1.02, -R * 0.15], [-R * 0.85, R * 0.25], [-R * 0.7, -R * 0.2], [-R * 0.5, R * 0.05], [-R * 0.3, -R * 0.3], [-R * 0.05, 0], [R * 0.15, -R * 0.32], [R * 0.4, -R * 0.02], [R * 0.55, -R * 0.3], [R * 0.8, R * 0.18], [R * 1.02, -R * 0.15], [R, -R * 0.6], [-R, -R * 0.6]]), P.pelo, 3.5);
    if (P.gorra) gorra(c, R, P.gorra);
  } else if (P.peinado === 'erizo') {
    cel(c, poli([[-R * 1.05, -R * 0.05], [-R * 1.35, -R * 0.55], [-R * 0.95, -R * 0.7], [-R * 1.2, -R * 1.25], [-R * 0.55, -R * 1.0], [-R * 0.45, -R * 1.6], [-R * 0.05, -R * 1.1], [R * 0.25, -R * 1.65], [R * 0.45, -R * 1.05], [R * 1.0, -R * 1.4], [R * 0.95, -R * 0.75], [R * 1.4, -R * 0.65], [R * 1.05, -R * 0.1], [R * 0.75, R * 0.05], [R * 0.55, -R * 0.35], [R * 0.25, -R * 0.05], [0, -R * 0.4], [-R * 0.3, -R * 0.05], [-R * 0.55, -R * 0.4], [-R * 0.8, R * 0.1]]), P.pelo, 8, 6, 3.5);
  } else if (P.peinado === 'largo') {
    cel(c, (c2) => { c2.moveTo(-R * 1.08, R * 0.5); c2.bezierCurveTo(-R * 1.25, -R * 0.6, -R * 0.6, -R * 1.25, R * 0.2, -R * 1.12); c2.bezierCurveTo(R * 0.9, -R * 1.0, R * 1.2, -R * 0.4, R * 1.1, R * 0.4); c2.quadraticCurveTo(R * 0.85, -R * 0.35, R * 0.1, -R * 0.45); c2.quadraticCurveTo(-R * 0.55, -R * 0.2, -R * 0.75, R * 0.15); c2.quadraticCurveTo(-R * 0.85, R * 0.3, -R * 1.08, R * 0.5); }, P.pelo, 6, 5, 3.5);
  } else if (P.peinado === 'cola') {
    cel(c, (c2) => { c2.moveTo(-R * 1.05, R * 0.2); c2.bezierCurveTo(-R * 1.15, -R * 0.9, R * 0.9, -R * 1.25, R * 1.08, R * 0.1); c2.quadraticCurveTo(R * 0.7, -R * 0.5, R * 0.05, -R * 0.42); c2.quadraticCurveTo(-R * 0.6, -R * 0.4, -R * 1.05, R * 0.2); }, P.pelo, 6, 5, 3.5);
  } else {
    cel(c, (c2) => { c2.moveTo(-R * 1.03, R * 0.0); c2.bezierCurveTo(-R * 1.1, -R * 1.0, R * 1.1, -R * 1.0, R * 1.03, R * 0.0); c2.quadraticCurveTo(R * 0.5, -R * 0.55, -R * 1.03, R * 0.0); }, P.pelo, 5, 4, 3.5);
    if (P.boina) cel(c, elip(R * 0.05, -R * 0.82, R * 1.08, R * 0.36, -0.08), P.boina, 6, 4);
  }
  if (P.anteojos) {
    c.strokeStyle = '#4a2a1a'; c.lineWidth = 3.5;
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * ex + sx, ey, erx * 1.45, ery * 1.15, 0, 0, TAU); c.stroke(); }
    c.beginPath(); c.moveTo(-ex + sx + erx * 1.45, ey - 3); c.lineTo(ex + sx - erx * 1.45, ey - 3); c.stroke();
  }
}
function gorra(c, R, col) {
  cel(c, (c2) => { c2.moveTo(-R * 1.06, -R * 0.28); c2.bezierCurveTo(-R * 1.12, -R * 1.3, R * 1.12, -R * 1.3, R * 1.06, -R * 0.28); c2.quadraticCurveTo(0, -R * 0.45, -R * 1.06, -R * 0.28); }, col, 8, 6);
  cel(c, (c2) => { c2.moveTo(-R * 0.2, -R * 0.34); c2.quadraticCurveTo(R * 0.9, -R * 0.52, R * 1.55, -R * 0.2); c2.quadraticCurveTo(R * 1.1, -R * 0.02, -R * 0.1, -R * 0.2); c2.closePath(); }, oscuro(col, 0.88), 3, 3);
  // sol de mayo
  const sx = R * 0.12, sy = -R * 0.78;
  c.fillStyle = '#ffd23a'; c.strokeStyle = '#d08a10'; c.lineWidth = 2;
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.beginPath(); c.moveTo(sx + Math.cos(a) * R * 0.1, sy + Math.sin(a) * R * 0.1); c.lineTo(sx + Math.cos(a) * R * 0.2, sy + Math.sin(a) * R * 0.2); c.stroke(); }
  c.beginPath(); c.arc(sx, sy, R * 0.11, 0, TAU); c.fill(); c.stroke();
}
function boca(c, x, y, R, expr, ab) {
  c.save(); c.translate(x, y);
  const w = R * 0.2;
  if (expr === 'sorpresa') { plano(c, elip(0, 2, w * 0.55, w * (0.6 + ab * 0.4)), '#7a2232', 3); c.restore(); return; }
  if (ab > 0.08 || expr === 'grito' || expr === 'risa') {
    const a = Math.max(ab, expr === 'grito' ? 1 : expr === 'risa' ? 0.7 : 0);
    const ww = w * (expr === 'feliz' || expr === 'risa' ? 1.25 : 0.95), h = R * 0.1 + a * R * 0.2;
    plano(c, (c2) => { c2.moveTo(-ww, 0); c2.quadraticCurveTo(0, h * 2, ww, 0); c2.quadraticCurveTo(0, h * 0.15, -ww, 0); }, '#7a2232', 3);
    c.fillStyle = '#ff8a9a'; c.beginPath(); c.ellipse(0, h * 0.75, ww * 0.45, h * 0.3, 0, 0, TAU); c.fill();
    c.restore(); return;
  }
  c.beginPath();
  if (expr === 'triste' || expr === 'llanto') { c.moveTo(-w * 0.7, w * 0.25); c.quadraticCurveTo(0, -w * 0.3, w * 0.7, w * 0.25); }
  else if (expr === 'feliz') { c.moveTo(-w, -2); c.quadraticCurveTo(0, w * 0.8, w, -2); }
  else if (expr === 'decidido' || expr === 'enojado') { c.moveTo(-w * 0.6, 0); c.lineTo(w * 0.6, -1); }
  else { c.moveTo(-w * 0.55, 0); c.quadraticCurveTo(0, w * 0.35, w * 0.55, 0); }
  trazo(c, 4); c.stroke();
  c.restore();
}

// ---------- boleadora (la "pokebola" criolla) ----------
function boleadora(c, x, y, s = 1, t = 0, abierta = false) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.strokeStyle = '#7a5530'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-26, 18 + Math.sin(t * 6) * 4, -40, 36); c.stroke();
  cel(c, elip(-42, 38, 8, 8), '#8a5a2a', 2, 2, 3);
  if (abierta) {
    cel(c, (c2) => { c2.arc(0, -6, 24, Math.PI, TAU); c2.closePath(); }, '#c84a2a', 4, 3);
    cel(c, (c2) => { c2.arc(0, 8, 24, 0, Math.PI); c2.closePath(); }, '#9a6a3a', 4, 3);
    c.fillStyle = 'rgba(255,240,170,0.9)'; c.beginPath(); c.ellipse(0, 1, 26, 8, 0, 0, TAU); c.fill();
  } else {
    cel(c, elip(0, 0, 24, 24), '#a06a38', 6, 5);
    c.save(); c.beginPath(); c.arc(0, 0, 24, 0, TAU); c.clip();
    c.fillStyle = '#d0452a'; c.fillRect(-26, -26, 52, 20);
    c.fillStyle = '#f4e8c8'; c.fillRect(-26, -6, 52, 7);
    c.restore();
    c.beginPath(); c.arc(0, 0, 24, 0, TAU); trazo(c, 4); c.stroke();
    plano(c, elip(0, -2, 7, 7), '#f4e8c8', 3);
    c.strokeStyle = 'rgba(80,50,20,0.6)'; c.lineWidth = 1.5;
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 9, 3); c.lineTo(i * 9 + 3, 22 - Math.abs(i) * 3); c.stroke(); }
    brilloEsp(c, -9, -12, 6);
  }
  c.restore();
}

// ===== CRIATURAS =====
function llama(c, x, y, r, t, intensa = 1) {
  const f = (k) => 1 + Math.sin(t * 18 + k) * 0.12;
  const capa = (rr, col, k) => {
    c.fillStyle = col; c.beginPath();
    c.moveTo(x - rr * 0.65, y);
    c.quadraticCurveTo(x - rr * 0.8, y - rr * 1.0 * f(k), x + Math.sin(t * 9 + k) * rr * 0.3, y - rr * 2.0 * f(k + 1) * intensa);
    c.quadraticCurveTo(x + rr * 0.8, y - rr * 1.0 * f(k + 2), x + rr * 0.65, y);
    c.arc(x, y, rr * 0.65, 0, Math.PI); c.fill();
  };
  c.save(); c.globalCompositeOperation = 'source-over';
  capa(r * 1.2, '#e8321e', 0); capa(r * 0.92, '#ff8a1e', 1.5); capa(r * 0.6, '#ffe04a', 3);
  c.restore();
}
function ojosCriatura(c, pts, rx, ry, iris, st) {
  const est = st.ojos || (Math.sin(st.t * 0.8 + 1.7) > 0.986 ? 'cerrado' : 'normal');
  for (const [x, y, k] of pts) ojo(c, x, y, rx * (k || 1), ry * (k || 1), iris, est, 0.6);
}
function bocaCriatura(c, x, y, w, st, dientes = false) {
  const ab = st.boca || 0;
  if (ab > 0.1) {
    plano(c, (c2) => { c2.moveTo(x - w, y); c2.quadraticCurveTo(x, y + w * (0.6 + ab), x + w, y); c2.quadraticCurveTo(x, y + 3, x - w, y); }, '#7a2232', 3);
    if (dientes) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - w * 0.6, y + 1); c.lineTo(x - w * 0.45, y + 8); c.lineTo(x - w * 0.3, y + 1); c.fill(); }
  } else { c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y + w * 0.55, x + w, y - 2); trazo(c, 3.5); c.stroke(); }
}

// --- Flamartija → Dracobrasa → Ignidraxx ---
function dibLagartija(c, st, e) {
  const t = st.t, sc = [1, 1.3, 1.75][e];
  const col = ['#ff8a2c', '#f2632a', '#cf3a20'][e], vientre = '#ffe2a6';
  c.save(); c.scale(sc, sc);
  sombraPiso(c, 0, 0, 62);
  const r = Math.sin(t * 3) * 1.5;
  if (e >= 1) { // alas
    const ab = Math.sin(t * (st.vuela ? 10 : 2)) * (st.vuela ? 0.5 : 0.08);
    c.save(); c.translate(-8, -64 + r); c.rotate(-0.4 + ab);
    cel(c, poli([[0, 0], [-30, -70 * (e === 2 ? 1.4 : 1)], [-10, -50], [-55, -48 * (e === 2 ? 1.4 : 1)], [-20, -28], [-50, -8], [-6, 6]]), e === 2 ? '#7a1a10' : '#b8401c', 4, 4);
    c.restore();
  }
  const tip = { x: -96, y: -92 + Math.sin(t * 2.2) * 5 };
  cel(c, (c2) => { c2.moveTo(-26, -50 + r); c2.quadraticCurveTo(-74, -42, tip.x, tip.y); c2.quadraticCurveTo(-62, -14, -22, -18); c2.closePath(); }, col, 5, 5);
  llama(c, tip.x, tip.y - 2, 16 + e * 4, t, st.llamaFuerte || 1);
  cel(c, elip(-24, -12, 14, 12), oscuro(col, 0.9), 3, 3);
  cel(c, elip(-6, -9, 13, 11), oscuro(col, 0.9), 3, 3);
  cel(c, elip(0, -40 + r, 46, 31), col, 8, 7);
  c.save(); c.beginPath(); c.ellipse(0, -40 + r, 46, 31, 0, 0, TAU); c.clip();
  c.fillStyle = vientre; c.beginPath(); c.ellipse(14, -24 + r, 30, 18, -0.1, 0, TAU); c.fill(); c.restore();
  c.beginPath(); c.ellipse(0, -40 + r, 46, 31, 0, 0, TAU); trazo(c, 4); c.stroke();
  for (const [sx, sy] of [[-30, -60], [-12, -70], [8, -70]]) plano(c, poli([[sx - 8, sy + 6 + r], [sx, sy - 10 + r], [sx + 8, sy + 6 + r]]), '#ffd23a', 3);
  cel(c, elip(26, -12, 13, 12), oscuro(col, 0.92), 3, 3);
  cel(c, elip(40, -14, 12, 11), oscuro(col, 0.92), 3, 3);
  // cabeza
  const hx = 46, hy = -82 + r;
  if (e >= 1) { plano(c, poli([[hx - 18, hy - 22], [hx - 30, hy - 52 - e * 8], [hx - 6, hy - 28]]), '#3b2b2b', 3.5); plano(c, poli([[hx + 2, hy - 30], [hx + 4, hy - 60 - e * 8], [hx + 18, hy - 28]]), '#3b2b2b', 3.5); }
  cel(c, (c2) => { c2.ellipse(hx, hy, 36, 33, 0, 0, TAU); }, col, 6, 6);
  cel(c, elip(hx + 30, hy + 10, 22, 16, 0.1), col, 4, 4);
  c.fillStyle = vientre; c.beginPath(); c.ellipse(hx + 24, hy + 20, 20, 8, 0.1, 0, TAU); c.fill();
  ojosCriatura(c, [[hx - 6, hy - 6, 0.85], [hx + 18, hy - 5, 1]], 11, 14, e === 2 ? '#ffc020' : '#3a2410', st);
  c.fillStyle = OL; c.beginPath(); c.arc(hx + 46, hy + 4, 2.5, 0, TAU); c.fill();
  bocaCriatura(c, hx + 32, hy + 16, 14, st, e >= 1);
  c.fillStyle = 'rgba(255,90,90,0.3)'; c.beginPath(); c.ellipse(hx + 6, hy + 14, 8, 4, 0, 0, TAU); c.fill();
  c.restore();
}

// --- Ajolodo → Branquiotox → Iberáxolot ---
function dibAjolote(c, st, e) {
  const t = st.t, sc = [1, 1.3, 1.7][e];
  const col = ['#8fcaff', '#4c7fd6', '#6a4cba'][e], panza = ['#d8eeff', '#b6d0ff', '#c8b8f0'][e], agal = ['#ff8ab4', '#c66aff', '#ff5ad2'][e];
  c.save(); c.scale(sc, sc);
  sombraPiso(c, 0, 0, 66);
  const r = Math.sin(t * 2.6) * 1.5, ola = Math.sin(t * 4) * 6;
  cel(c, (c2) => { c2.moveTo(-28, -46 + r); c2.quadraticCurveTo(-80, -70 + ola, -116, -46 + ola); c2.quadraticCurveTo(-80, -10, -30, -22 + r); c2.closePath(); }, claro(col, 0.25), 4, 4);
  cel(c, elip(-22, -10, 12, 9), col, 3, 3); cel(c, elip(30, -10, 12, 9), col, 3, 3);
  cel(c, elip(0, -36 + r, 50, 27), col, 8, 6);
  c.save(); c.beginPath(); c.ellipse(0, -36 + r, 50, 27, 0, 0, TAU); c.clip();
  c.fillStyle = panza; c.beginPath(); c.ellipse(10, -18 + r, 36, 14, 0, 0, TAU); c.fill();
  if (e >= 1) { c.fillStyle = e === 1 ? '#a64ad8' : '#3ad0a0'; for (const [sx, sy] of [[-30, -48], [-10, -54], [14, -50], [-20, -36]]) { c.beginPath(); c.arc(sx, sy + r, 5, 0, TAU); c.fill(); } }
  c.restore();
  c.beginPath(); c.ellipse(0, -36 + r, 50, 27, 0, 0, TAU); trazo(c, 4); c.stroke();
  cel(c, elip(-12, -8, 11, 9), col, 3, 3); cel(c, elip(40, -8, 11, 9), col, 3, 3);
  const hx = 48, hy = -64 + r;
  const agalla = (x, y, a, l) => {
    c.save(); c.translate(x, y); c.rotate(a + Math.sin(t * 3 + x) * 0.08);
    miembro(c, [[0, 0], [0, -l]], 7, agal, 6);
    for (let i = 1; i <= 3; i++) { plano(c, elip(-6, -l * i / 3.4, 6, 4, -0.5), agal, 2.5); plano(c, elip(6, -l * i / 3.4, 6, 4, 0.5), agal, 2.5); }
    c.restore();
  };
  const L = 26 + e * 8;
  agalla(hx - 26, hy - 14, -1.0, L); agalla(hx - 30, hy - 2, -1.5, L * 0.9); agalla(hx - 26, hy + 10, -2.0, L * 0.8);
  cel(c, elip(hx, hy, 42, 33), col, 7, 6);
  c.save(); c.beginPath(); c.ellipse(hx, hy, 42, 33, 0, 0, TAU); c.clip(); c.fillStyle = panza; c.beginPath(); c.ellipse(hx + 6, hy + 26, 32, 14, 0, 0, TAU); c.fill(); c.restore();
  c.beginPath(); c.ellipse(hx, hy, 42, 33, 0, 0, TAU); trazo(c, 4); c.stroke();
  agalla(hx + 22, hy - 26, 0.6, L); agalla(hx + 32, hy - 16, 1.0, L * 0.9); agalla(hx + 36, hy - 2, 1.5, L * 0.8);
  if (e === 2) { plano(c, poli([[hx - 14, hy - 30], [hx - 8, hy - 52], [hx, hy - 34], [hx + 8, hy - 56], [hx + 14, hy - 32]]), '#ffd23a', 3); }
  ojosCriatura(c, [[hx - 12, hy - 4, 0.85], [hx + 16, hy - 4, 1]], 9, 11, e === 2 ? '#ff60c0' : '#1a2a50', st);
  bocaCriatura(c, hx + 2, hy + 14, 22, st);
  c.fillStyle = 'rgba(255,120,160,0.35)'; c.beginPath(); c.ellipse(hx - 22, hy + 10, 7, 4, 0, 0, TAU); c.ellipse(hx + 28, hy + 10, 7, 4, 0, 0, TAU); c.fill();
  c.restore();
}

// --- Hornerito → Arquineo → Arquitemplillo ---
function dibHornero(c, st, e) {
  const t = st.t, sc = [1, 1.3, 1.75][e];
  const col = '#bf6a36', espalda = '#8c4b25', panza = '#f3dcb8';
  c.save(); c.scale(sc, sc);
  sombraPiso(c, 0, 0, 40);
  const vuela = st.vuela, salto = vuela ? 40 + Math.sin(t * 3) * 8 : Math.abs(Math.sin(t * 5)) * (st.saltitos ? 10 : 0);
  c.translate(0, -salto);
  const r = Math.sin(t * 3) * 1.2;
  if (!vuela) { c.strokeStyle = '#6a4a3a'; c.lineWidth = 4; c.beginPath(); c.moveTo(-6, -20); c.lineTo(-8, salto > 0 ? -6 : 0); c.moveTo(8, -20); c.lineTo(10, salto > 0 ? -6 : 0); c.stroke(); }
  cel(c, poli([[-20, -48 + r], [-56, -84], [-46, -88], [-12, -58 + r]]), espalda, 3, 3);
  if (vuela) { const a = Math.sin(t * 14) * 0.7; c.save(); c.translate(-4, -54); c.rotate(-1.2 + a); cel(c, elip(-30, 0, 34, 13), espalda, 4, 3); c.restore(); }
  cel(c, elip(0, -44 + r, 32, 27, -0.2), col, 6, 6);
  c.save(); c.beginPath(); c.ellipse(0, -44 + r, 32, 27, -0.2, 0, TAU); c.clip(); c.fillStyle = panza; c.beginPath(); c.ellipse(12, -34 + r, 22, 20, 0, 0, TAU); c.fill(); c.restore();
  c.beginPath(); c.ellipse(0, -44 + r, 32, 27, -0.2, 0, TAU); trazo(c, 4); c.stroke();
  if (!vuela) cel(c, elip(-8, -48 + r, 21, 13, -0.3), espalda, 3, 3);
  else { const a = Math.sin(t * 14) * 0.7; c.save(); c.translate(0, -54); c.rotate(-1.0 - a); cel(c, elip(-30, 0, 36, 14), espalda, 4, 3); c.restore(); }
  if (e === 2) { // templo de barro en la espalda
    cel(c, (c2) => { c2.moveTo(-42, -60); c2.quadraticCurveTo(-40, -112, -8, -112); c2.quadraticCurveTo(22, -112, 24, -64); c2.closePath(); }, '#c88648', 6, 5);
    plano(c, (c2) => { c2.moveTo(-18, -64); c2.quadraticCurveTo(-18, -86, -6, -86); c2.quadraticCurveTo(6, -86, 6, -64); c2.closePath(); }, '#4a2a18', 3);
    c.strokeStyle = 'rgba(90,50,20,0.5)'; c.lineWidth = 2;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-36, -74 - i * 9); c.lineTo(20, -74 - i * 9); c.stroke(); }
  }
  const hx = 24, hy = -78 + r;
  cel(c, elip(hx, hy, 21, 20), col, 4, 4);
  if (e >= 1) { cel(c, (c2) => { c2.moveTo(hx - 22, hy - 2); c2.quadraticCurveTo(hx - 20, hy - 30, hx + 2, hy - 30); c2.quadraticCurveTo(hx + 22, hy - 28, hx + 20, hy - 4); c2.closePath(); }, '#c88648', 4, 3); }
  else { plano(c, poli([[hx - 8, hy - 18], [hx - 2, hy - 30], [hx + 4, hy - 18]]), espalda, 3); }
  plano(c, poli([[hx + 16, hy - 2], [hx + 44, hy + 3], [hx + 16, hy + 8]]), '#5a4636', 3);
  ojosCriatura(c, [[hx + 4, hy, 1]], 8, 10, '#3a2010', st);
  c.fillStyle = 'rgba(255,120,110,0.35)'; c.beginPath(); c.ellipse(hx + 2, hy + 12, 6, 3, 0, 0, TAU); c.fill();
  c.restore();
}

// --- Ramoa (el monito de planta) ---
function dibRamoa(c, st) {
  const t = st.t, col = '#6cbd4c', cara = '#f6d4aa';
  sombraPiso(c, 0, 0, 34);
  const r = Math.sin(t * 3) * 1.5;
  c.strokeStyle = OL; c.lineWidth = 11; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-18, -30); c.bezierCurveTo(-60, -20, -60, -80, -36, -84); c.stroke();
  c.strokeStyle = col; c.lineWidth = 6; c.stroke();
  plano(c, elip(-36, -92, 12, 7, -0.6), '#4a9a2a', 3);
  cel(c, elip(-10, -6, 10, 8), col, 2, 2); cel(c, elip(12, -6, 10, 8), col, 2, 2);
  cel(c, elip(0, -36 + r, 26, 28), col, 5, 5);
  plano(c, elip(4, -30 + r, 15, 16), claro(col, 0.5), 0);
  const hx = 4, hy = -80 + r;
  cel(c, elip(hx - 26, hy - 4, 11, 11), col, 2, 2); cel(c, elip(hx + 28, hy - 4, 11, 11), col, 2, 2);
  cel(c, elip(hx, hy, 27, 25), col, 5, 5);
  plano(c, elip(hx + 3, hy + 5, 19, 16), cara, 3);
  plano(c, (c2) => { c2.moveTo(hx, hy - 24); c2.quadraticCurveTo(hx + 6, hy - 46, hx + 22, hy - 44); c2.quadraticCurveTo(hx + 14, hy - 28, hx, hy - 24); }, '#4a9a2a', 3);
  ojosCriatura(c, [[hx - 6, hy + 1, 0.9], [hx + 12, hy + 1, 1]], 7, 9, '#2a5a1a', st);
  bocaCriatura(c, hx + 3, hy + 13, 7, st);
}

// --- Escarchín → Glaciar → Andespectro ---
function dibEspectro(c, st, e) {
  const t = st.t, sc = [0.9, 1.25, 1.7][e];
  const col = ['#eef6ff', '#bfe0ff', '#8ab8f0'][e];
  c.save(); c.scale(sc, sc);
  const flot = Math.sin(t * 2) * 6;
  c.fillStyle = 'rgba(120,180,255,0.18)'; c.beginPath(); c.ellipse(0, 0, 36, 8, 0, 0, TAU); c.fill();
  c.translate(0, -24 + flot);
  cel(c, (c2) => { c2.moveTo(-34, -40); c2.bezierCurveTo(-36, -110, 36, -110, 34, -40); c2.lineTo(34, 0); for (let i = 0; i < 4; i++) { const x0 = 34 - i * 17; c2.quadraticCurveTo(x0 - 8, 14 + Math.sin(t * 5 + i) * 5, x0 - 17, 0); } c2.closePath(); }, col, 6, 5);
  if (e >= 1) for (const [x, y, a] of [[-30, -64, -0.6], [30, -60, 0.6], [0, -98, 0]]) plano(c, poli([[x - 6, y + 6], [x + Math.sin(a) * 26, y - 24], [x + 6, y + 6]]), '#e0f4ff', 3);
  if (e === 2) cel(c, poli([[-40, -70], [-20, -118], [-6, -96], [8, -128], [24, -98], [40, -70]]), '#ffffff', 4, 3);
  plano(c, (c2) => { c2.moveTo(0, -112); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 - Math.PI / 2; c2.moveTo(0, -112); c2.lineTo(Math.cos(a) * 10, -112 + Math.sin(a) * 10); } }, '#9ad8ff', 3);
  ojosCriatura(c, [[-12, -58, 0.9], [12, -58, 1]], 9, 12, e === 2 ? '#40b8ff' : '#3060a0', st);
  bocaCriatura(c, 0, -36, 8, st);
  c.fillStyle = 'rgba(160,200,255,0.5)'; c.beginPath(); c.ellipse(-22, -42, 6, 3, 0, 0, TAU); c.ellipse(22, -42, 6, 3, 0, 0, TAU); c.fill();
  c.restore();
}

// --- Ombroto → Pampombú → Ombuastión ---
function dibOmbu(c, st, e) {
  const t = st.t, sc = [0.85, 1.25, 1.75][e];
  c.save(); c.scale(sc, sc);
  sombraPiso(c, 0, 0, 44);
  const r = Math.sin(t * 2.5) * 1.5;
  const tronco = e === 2 ? '#7a6a62' : '#8a5a36';
  cel(c, elip(-14, -6, 12, 8), tronco, 2, 2); cel(c, elip(14, -6, 12, 8), tronco, 2, 2);
  cel(c, (c2) => { c2.moveTo(-30, -6); c2.bezierCurveTo(-42, -60, -24, -88 + r, 0, -88 + r); c2.bezierCurveTo(24, -88 + r, 42, -60, 30, -6); c2.closePath(); }, tronco, 7, 5);
  if (e === 2) { c.fillStyle = '#b8c0c8'; c.fillRect(-26, -50, 52, 10); c.strokeStyle = OL; c.lineWidth = 3; c.strokeRect(-26, -50, 52, 10); }
  const copa = e === 0 ? [[-10, -98, 14, 9, -0.6], [12, -100, 14, 9, 0.6]] : [[-30, -100, 26, 20], [0, -116, 30, 22], [30, -100, 26, 20], [0, -96, 34, 18]];
  for (const [x, y, rx, ry, rot] of copa) cel(c, elip(x, y + r, rx, ry, rot || 0), '#4caa38', 4, 4);
  if (e === 2) { // molino
    c.save(); c.translate(0, -140 + r);
    c.strokeStyle = OL; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 24); c.stroke();
    c.rotate(t * 3);
    for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); plano(c, poli([[0, -3], [30, -7], [30, 5], [0, 3]]), '#d8dde2', 2.5); }
    plano(c, elip(0, 0, 5, 5), '#8a8a8a', 2.5);
    c.restore();
  }
  ojosCriatura(c, [[-10, -54 + r, 0.9], [12, -54 + r, 1]], 8, 10, '#2a4a1a', st);
  bocaCriatura(c, 1, -36 + r, 8, st);
  c.restore();
}

// --- Faeve → Duskfae ---
function dibHada(c, st, e) {
  const t = st.t, sc = [0.85, 1.3][e] || 1;
  const col = e ? '#5a3a8a' : '#ffb6e0', ala = e ? 'rgba(120,80,200,0.55)' : 'rgba(190,230,255,0.6)';
  c.save(); c.scale(sc, sc);
  const flot = Math.sin(t * 3) * 8;
  c.fillStyle = 'rgba(255,200,255,0.18)'; c.beginPath(); c.ellipse(0, 0, 26, 6, 0, 0, TAU); c.fill();
  c.translate(0, -50 + flot);
  const a = Math.sin(t * 16) * 0.25;
  for (const s of [-1, 1]) {
    c.save(); c.rotate(s * (0.3 + a));
    c.fillStyle = ala; c.strokeStyle = OL; c.lineWidth = 3;
    c.beginPath(); c.ellipse(s * 26, -26, 22, 34, s * 0.5, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(s * 22, 10, 14, 20, s * -0.4, 0, TAU); c.fill(); c.stroke();
    c.restore();
  }
  cel(c, elip(0, 8, 14, 18), col, 3, 3);
  cel(c, elip(0, -24, 24, 22), e ? '#e8c8f8' : '#ffe6f2', 4, 4);
  plano(c, (c2) => { c2.moveTo(-24, -26); c2.bezierCurveTo(-28, -56, 28, -56, 24, -26); c2.quadraticCurveTo(10, -38, -24, -26); }, e ? '#2a1a4a' : '#ff7ac0', 3);
  for (const s of [-1, 1]) { c.strokeStyle = OL; c.lineWidth = 2.5; c.beginPath(); c.moveTo(s * 6, -44); c.quadraticCurveTo(s * 14, -64, s * 20, -62); c.stroke(); plano(c, elip(s * 20, -62, 4, 4), e ? '#ffe070' : '#fff6a0', 2); }
  if (e) plano(c, (c2) => { c2.arc(0, -52, 9, 0.6, TAU - 0.6); c2.arc(5, -52, 7, TAU - 0.9, 0.9, true); }, '#ffe070', 2.5);
  ojosCriatura(c, [[-9, -22, 1], [9, -22, 1]], 7, 9, e ? '#c040ff' : '#ff5aa0', st);
  bocaCriatura(c, 0, -10, 5, st);
  c.restore();
}

// --- Tero (pájaro del campo, decorado) ---
function dibTero(c, st) {
  const t = st.t;
  c.save();
  sombraPiso(c, 0, 0, 18);
  const p = Math.sin(t * 6) * 4;
  c.strokeStyle = '#e88aa0'; c.lineWidth = 3; c.beginPath(); c.moveTo(-4, -30); c.lineTo(-6 + p, 0); c.moveTo(4, -30); c.lineTo(6 - p, 0); c.stroke();
  cel(c, elip(0, -40, 22, 14, -0.15), '#b8b8c0', 3, 3, 3);
  plano(c, elip(4, -34, 12, 8), '#ffffff', 0);
  plano(c, elip(10, -46, 7, 9), '#202028', 0);
  cel(c, elip(14, -58, 10, 9), '#b8b8c0', 2, 2, 3);
  plano(c, poli([[22, -58], [34, -56], [22, -54]]), '#e05050', 2);
  c.fillStyle = '#e02020'; c.beginPath(); c.arc(16, -60, 2.5, 0, TAU); c.fill();
  c.strokeStyle = '#202028'; c.lineWidth = 2; c.beginPath(); c.moveTo(10, -66); c.quadraticCurveTo(0, -74, -6, -70); c.stroke();
  c.restore();
}

const ESPECIES_SERIE = {
  flamartija: { f: dibLagartija, e: 0, nombre: 'Flamartija', grito: '¡Flama-flama!', tono: 1.3, color: '#ff9a40' },
  dracobrasa: { f: dibLagartija, e: 1, nombre: 'Dracobrasa', grito: '¡Draaaco!', tono: 0.9, color: '#ff7040' },
  ignidraxx: { f: dibLagartija, e: 2, nombre: 'Ignidraxx', grito: '¡GRAAAAH!', tono: 0.6, color: '#ff5030' },
  ajolodo: { f: dibAjolote, e: 0, nombre: 'Ajolodo', grito: '¡Ajo-lo!', tono: 1.5, color: '#8fcaff' },
  branquiotox: { f: dibAjolote, e: 1, nombre: 'Branquiotox', grito: '¡Bran-quiii!', tono: 1.1, color: '#6a9aff' },
  iberaxolot: { f: dibAjolote, e: 2, nombre: 'Iberáxolot', grito: '¡Iberaaa!', tono: 0.8, color: '#a080ff' },
  hornerito: { f: dibHornero, e: 0, nombre: 'Hornerito', grito: '¡Pío-pío-hornero!', tono: 2, color: '#e09050' },
  arquineo: { f: dibHornero, e: 1, nombre: 'Arquineo', grito: '¡Arqui!', tono: 1.5, color: '#e09050' },
  arquitemplillo: { f: dibHornero, e: 2, nombre: 'Arquitemplillo', grito: '¡Arquitemplooo!', tono: 1.0, color: '#e0a060' },
  ramoa: { f: dibRamoa, e: 0, nombre: 'Ramoa', grito: '¡Ramo-ramo!', tono: 1.7, color: '#7cd060' },
  escarchin: { f: dibEspectro, e: 0, nombre: 'Escarchín', grito: '¡Escar-chiiin!', tono: 1.9, color: '#cfe8ff' },
  glaciar: { f: dibEspectro, e: 1, nombre: 'Glaciar', grito: '¡Glaaa!', tono: 1.2, color: '#a8d0ff' },
  andespectro: { f: dibEspectro, e: 2, nombre: 'Andespectro', grito: '¡Andeeees!', tono: 0.7, color: '#80b0ff' },
  ombroto: { f: dibOmbu, e: 0, nombre: 'Ombroto', grito: '¡Om-bro!', tono: 1.6, color: '#7cd060' },
  pampombu: { f: dibOmbu, e: 1, nombre: 'Pampombú', grito: '¡Pampooom!', tono: 1.0, color: '#7cd060' },
  ombuastion: { f: dibOmbu, e: 2, nombre: 'Ombuastión', grito: '¡OMBUUU!', tono: 0.65, color: '#a0d080' },
  faeve: { f: dibHada, e: 0, nombre: 'Faeve', grito: '¡Fae-fae!', tono: 2.1, color: '#ffa0d8' },
  duskfae: { f: dibHada, e: 1, nombre: 'Duskfae', grito: '¡Duuusk!', tono: 1.3, color: '#c080ff' },
  tero: { f: dibTero, e: 0, nombre: 'Tero', grito: '¡Teru-teru!', tono: 2, color: '#d0d0d0' },
};
function criatura(c, id, o) {
  const E = ESPECIES_SERIE[id];
  c.save(); c.translate(o.x, o.y); c.scale((o.flip ? -1 : 1) * o.s, o.s);
  if (o.brilloBlanco) c.filter = 'brightness(3) saturate(0)';
  E.f(c, { t: o.tiempo || 0, boca: o.boca || 0, ojos: o.ojos, vuela: o.vuela, saltitos: o.saltitos, llamaFuerte: o.llamaFuerte }, E.e);
  c.restore();
}

// ===== FONDOS =====
const CIELOS = {
  amanecer: ['#4a5aa8', '#f28a7a', '#ffd48a'],
  dia: ['#3f8ee8', '#7cc0f4', '#d6f0ff'],
  tarde: ['#5a4aa0', '#f07a5a', '#ffc070'],
  noche: ['#0a0c2a', '#1a2050', '#2c3a78'],
  drama: ['#2a1040', '#a0304a', '#ff9040'],
};
function cielo(c, hora, t, W = 1280, H = 720) {
  const k = CIELOS[hora] || CIELOS.dia;
  const g = c.createLinearGradient(0, 0, 0, H * 0.8);
  g.addColorStop(0, k[0]); g.addColorStop(0.55, k[1]); g.addColorStop(1, k[2]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (hora === 'noche') {
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 140; i++) { const x = (i * 937.3) % W, y = (i * 571.7) % (H * 0.65), tw = 0.5 + 0.5 * Math.sin(t * 2 + i); c.globalAlpha = 0.35 + tw * 0.6; c.fillRect(x, y, i % 9 === 0 ? 3 : 2, i % 9 === 0 ? 3 : 2); }
    c.globalAlpha = 1;
    // Cruz del Sur
    for (const [x, y, r] of [[980, 90, 4], [990, 190, 4.5], [940, 140, 3.5], [1035, 130, 3.5], [1005, 158, 2.5]]) { c.fillStyle = '#fffbe0'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 0.25; c.beginPath(); c.arc(x, y, r * 3, 0, TAU); c.fill(); c.globalAlpha = 1; }
    c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(220, 120, 40, 0, TAU); c.fill();
    c.fillStyle = CIELOS.noche[0]; c.beginPath(); c.arc(240, 108, 36, 0, TAU); c.fill();
  } else {
    const sy = hora === 'amanecer' ? 430 : hora === 'tarde' ? 380 : 110;
    const sx = hora === 'tarde' ? 1050 : hora === 'amanecer' ? 300 : 1000;
    const gs = c.createRadialGradient(sx, sy, 10, sx, sy, 180);
    gs.addColorStop(0, 'rgba(255,250,220,0.95)'); gs.addColorStop(0.25, 'rgba(255,240,180,0.6)'); gs.addColorStop(1, 'rgba(255,240,180,0)');
    c.fillStyle = gs; c.fillRect(sx - 200, sy - 200, 400, 400);
    c.fillStyle = '#fffbe8'; c.beginPath(); c.arc(sx, sy, 44, 0, TAU); c.fill();
    c.fillStyle = hora === 'dia' ? 'rgba(255,255,255,0.92)' : 'rgba(255,220,220,0.75)';
    for (let i = 0; i < 6; i++) {
      const x = ((i * 290 + t * (8 + i * 2)) % (W + 400)) - 200, y = 70 + (i * 53) % 170;
      nube(c, x, y, 0.7 + (i % 3) * 0.25);
    }
  }
}
function nube(c, x, y, s) { c.beginPath(); for (const [dx, dy, r] of [[0, 0, 36], [40, -14, 44], [86, 0, 34], [44, 10, 38]]) { c.moveTo(x + dx * s + r * s, y + dy * s); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); } c.fill(); }

function capa(c, cam, f, dibujar) { c.save(); c.translate((cam.x - 640) * (1 - f), (cam.y - 360) * (1 - f) * 0.5); dibujar(); c.restore(); }

function colinas(c, y, col, amp, seed, desde = -800, hasta = 2200) {
  c.fillStyle = col; c.beginPath(); c.moveTo(desde, 800);
  for (let x = desde; x <= hasta; x += 40) c.lineTo(x, y - amp * (0.5 + 0.5 * Math.sin(x * 0.004 + seed) * Math.cos(x * 0.0017 + seed * 2)));
  c.lineTo(hasta, 800); c.closePath(); c.fill();
}
function montanas(c, y, col, nieve, alto, seed, desde = -800, hasta = 2200) {
  c.fillStyle = col; c.beginPath(); c.moveTo(desde, 800);
  const pts = [];
  for (let x = desde, i = 0; x <= hasta; x += 90, i++) { const h = alto * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7 + seed))); pts.push([x, y - h]); pts.push([x + 45, y - h * 0.55]); }
  pts.forEach((p) => c.lineTo(p[0], p[1])); c.lineTo(hasta, 800); c.closePath(); c.fill();
  if (nieve) { c.fillStyle = nieve; for (let i = 0; i < pts.length; i += 2) { const [x, py] = pts[i]; const h = y - py; c.beginPath(); c.moveTo(x, py); c.lineTo(x - h * 0.22, py + h * 0.3); c.lineTo(x - h * 0.05, py + h * 0.22); c.lineTo(x + h * 0.1, py + h * 0.32); c.lineTo(x + h * 0.24, py + h * 0.26); c.closePath(); c.fill(); } }
}
function ombu(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  cel(c, (c2) => { c2.moveTo(-70, 0); c2.bezierCurveTo(-50, -40, -40, -120, -30, -170); c2.lineTo(40, -170); c2.bezierCurveTo(50, -120, 60, -40, 90, 0); c2.closePath(); }, '#7a5a3e', 12, 6);
  for (const [dx, dy, r] of [[-120, -200, 90], [0, -260, 120], [120, -200, 95], [-40, -170, 80], [70, -160, 75]]) cel(c, elip(dx, dy, r * 1.1, r * 0.8), '#3f8a3a', 14, 12);
  c.restore();
}
function casa(c, x, y, s, pared, techo, puerta, cartel) {
  c.save(); c.translate(x, y); c.scale(s, s);
  cel(c, poli([[-150, 0], [-150, -170], [150, -170], [150, 0]]), pared, 14, 0);
  cel(c, poli([[-175, -160], [0, -270], [175, -160]]), techo, 10, 8);
  c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 3;
  for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(-175 + i * 18, -160 - i * 11); c.lineTo(175 - i * 18, -160 - i * 11); c.stroke(); }
  cel(c, poli([[-30, 0], [-30, -105], [30, -105], [30, 0]]), puerta, 5, 0);
  plano(c, elip(18, -52, 4, 4), '#ffd23a', 2);
  for (const wx of [-100, 100]) { cel(c, poli([[wx - 30, -70], [wx - 30, -130], [wx + 30, -130], [wx + 30, -70]]), '#bfe6ff', 6, 6); c.strokeStyle = OL; c.lineWidth = 3; c.beginPath(); c.moveTo(wx, -70); c.lineTo(wx, -130); c.moveTo(wx - 30, -100); c.lineTo(wx + 30, -100); c.stroke(); }
  if (cartel) { plano(c, poli([[-90, -150], [90, -150], [90, -122], [-90, -122]]), '#fff8e0', 3); c.fillStyle = '#2a4a8a'; c.font = 'bold 18px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText(cartel, 0, -129); }
  c.restore();
}
function molino(c, x, y, t) {
  c.save(); c.translate(x, y);
  c.strokeStyle = '#5a5a62'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(-40, 0); c.lineTo(0, -230); c.lineTo(40, 0); c.moveTo(-28, -70); c.lineTo(28, -70); c.moveTo(-16, -140); c.lineTo(16, -140); c.stroke();
  c.translate(0, -235); c.rotate(t * 1.6);
  for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.fillStyle = '#d8dde2'; c.strokeStyle = OL; c.lineWidth = 2; c.beginPath(); c.moveTo(6, -3); c.lineTo(70, -10); c.lineTo(70, 6); c.lineTo(6, 3); c.closePath(); c.fill(); c.stroke(); }
  plano(c, elip(0, 0, 9, 9), '#8a3a2a', 3);
  c.restore();
}
function alambrado(c, y, desde, hasta) {
  c.strokeStyle = '#7a5a3a'; c.lineWidth = 8;
  for (let x = desde; x < hasta; x += 110) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 70); c.stroke(); }
  c.strokeStyle = 'rgba(80,80,90,0.7)'; c.lineWidth = 2;
  for (const dy of [20, 42, 62]) { c.beginPath(); c.moveTo(desde, y - dy); c.lineTo(hasta, y - dy); c.stroke(); }
}
function pasto(c, y, desde, hasta, col, t) {
  c.strokeStyle = col; c.lineWidth = 3;
  for (let x = desde; x < hasta; x += 17) {
    const h = 14 + (x * 7 % 13), v = Math.sin(t * 2 + x * 0.05) * 3;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + v, y - h * 0.6, x + v * 2, y - h); c.stroke();
  }
}

const FONDOS_DIB = {
  pueblo(c, cam, t, hora) {
    capa(c, cam, 0.25, () => { colinas(c, 450, hora === 'noche' ? '#1a2a4a' : '#8fb8c8', 50, 1); for (let x = -600; x < 2100; x += 140) { c.fillStyle = hora === 'noche' ? '#12203a' : '#5d8a6a'; c.beginPath(); c.ellipse(x, 440 - (x % 3) * 6, 30, 50, 0, 0, TAU); c.fill(); } });
    capa(c, cam, 0.5, () => { colinas(c, 480, hora === 'noche' ? '#1f3a2a' : '#8cc068', 30, 3); molino(c, 1500, 470, t); });
    capa(c, cam, 0.8, () => { ombu(c, -120, 520, 0.9); });
    const suelo = c.createLinearGradient(0, 470, 0, 720);
    suelo.addColorStop(0, hora === 'noche' ? '#2a4a2a' : '#7ec05a'); suelo.addColorStop(1, hora === 'noche' ? '#1a3020' : '#5a9a40');
    c.fillStyle = suelo; c.fillRect(-900, 500, 3200, 400);
    casa(c, 200, 520, 1, '#fbf3e4', '#c8533a', '#3f8a4a');
    casa(c, 1080, 520, 1.25, '#eef4ff', '#3e6ab8', '#5a6a7a', 'LABORATORIO CEIBO');
    casa(c, 640, 505, 0.6, '#f3e3c8', '#a8603a', '#6a4a2a');
    alambrado(c, 560, -900, 2300);
    c.fillStyle = '#c8a070'; c.beginPath(); c.moveTo(-900, 600); c.quadraticCurveTo(640, 570, 2300, 610); c.lineTo(2300, 680); c.quadraticCurveTo(640, 650, -900, 690); c.closePath(); c.fill();
    pasto(c, 720, -900, 2300, hora === 'noche' ? '#1a3a1a' : '#4c8a30', t);
  },
  cuarto(c, cam, t, hora) {
    c.fillStyle = '#f4e2c4'; c.fillRect(-400, -100, 2100, 700);
    c.fillStyle = '#e8d0a8'; for (let x = -400; x < 1700; x += 60) c.fillRect(x, -100, 26, 700);
    c.fillStyle = '#b07a4a'; c.fillRect(-400, 560, 2100, 300);
    c.strokeStyle = '#8a5a30'; c.lineWidth = 3; for (let x = -400; x < 1700; x += 90) { c.beginPath(); c.moveTo(x, 560); c.lineTo(x - 60, 800); c.stroke(); }
    // ventana
    c.save(); c.beginPath(); c.rect(760, 120, 300, 230); c.clip(); cielo(c, hora, t, 1280, 400); c.restore();
    c.strokeStyle = OL; c.lineWidth = 6; c.strokeRect(760, 120, 300, 230); c.fillStyle = '#ffffff'; c.fillRect(904, 120, 12, 230); c.fillRect(760, 229, 300, 12);
    c.fillStyle = '#ff9ab0'; c.fillRect(730, 108, 40, 260); c.fillRect(1050, 108, 40, 260);
    // póster
    c.save(); c.translate(260, 90); c.rotate(-0.04);
    plano(c, poli([[0, 0], [220, 0], [220, 290], [0, 290]]), '#ffe070', 4);
    c.save(); c.translate(110, 230); c.scale(0.9, 0.9); dibLagartija(c, { t: t * 0.3, boca: 0 }, 2); c.restore();
    c.fillStyle = '#c8321e'; c.font = 'bold 28px Bangers, Impact, sans-serif'; c.textAlign = 'center'; c.fillText('¡CAMPEÓN!', 110, 40);
    c.restore();
    // cama
    cel(c, poli([[-60, 560], [-60, 400], [-40, 400], [-40, 470], [500, 470], [500, 560]]), '#9a6a3a', 10, 6);
    cel(c, poli([[-40, 470], [-40, 440], [480, 440], [480, 470]]), '#ffffff', 6, 4);
    cel(c, (c2) => { c2.moveTo(80, 445); c2.quadraticCurveTo(300, 420, 500, 450); c2.lineTo(510, 530); c2.lineTo(70, 530); c2.closePath(); }, '#5aaef0', 10, 8);
    cel(c, elip(0, 430, 60, 26), '#ffffff', 6, 5);
    // mesita y despertador
    cel(c, poli([[540, 560], [540, 460], [660, 460], [660, 560]]), '#c8905a', 6, 4);
    cel(c, elip(600, 430, 26, 26), '#e84a3a', 3, 3); plano(c, elip(600, 430, 18, 18), '#ffffff', 3);
    c.strokeStyle = OL; c.lineWidth = 3; c.beginPath(); c.moveTo(600, 430); c.lineTo(600, 418); c.moveTo(600, 430); c.lineTo(610, 434); c.stroke();
  },
  cocina(c, cam, t, hora) {
    c.fillStyle = '#fff4dc'; c.fillRect(-400, -100, 2100, 700);
    c.fillStyle = '#cfe8f0'; for (let x = -400; x < 1700; x += 48) for (let y = 250; y < 560; y += 48) if (((x + y) / 48) % 2 === 0) c.fillRect(x, y, 48, 48);
    c.fillStyle = '#a8724a'; c.fillRect(-400, 560, 2100, 300);
    c.save(); c.beginPath(); c.rect(120, 100, 260, 180); c.clip(); cielo(c, hora, t, 1280, 400); c.restore();
    c.strokeStyle = OL; c.lineWidth = 6; c.strokeRect(120, 100, 260, 180);
    cel(c, poli([[1180, 560], [1180, 360], [1480, 360], [1480, 560]]), '#e8e8ee', 8, 4);
    for (const x of [1250, 1400]) { plano(c, poli([[x - 30, 360], [x - 30, 352], [x + 30, 352], [x + 30, 360]]), '#3a3a3a', 3); }
    cel(c, poli([[880, 300], [880, 120], [1120, 120], [1120, 300]]), '#d8a868', 8, 4);
    c.strokeStyle = OL; c.lineWidth = 3; c.beginPath(); c.moveTo(1000, 120); c.lineTo(1000, 300); c.stroke();
    plano(c, elip(985, 210, 5, 5), '#ffd23a', 2); plano(c, elip(1015, 210, 5, 5), '#ffd23a', 2);
    // mesa con mate
    cel(c, poli([[420, 470], [880, 470], [860, 490], [440, 490]]), '#c88a4a', 6, 4);
    c.fillStyle = '#9a6030'; c.fillRect(460, 490, 18, 80); c.fillRect(820, 490, 18, 80);
    cel(c, (c2) => { c2.moveTo(560, 470); c2.quadraticCurveTo(552, 430, 572, 420); c2.lineTo(598, 420); c2.quadraticCurveTo(616, 430, 608, 470); c2.closePath(); }, '#7a4a2a', 4, 3);
    c.strokeStyle = '#d0d0d8'; c.lineWidth = 5; c.beginPath(); c.moveTo(590, 426); c.lineTo(612, 396); c.stroke();
    cel(c, poli([[640, 470], [640, 380], [680, 380], [680, 470]]), '#3a6ab0', 4, 3);
    cel(c, elip(770, 465, 60, 10), '#ffffff', 3, 3);
    for (const dx of [-25, 5, 32]) cel(c, (c2) => { c2.moveTo(770 + dx - 18, 458); c2.quadraticCurveTo(770 + dx, 436, 770 + dx + 18, 458); c2.closePath(); }, '#e8a848', 3, 3);
    if (Math.sin(t) > -2) { c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 3; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(580 + i * 8, 410); c.quadraticCurveTo(570 + i * 8 + Math.sin(t * 2 + i) * 8, 380, 585 + i * 8, 350); c.stroke(); } }
  },
  lab(c, cam, t, hora, P) {
    c.fillStyle = '#e6eef6'; c.fillRect(-400, -100, 2100, 700);
    c.fillStyle = '#cad8e6'; c.fillRect(-400, 420, 2100, 140);
    c.fillStyle = '#dde3ea'; for (let x = -400; x < 1700; x += 80) for (let y = 560; y < 800; y += 60) c.fillRect(x + ((y / 60) % 2) * 40, y, 76, 56);
    c.fillStyle = '#b8c4d0'; c.fillRect(-400, 556, 2100, 6);
    for (const sx of [-80, 1020]) {
      cel(c, poli([[sx, 80], [sx + 260, 80], [sx + 260, 420], [sx, 420]]), '#b07a4a', 8, 4);
      for (let r = 0; r < 4; r++) { c.fillStyle = '#8a5a30'; c.fillRect(sx + 8, 160 + r * 80, 244, 8); for (let i = 0; i < 9; i++) { c.fillStyle = ['#d84a3a', '#3a7ad8', '#3aa85a', '#e8b030', '#8a4ad8'][(i + r) % 5]; c.fillRect(sx + 14 + i * 26, 106 + r * 80, 18, 54); } }
    }
    // pantalla con mapa
    cel(c, poli([[330, 90], [950, 90], [950, 400], [330, 400]]), '#26304a', 6, 4);
    c.fillStyle = '#0e2a4a'; c.fillRect(350, 108, 580, 274);
    mapaArgentina(c, 640, 245, 1.0, t);
    c.fillStyle = '#7cf0ff'; c.font = 'bold 18px Nunito, sans-serif'; c.textAlign = 'left'; c.fillText('REGISTRO DE CRIATURAS CRIOLLAS', 366, 132);
    // mesa con las boleadoras
    cel(c, poli([[440, 530], [840, 530], [860, 556], [420, 556]]), '#a87850', 6, 4);
    c.fillStyle = '#7a5030'; c.fillRect(450, 556, 18, 120); c.fillRect(812, 556, 18, 120);
    for (const [i, x] of [[0, 540], [1, 640], [2, 740]]) {
      plano(c, elip(x, 528, 44, 9), '#c0304a', 3);
      if (!P || P === 'mesa' || (P === 'una' && i === 0) || (P === 'dos' && i !== 1)) boleadora(c, x, 502, 0.78, t, false);
    }
    // helecho
    cel(c, poli([[1300, 560], [1310, 480], [1370, 480], [1380, 560]]), '#c8603a', 4, 3);
    for (let i = 0; i < 7; i++) { c.save(); c.translate(1340, 482); c.rotate(-1.4 + i * 0.47 + Math.sin(t + i) * 0.03); plano(c, elip(0, -60, 14, 60), '#4caa48', 3); c.restore(); }
  },
  patio(c, cam, t, hora) {
    FONDOS_DIB.pueblo(c, cam, t, hora);
  },
  duelo(c, cam, t, hora) {
    capa(c, cam, 0.4, () => { colinas(c, 470, '#8cc068', 40, 3); });
    capa(c, cam, 0.7, () => { casa(c, 640, 470, 1.4, '#eef4ff', '#3e6ab8', '#5a6a7a', 'LABORATORIO CEIBO'); });
    c.fillStyle = '#86c45e'; c.fillRect(-900, 470, 3200, 400);
    c.fillStyle = '#c8a878'; c.beginPath(); c.ellipse(640, 610, 620, 120, 0, 0, TAU); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.beginPath(); c.ellipse(640, 610, 560, 100, 0, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(640, 510); c.lineTo(640, 710); c.stroke();
    c.beginPath(); c.ellipse(640, 610, 80, 16, 0, 0, TAU); c.stroke();
    pasto(c, 720, -900, 2300, '#4c8a30', t);
  },
  techo(c, cam, t, hora) {
    capa(c, cam, 0.3, () => { colinas(c, 520, '#0e1a30', 30, 2); for (let i = 0; i < 18; i++) { c.fillStyle = 'rgba(255,220,120,0.9)'; c.fillRect(-200 + i * 97, 500 - (i % 4) * 8, 5, 5); } });
    cel(c, poli([[-600, 560], [400, 420], [1900, 560], [1900, 900], [-600, 900]]), '#a8432e', 0, 0, 4);
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 3;
    for (let i = 0; i < 10; i++) { c.beginPath(); c.moveTo(-600, 590 + i * 30); c.lineTo(1900, 590 + i * 30); c.stroke(); }
  },
  ruta(c, cam, t, hora) {
    capa(c, cam, 0.3, () => colinas(c, 430, '#a0c4cc', 30, 5));
    capa(c, cam, 0.6, () => { colinas(c, 460, '#9cc870', 20, 2); molino(c, 200, 450, t); });
    c.fillStyle = '#7ec05a'; c.fillRect(-900, 450, 3200, 400);
    c.fillStyle = '#c8a070'; c.beginPath(); c.moveTo(600, 452); c.lineTo(680, 452); c.lineTo(1300, 760); c.lineTo(-20, 760); c.closePath(); c.fill();
    c.strokeStyle = '#7a5a3a'; c.lineWidth = 6;
    for (let i = 0; i < 9; i++) { const k = i / 8; const y = 460 + k * k * 300, xl = 600 - k * k * 700, xr = 680 + k * k * 700; for (const x of [xl - 40, xr + 40]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 12 - k * 60); c.stroke(); } }
    c.save(); c.translate(1000, 560);
    c.fillStyle = '#5a5a62'; c.fillRect(-5, -150, 10, 150);
    plano(c, poli([[-90, -160], [90, -160], [110, -130], [90, -100], [-90, -100]]), '#2a8a4a', 4);
    c.fillStyle = '#ffffff'; c.font = 'bold 30px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('RUTA 1 →', 5, -120);
    c.restore();
    pasto(c, 720, -900, 2300, '#4c8a30', t);
  },
  negro(c) { c.fillStyle = '#000'; c.fillRect(-2000, -2000, 6000, 6000); },
};
FONDOS_DIB.paisaje = function (c, cam, t, hora, P) {
  const p = PAISAJES[P] || PAISAJES.pampa;
  capa(c, cam, 0.15, () => { if (p.montes) montanas(c, 470, p.montes, p.nieve, p.alto || 260, 1); });
  capa(c, cam, 0.35, () => { if (p.montes2) montanas(c, 520, p.montes2, p.nieve2, (p.alto || 260) * 0.6, 4); else colinas(c, 500, p.colina || '#8cc068', 40, 2); });
  const suelo = c.createLinearGradient(0, 500, 0, 720); suelo.addColorStop(0, p.suelo[0]); suelo.addColorStop(1, p.suelo[1]);
  c.fillStyle = suelo; c.fillRect(-900, 520, 3200, 400);
  if (p.deco) p.deco(c, t);
};
function mapaArgentina(c, x, y, s, t) {
  const pts = [[0, -120], [14, -118], [30, -108], [52, -100], [60, -86], [44, -74], [40, -60], [30, -48], [26, -30], [34, -20], [22, -4], [12, 14], [16, 30], [6, 46], [-2, 62], [-6, 80], [-2, 96], [-12, 112], [-6, 124], [-22, 126], [-26, 108], [-32, 90], [-28, 70], [-34, 50], [-30, 30], [-36, 10], [-32, -10], [-38, -30], [-34, -50], [-30, -70], [-24, -90], [-20, -108]];
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = 'rgba(120,240,255,0.18)'; c.strokeStyle = '#7cf0ff'; c.lineWidth = 2.5;
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(34, 112, 10, 5, 0, 0, TAU); c.stroke();
  const pings = [[-4, -96], [-20, -40], [20, -70], [-14, 20], [-20, 70], [-10, 116], [-6, -10], [12, 0]];
  pings.forEach(([px, py], i) => { const a = 0.5 + 0.5 * Math.sin(t * 3 + i); c.fillStyle = `rgba(255,${180 + i * 8},80,${0.5 + a * 0.5})`; c.beginPath(); c.arc(px, py, 3 + a * 2, 0, TAU); c.fill(); });
  c.restore();
}
const PAISAJES = {
  pampa: { suelo: ['#7ec05a', '#5a9a40'], colina: '#8cc068', deco: (c, t) => { molino(c, 1100, 560, t); ombu(c, 200, 600, 0.8); } },
  selva: { montes2: '#2f7a3a', suelo: ['#3a8a3a', '#2a6a2a'], deco: (c, t) => {
    c.fillStyle = '#a8462a'; c.fillRect(-900, 640, 3200, 200);
    for (let i = 0; i < 6; i++) { const x = 600 + i * 30; c.fillStyle = `rgba(220,240,255,${0.6 + 0.3 * Math.sin(t * 8 + i)})`; c.fillRect(x, 300, 22, 300); }
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(690, 600, 140, 30, 0, 0, TAU); c.fill();
    for (const x of [100, 260, 1100, 1250]) { c.fillStyle = '#5a3a20'; c.fillRect(x - 6, 420, 12, 200); for (let k = 0; k < 6; k++) { c.save(); c.translate(x, 420); c.rotate(k * 1.05); plano(c, elip(40, 0, 50, 12), '#3aa040', 3); c.restore(); } }
  } },
  andes: { montes: '#6a7aa0', nieve: '#ffffff', alto: 330, montes2: '#8a7a68', nieve2: '#f0f4ff', suelo: ['#b8a888', '#9a8a68'] },
  puna: { montes: '#c8604a', nieve: '#ffffff', alto: 280, montes2: '#d89a5a', suelo: ['#e0c08a', '#c8a070'], deco: (c) => { for (const x of [150, 420, 980, 1180]) { cel(c, (c2) => { c2.rect(x - 14, 470, 28, 140); }, '#4a8a3a', 5, 0); cel(c, (c2) => { c2.rect(x - 50, 520, 22, 30); c2.rect(x - 50, 490, 14, 40); c2.rect(x + 28, 500, 22, 30); c2.rect(x + 36, 470, 14, 40); }, '#4a8a3a', 4, 0, 3); } } },
  glaciar: { montes: '#7aa0d0', nieve: '#ffffff', alto: 300, montes2: '#a8d0f0', nieve2: '#ffffff', suelo: ['#5a8ac0', '#3a6aa0'], deco: (c, t) => { cel(c, poli([[300, 640], [380, 420], [560, 380], [760, 400], [900, 640]]), '#cfeaff', 14, 10); c.fillStyle = '#9ad0f0'; for (let i = 0; i < 5; i++) c.fillRect(400 + i * 90, 460, 14, 180); } },
  costa: { montes2: '#7a8a9a', suelo: ['#3a7ac0', '#2a5a9a'], deco: (c, t) => { c.fillStyle = '#e0d0a0'; c.fillRect(-900, 650, 3200, 200); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); for (let x = -200; x < 1500; x += 20) c.lineTo(x, 560 + i * 16 + Math.sin(x * 0.03 + t * 2 + i) * 4); c.stroke(); } faro(c, 1050, 650, t); } },
  volcan: { montes: '#4a3030', alto: 200, suelo: ['#3a2020', '#2a1010'], deco: (c, t) => { cel(c, poli([[300, 620], [560, 260], [720, 260], [980, 620]]), '#4a2a2a', 14, 6); c.fillStyle = '#ff6a1a'; c.beginPath(); c.ellipse(640, 262, 80, 14, 0, 0, TAU); c.fill(); for (let i = 0; i < 3; i++) { c.fillStyle = ['#ff3a1a', '#ff8a1a', '#ffd04a'][i]; c.beginPath(); c.moveTo(610 + i * 10, 262); c.quadraticCurveTo(560 - i * 20, 420, 520 - i * 30, 620); c.lineTo(540 - i * 20, 620); c.quadraticCurveTo(590, 420, 630 + i * 6, 262); c.fill(); } } },
  ciudad: { suelo: ['#8a8a92', '#6a6a72'], deco: (c, t) => {
    for (let i = 0; i < 14; i++) { const x = -200 + i * 120, h = 120 + (i * 53 % 160); cel(c, poli([[x, 560], [x, 560 - h], [x + 100, 560 - h], [x + 100, 560]]), ['#b8a8c8', '#a8b8d0', '#c8b8a8'][i % 3], 8, 0, 3); c.fillStyle = 'rgba(255,240,170,0.8)'; for (let w = 0; w < h - 30; w += 30) c.fillRect(x + 20, 560 - h + 15 + w, 16, 12), c.fillRect(x + 64, 560 - h + 15 + w, 16, 12); }
    cel(c, poli([[620, 600], [630, 180], [640, 150], [650, 180], [660, 600]]), '#f4f0e8', 8, 0);
  } },
  estadio: { suelo: ['#3a8a3a', '#2a6a2a'], deco: (c, t) => {
    cel(c, (c2) => { c2.moveTo(-200, 520); c2.quadraticCurveTo(640, 160, 1480, 520); c2.lineTo(1480, 560); c2.quadraticCurveTo(640, 260, -200, 560); c2.closePath(); }, '#4a4a6a', 10, 8);
    for (let i = 0; i < 160; i++) { c.fillStyle = ['#ff6a6a', '#6ab0ff', '#ffe06a', '#ffffff'][i % 4]; const a = i / 160; const x = -150 + a * 1580, y = 520 - Math.sin(a * Math.PI) * 300 + 20 + (i % 3) * 12; c.fillRect(x, y + Math.sin(t * 8 + i) * 2, 6, 6); }
    for (const x of [100, 1180]) { c.fillStyle = '#5a5a6a'; c.fillRect(x - 6, 80, 12, 300); c.fillStyle = '#fffbe0'; c.fillRect(x - 40, 60, 80, 30); const g = c.createRadialGradient(x, 75, 5, x, 75, 260); g.addColorStop(0, 'rgba(255,255,220,0.5)'); g.addColorStop(1, 'rgba(255,255,220,0)'); c.fillStyle = g; c.fillRect(x - 260, -185, 520, 520); }
  } },
  cumbre: { montes: '#5a6aa0', nieve: '#ffffff', alto: 360, montes2: '#7a7aa0', nieve2: '#ffffff', suelo: ['#e8f0ff', '#c8d8f0'] },
};
function faro(c, x, y, t) {
  c.save(); c.translate(x, y);
  cel(c, poli([[-34, 0], [-22, -260], [22, -260], [34, 0]]), '#ffffff', 8, 0);
  c.save(); c.beginPath(); c.moveTo(-34, 0); c.lineTo(-22, -260); c.lineTo(22, -260); c.lineTo(34, 0); c.clip(); c.fillStyle = '#d83a2a'; for (let i = 0; i < 4; i++) c.fillRect(-40, -60 - i * 60, 80, 28); c.restore();
  plano(c, poli([[-28, -260], [-28, -300], [28, -300], [28, -260]]), '#ffe070', 4);
  plano(c, poli([[-34, -300], [0, -330], [34, -300]]), '#2a2a3a', 4);
  const a = t * 1.5; c.fillStyle = 'rgba(255,250,200,0.25)'; c.beginPath(); c.moveTo(0, -280); c.lineTo(Math.cos(a) * 600, -280 + Math.sin(a) * 80 - 60); c.lineTo(Math.cos(a) * 600, -280 + Math.sin(a) * 80 + 60); c.closePath(); c.fill();
  c.restore();
}

// ===== Efectos =====
function estrellaImpacto(c, x, y, r, col = '#fff6a0') {
  c.save(); c.translate(x, y);
  c.beginPath();
  for (let i = 0; i < 20; i++) { const a = i * TAU / 20, rr = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 5; c.strokeStyle = '#ff8a1a'; c.stroke();
  c.restore();
}
function lineasVelocidad(c, W, H, t, col = 'rgba(255,255,255,0.55)', radial = true) {
  c.save(); c.strokeStyle = col;
  for (let i = 0; i < 60; i++) {
    const a = i * 2.39996 + Math.floor(t * 20) * 0.7;
    if (radial) { const r0 = 260 + ((i * 37) % 140), r1 = 900; c.lineWidth = 2 + (i % 4); c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0); c.lineTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1); c.stroke(); }
    else { const y = (i * 97 + t * 900) % H; c.lineWidth = 2 + (i % 3) * 2; c.beginPath(); c.moveTo(((i * 131) % W), y); c.lineTo(((i * 131) % W) - 260, y); c.stroke(); }
  }
  c.restore();
}
