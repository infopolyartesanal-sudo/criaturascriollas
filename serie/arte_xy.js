'use strict';
// ===== Estilo "serie de TV" (proporciones reales, línea fina, sombra de dos tonos) =====
// Reemplaza los personajes chibi de arte.js. Se carga después de arte.js.

Object.assign(PERS.felipe, { remera: '#ffffff', chaqueta: '#3f9fe8', raya: '#ffffff', puno: '#ffffff', pant: '#2b3d6e', zapa: '#e2463a', guantes: '#2a2a32', ojos: '#3b6fc4' });
Object.assign(PERS.tomi, { remera: '#d9432f', chaqueta: '#34343f', ribete: '#d9432f', pant: '#5a5a66', zapa: '#f4f4f4' });
Object.assign(PERS.ceibo, { remera: '#6fb882' });
Object.assign(PERS.beto, { chaqueta: '#6a5a48', remera: '#f0ecd8', raya: null });

const GEOM = {
  chico: { R: 34, sh: -306, W: 37, cint: -224, cad: -196, rod: -100, bA: 60, bB: 56 },
  grande: { R: 29, sh: -372, W: 43, cint: -278, cad: -250, rod: -128, bA: 72, bB: 66 },
};
function cabezaY(P) { const G = P.adulto ? GEOM.grande : GEOM.chico; return G.sh - 12 - G.R * 1.25; }

function segmento(c, a, b, w1, w2, col, sombra = 0.8) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const path = (c2) => { c2.moveTo(a[0] + nx * w1, a[1] + ny * w1); c2.lineTo(b[0] + nx * w2, b[1] + ny * w2); c2.lineTo(b[0] - nx * w2, b[1] - ny * w2); c2.lineTo(a[0] - nx * w1, a[1] - ny * w1); c2.closePath(); };
  cel(c, path, col, 4, 2, 2.6, sombra);
}
function articulacion(c, p, r, col) { /* ya no se dibuja: las extremidades son de una sola pieza */ }
function extremidad(c, pts, ws, col, sombra = 0.8) {
  const [a, b, d] = pts, [w1, w2, w3] = ws;
  const n = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1; return [-dy / L, dx / L]; };
  const n1 = n(a, b), n2 = n(b, d), nb0 = [n1[0] + n2[0], n1[1] + n2[1]], Lb = Math.hypot(nb0[0], nb0[1]) || 1, nb = [nb0[0] / Lb, nb0[1] / Lb];
  const path = (c2) => {
    c2.moveTo(a[0] + n1[0] * w1, a[1] + n1[1] * w1);
    c2.quadraticCurveTo(b[0] + nb[0] * w2 * 1.05, b[1] + nb[1] * w2 * 1.05, d[0] + n2[0] * w3, d[1] + n2[1] * w3);
    c2.lineTo(d[0] - n2[0] * w3, d[1] - n2[1] * w3);
    c2.quadraticCurveTo(b[0] - nb[0] * w2 * 1.05, b[1] - nb[1] * w2 * 1.05, a[0] - n1[0] * w1, a[1] - n1[1] * w1);
    c2.closePath();
  };
  cel(c, path, col, 4, 2, 2.6, sombra);
}
const desde = (p, ang, L) => [p[0] + Math.sin(ang) * L, p[1] + Math.cos(ang) * L];

persona = function (c, P, o) {
  const A = !!P.adulto, G = A ? GEOM.grande : GEOM.chico;
  const t = o.tiempo || 0, pose = o.pose || 'normal';
  c.save(); c.translate(o.x, o.y); c.scale((o.flip ? -1 : 1) * o.s, o.s);
  sombraPiso(c, 4, 0, 44, 9);
  c.translate(0, -(o.salto || 0));
  const resp = Math.sin(t * 2.3) * 1.1;
  const sh = G.sh + resp * 0.5, W = G.W;
  // mochila (queda atrás, del lado izquierdo)
  if (o.mochila) {
    cel(c, (c2) => c2.roundRect ? c2.roundRect(-W - 22, sh + 18, 34, 92, 9) : c2.rect(-W - 22, sh + 18, 34, 92), '#8c5a2c', 5, 3, 2.6);
    plano(c, (c2) => c2.rect(-W - 22, sh + 52, 34, 7), '#6a4220', 2);
  }
  // piernas
  let a = 0;
  if (pose === 'correr') a = Math.sin(t * 13) * 0.72; else if (pose === 'caminar') a = Math.sin(t * 8) * 0.4;
  const muslo = (G.cad - G.rod) * -1, canilla = -G.rod - 14;
  const pierna = (hx, ang, lado) => {
    const cad = [hx, G.cad + 4];
    const rod = desde(cad, -ang, muslo);
    const angC = -ang - Math.max(0, ang) * 1.1 + (pose === 'correr' ? 0.15 : 0);
    let tob = desde(rod, angC, canilla);
    if (tob[1] > -12) tob = [tob[0], -12];
    const pant = lado === 'atras' ? oscuro(P.pant, 0.86) : P.pant;
    extremidad(c, [cad, rod, tob], [18, 13, 11], pant);
    // botamanga y zapatilla
    const zx = tob[0], zy = tob[1] + 12;
    plano(c, (c2) => { c2.moveTo(zx - 14, zy); c2.lineTo(zx - 14, zy - 14); c2.quadraticCurveTo(zx + 4, zy - 22, zx + 20, zy - 13); c2.quadraticCurveTo(zx + 32, zy - 8, zx + 31, zy); c2.closePath(); }, lado === 'atras' ? oscuro(P.zapa, 0.85) : P.zapa, 2.6);
    plano(c, (c2) => c2.rect(zx - 15, zy - 4, 46, 5), '#f6f6f8', 2.2);
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(zx, zy - 16); c.lineTo(zx + 10, zy - 13); c.stroke();
  };
  pierna(-11, -a, 'atras'); pierna(11, a, 'adelante');
  // brazos: posición
  const B = posesXY(pose, t, W, sh, G);
  const hombroA = [-W + 6, sh + 12], hombroD = [W - 6, sh + 12];
  const manga = P.guardapolvo || P.chaqueta || P.remera;
  const larga = !!(P.guardapolvo || P.chaqueta);
  const brazo = (h, b, lado) => {
    const col = lado === 'atras' ? oscuro(manga, 0.88) : manga;
    if (larga) { extremidad(c, [h, b.codo, b.mano], [12, 9.5, 8.5], col); if (P.puno) segmento(c, desde(b.codo, Math.atan2(b.mano[0] - b.codo[0], b.mano[1] - b.codo[1]), Math.hypot(b.mano[0] - b.codo[0], b.mano[1] - b.codo[1]) * 0.82), b.mano, 9, 9, P.puno); }
    else { extremidad(c, [h, b.codo, b.mano], [12, 8, 7], lado === 'atras' ? oscuro(P.piel, 0.9) : P.piel); segmento(c, h, desde(h, Math.atan2(b.codo[0] - h[0], b.codo[1] - h[1]), 30), 13, 11, col); }
    mano(c, b.mano, b.codo, P, lado);
  };
  // pelo largo: cae detrás de la espalda
  const hcY = sh - 12 - G.R * 1.25, R = G.R;
  if (P.peinado === 'largo') { c.save(); c.translate(0, hcY); cel(c, (c2) => { c2.moveTo(-R * 1.12, -R * 0.3); c2.bezierCurveTo(-R * 1.5, R * 1.6, -R * 1.35, R * 3.8, -R * 0.6, R * 4.3); c2.lineTo(R * 0.5, R * 4.1); c2.bezierCurveTo(R * 1.25, R * 3.3, R * 1.4, R * 1.2, R * 1.12, -R * 0.3); c2.bezierCurveTo(R * 1.15, -R * 1.5, -R * 1.15, -R * 1.5, -R * 1.12, -R * 0.3); }, P.pelo, 6, 3, 2.6); c.restore(); }
  if (P.peinado === 'cola') { c.save(); c.translate(0, hcY); cel(c, (c2) => { c2.moveTo(-R * 0.9, -R * 0.6); c2.quadraticCurveTo(-R * 2.0, -R * 0.2, -R * 1.7, R * 1.6); c2.quadraticCurveTo(-R * 1.4, R * 2.3, -R * 1.25, R * 1.7); c2.quadraticCurveTo(-R * 1.35, R * 0.5, -R * 0.75, -R * 0.1); c2.closePath(); }, P.pelo, 5, 3, 2.6); c.restore(); }
  brazo(hombroA, B.atras, 'atras');
  // torso
  const torso = (c2) => {
    c2.moveTo(-W, sh + 10); c2.quadraticCurveTo(-W - 2, sh, -W + 10, sh - 2);
    c2.lineTo(W - 10, sh - 2); c2.quadraticCurveTo(W + 2, sh, W, sh + 10);
    c2.lineTo(W * 0.8, G.cint); c2.lineTo(W * 0.86, G.cad + 16);
    c2.lineTo(-W * 0.86, G.cad + 16); c2.lineTo(-W * 0.8, G.cint); c2.closePath();
  };
  if (P.guardapolvo) {
    cel(c, (c2) => { c2.moveTo(-W - 2, sh + 6); c2.lineTo(-W - 12, G.cad + 92); c2.lineTo(W + 12, G.cad + 92); c2.lineTo(W + 2, sh + 6); c2.quadraticCurveTo(0, sh - 10, -W - 2, sh + 6); }, P.guardapolvo, 8, 3, 2.6);
    cel(c, poli([[-14, sh], [14, sh], [12, G.cad + 10], [-12, G.cad + 10]]), P.remera, 4, 2, 2.4);
    plano(c, poli([[-14, sh], [0, sh + 34], [-20, sh + 10]]), P.guardapolvo, 2.4);
    plano(c, poli([[14, sh], [0, sh + 34], [20, sh + 10]]), P.guardapolvo, 2.4);
    plano(c, (c2) => c2.rect(W - 24, sh + 50, 14, 18), '#4a7ad0', 2);
    c.strokeStyle = 'rgba(40,30,50,0.35)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(8, sh + 40); c.lineTo(8, G.cad + 88); c.stroke();
  } else {
    cel(c, torso, P.remera, 7, 3, 2.6);
    if (P.chaqueta) {
      const panel = (s) => (c2) => { c2.moveTo(s * W, sh + 10); c2.quadraticCurveTo(s * (W + 2), sh, s * (W - 10), sh - 2); c2.lineTo(s * 10, sh - 2); c2.lineTo(s * 7, sh + 30); c2.lineTo(s * 12, G.cad + 16); c2.lineTo(s * W * 0.86, G.cad + 16); c2.lineTo(s * W * 0.8, G.cint); c2.closePath(); };
      cel(c, panel(-1), P.chaqueta, 6, 3, 2.6); cel(c, panel(1), P.chaqueta, 6, 3, 2.6);
      if (P.raya) for (const s of [-1, 1]) plano(c, poli([[s * 9, sh + 50], [s * W * 0.92, sh + 50], [s * W * 0.9, sh + 64], [s * 9, sh + 64]]), P.raya, 2);
      if (P.ribete) for (const s of [-1, 1]) { c.strokeStyle = P.ribete; c.lineWidth = 3.5; c.beginPath(); c.moveTo(s * 10, sh - 1); c.lineTo(s * 7, sh + 30); c.lineTo(s * 12, G.cad + 14); c.stroke(); }
      // cuello levantado
      plano(c, poli([[-13, sh - 2], [-20, sh - 16], [-6, sh - 6]]), oscuro(P.chaqueta, 0.92), 2.2);
      plano(c, poli([[13, sh - 2], [20, sh - 16], [6, sh - 6]]), oscuro(P.chaqueta, 0.92), 2.2);
      c.strokeStyle = '#c8c8d0'; c.lineWidth = 2; c.beginPath(); c.moveTo(-9, sh + 40); c.lineTo(-11, G.cad + 12); c.stroke();
    } else if (P.raya) {
      c.save(); c.beginPath(); torso(c); c.clip(); c.fillStyle = P.raya; c.fillRect(-W - 4, sh + 40, W * 2 + 8, 10); c.restore();
    }
    if (P.delantal) cel(c, (c2) => c2.roundRect ? c2.roundRect(-W * 0.72, sh + 46, W * 1.44, G.cad - sh + 40, 6) : c2.rect(-W * 0.72, sh + 46, W * 1.44, G.cad - sh + 40), P.delantal, 4, 2, 2.4);
    // cinturón
    if (!P.delantal) plano(c, poli([[-W * 0.86, G.cad + 10], [W * 0.86, G.cad + 10], [W * 0.86, G.cad + 17], [-W * 0.86, G.cad + 17]]), '#3a2a22', 1.8);
  }
  if (o.mochila) { c.strokeStyle = '#6a4220'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-W + 14, sh); c.quadraticCurveTo(-W + 6, sh + 50, -W + 10, sh + 90); c.stroke(); }
  // cuello y cabeza
  const hc = sh - 12 - G.R * 1.25;
  cel(c, poli([[-8, hc + G.R], [8, hc + G.R], [9, sh + 4], [-9, sh + 4]]), oscuro(P.piel, 0.86), 2, 0, 2.4);
  c.save(); c.translate(o.mira ? 3 : 0, hc + resp * 0.3); c.rotate(o.inclina || 0);
  cabezaXY(c, P, o, G.R, t);
  c.restore();
  brazo(hombroD, B.adelante, 'adelante');
  if (o.sostiene) boleadora(c, B.adelante.mano[0] + 8, B.adelante.mano[1] - 6, 0.55, t, o.sostiene === 'abierta');
  c.restore();
};

function mano(c, p, codo, P, lado) {
  const ang = Math.atan2(p[1] - codo[1], p[0] - codo[0]);
  c.save(); c.translate(p[0], p[1]); c.rotate(ang - Math.PI / 2);
  const col = lado === 'atras' ? oscuro(P.piel, 0.9) : P.piel;
  if (P.guantes) {
    cel(c, elip(0, 9, 9, 11), P.guantes, 2, 1, 2.4);
    plano(c, elip(0, 17, 7, 5), col, 2);
  } else cel(c, elip(0, 10, 8.5, 11), col, 2, 1, 2.4);
  cel(c, elip(7, 6, 3.5, 6, -0.5), P.guantes || col, 1, 1, 2);
  c.restore();
}

function posesXY(pose, t, W, sh, G) {
  const a1 = G.bA, a2 = G.bB;
  const hA = [-W + 6, sh + 12], hD = [W - 6, sh + 12];
  const cad = (h, aBr, aAnt) => { const codo = desde(h, aBr, a1); return { codo, mano: desde(codo, aAnt, a2) }; };
  const r = Math.sin(t * 2.3) * 0.03;
  switch (pose) {
    case 'puno': return { atras: cad(hA, -0.15, -0.05), adelante: cad(hD, 2.3, 3.0) };
    case 'senala': return { atras: cad(hA, -0.15, -0.05), adelante: cad(hD, 1.45, 1.55) };
    case 'festeja': { const w = Math.sin(t * 9) * 0.15; return { atras: cad(hA, -2.6 + w, -2.9 + w), adelante: cad(hD, 2.6 - w, 2.9 - w) }; }
    case 'saluda': { const w = Math.sin(t * 10) * 0.35; return { atras: cad(hA, -0.15, -0.05), adelante: cad(hD, 1.9, 2.8 + w) }; }
    case 'tira': return { atras: cad(hA, -1.2, -1.6), adelante: cad(hD, 1.6, 1.9) };
    case 'cruzados': return { atras: cad(hA, 0.25, 1.75), adelante: cad(hD, -0.25, -1.75) };
    case 'cabeza': return { atras: cad(hA, -2.4, 2.5), adelante: cad(hD, 2.4, -2.5) };
    case 'sostener': return { atras: cad(hA, -0.15, -0.05), adelante: cad(hD, 0.35, 1.5) };
    case 'correr': { const s = Math.sin(t * 13); return { atras: cad(hA, -s * 0.9, -s * 0.9 + 1.4), adelante: cad(hD, s * 0.9, s * 0.9 + 1.4) }; }
    case 'caminar': { const s = Math.sin(t * 8) * 0.4; return { atras: cad(hA, -s - 0.05, -s * 1.2 + 0.1), adelante: cad(hD, s + 0.05, s * 1.2 + 0.1) }; }
    default: return { atras: cad(hA, -0.12 + r, -0.03), adelante: cad(hD, 0.12 - r, 0.05) };
  }
}

function ojoXY(c, x, y, rx, ry, iris, est, mirar, externo, piel) {
  // externo: -1 si el rabillo está a la izquierda, 1 si está a la derecha
  if (est === 'cerrado') { c.beginPath(); c.moveTo(x - rx, y + ry * 0.1); c.quadraticCurveTo(x, y + ry * 0.55, x + rx, y + ry * 0.1); trazo(c, 5); c.stroke(); return; }
  if (est === 'feliz' || est === 'llanto') {
    c.beginPath(); c.moveTo(x - rx, y + ry * 0.25); c.quadraticCurveTo(x, y - ry * 0.65, x + rx, y + ry * 0.25); trazo(c, 5.5); c.stroke();
    if (est === 'llanto') { c.fillStyle = 'rgba(150,215,255,0.9)'; c.beginPath(); c.ellipse(x + externo * rx * 0.7, y + ry * 0.9, rx * 0.22, ry * 0.4, 0, 0, TAU); c.fill(); }
    return;
  }
  c.save();
  c.beginPath(); c.moveTo(x - rx, y - ry * 0.35); c.quadraticCurveTo(x, y - ry * 1.15, x + rx, y - ry * 0.35);
  c.quadraticCurveTo(x + rx * 1.02, y + ry * 0.75, x, y + ry * 0.95); c.quadraticCurveTo(x - rx * 1.02, y + ry * 0.75, x - rx, y - ry * 0.35);
  c.fillStyle = '#fbfbff'; c.fill(); c.clip();
  const esc = est === 'sorpresa' ? 0.55 : 0.82;
  const ix = x + (mirar || 0) * rx * 0.25 + externo * rx * -0.04, iy = y + ry * 0.12;
  const g = c.createLinearGradient(ix, iy - ry, ix, iy + ry * 0.9);
  g.addColorStop(0, oscuro(iris, 0.3)); g.addColorStop(0.45, oscuro(iris, 0.75)); g.addColorStop(0.75, iris); g.addColorStop(1, claro(iris, 0.5));
  c.fillStyle = g; c.beginPath(); c.ellipse(ix, iy, rx * esc, ry * esc, 0, 0, TAU); c.fill();
  c.fillStyle = '#120c18'; c.beginPath(); c.ellipse(ix, iy - ry * 0.05, rx * esc * 0.42, ry * esc * 0.5, 0, 0, TAU); c.fill();
  c.fillStyle = 'rgba(40,30,60,0.35)'; c.fillRect(x - rx * 1.2, y - ry * 1.2, rx * 2.4, ry * 0.55);
  c.fillStyle = '#ffffff';
  c.beginPath(); c.ellipse(ix - rx * 0.28, iy - ry * 0.34, rx * 0.26, ry * 0.2, -0.3, 0, TAU); c.fill();
  c.beginPath(); c.arc(ix + rx * 0.3, iy + ry * 0.36, rx * 0.11, 0, TAU); c.fill();
  c.restore();
  // párpado superior grueso con rabillo
  c.beginPath();
  c.moveTo(x - externo * rx * 0.95, y - ry * 0.2);
  c.quadraticCurveTo(x - externo * rx * 0.1, y - ry * 1.18, x + externo * rx * 1.05, y - ry * 0.55);
  c.lineTo(x + externo * rx * 1.32, y - ry * 0.32);
  c.lineWidth = 4.2; c.strokeStyle = '#1a1220'; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  c.beginPath(); c.moveTo(x + externo * rx * 0.95, y + ry * 0.45); c.quadraticCurveTo(x + externo * rx * 0.6, y + ry * 0.85, x + externo * rx * 0.1, y + ry * 0.92);
  c.lineWidth = 1.6; c.stroke();
  if (est === 'decidido' || est === 'enojado') {
    const k = est === 'enojado' ? 0.15 : 0.45;
    c.fillStyle = piel; c.beginPath();
    c.moveTo(x - rx * 1.4, y - ry * 1.5); c.lineTo(x + rx * 1.4, y - ry * 1.5);
    const yInt = y - ry * k, yExt = y - ry * 0.95;
    if (externo > 0) { c.lineTo(x + rx * 1.4, yExt); c.lineTo(x - rx * 1.4, yInt); } else { c.lineTo(x + rx * 1.4, yInt); c.lineTo(x - rx * 1.4, yExt); }
    c.closePath(); c.fill();
    c.beginPath(); if (externo > 0) { c.moveTo(x + rx * 1.2, yExt); c.lineTo(x - rx * 1.1, yInt); } else { c.moveTo(x - rx * 1.2, yExt); c.lineTo(x + rx * 1.1, yInt); }
    c.lineWidth = 4.2; c.strokeStyle = '#1a1220'; c.stroke();
  }
}

function cabezaXY(c, P, o, R, t) {
  const expr = o.expr || 'normal';
  const pest = (Math.sin(t * 0.9 + (o.semilla || 0)) > 0.985) || o.ojos === 'cerrado';
  const sx = R * 0.1;
  const pelo = P.pelo, peloOsc = oscuro(P.pelo, 0.72);
  // pelo de atrás
  if (P.peinado === 'largo' || P.peinado === 'cola') cel(c, elip(0, -R * 0.35, R * 1.12, R * 1.08), pelo, 5, 3, 2.6);
  else if (P.peinado === 'erizo') {
    cel(c, poli([[-R * 1.0, R * 0.3], [-R * 1.55, R * 0.1], [-R * 1.15, -R * 0.25], [-R * 1.7, -R * 0.6], [-R * 1.1, -R * 0.9], [-R * 0.9, -R * 1.5], [R * 0.9, -R * 1.2], [R * 1.1, R * 0.2]]), pelo, 5, 3, 2.6);
  } else cel(c, (c2) => { c2.moveTo(-R * 1.1, R * 0.4); c2.quadraticCurveTo(-R * 1.6, -R * 0.2, -R * 1.2, -R * 0.9); c2.lineTo(-R * 1.5, -R * 1.0); c2.quadraticCurveTo(-R * 0.6, -R * 1.6, R * 0.6, -R * 1.45); c2.quadraticCurveTo(R * 1.2, -R * 1.1, R * 1.1, R * 0.2); c2.closePath(); }, pelo, 5, 3, 2.6);
  // orejas
  cel(c, elip(-R * 0.98, R * 0.28, R * 0.16, R * 0.25), P.piel, 2, 1, 2.4);
  // cara (perfil de 3/4, mentón en punta)
  const cara = (c2) => {
    c2.moveTo(-R * 1.0, -R * 0.35); c2.lineTo(-R * 0.97, R * 0.42); c2.lineTo(-R * 0.66, R * 1.0);
    c2.quadraticCurveTo(-R * 0.12, R * 1.3, R * 0.2, R * 1.38); c2.quadraticCurveTo(R * 0.42, R * 1.22, R * 0.72, R * 0.98);
    c2.lineTo(R * 0.97, R * 0.42); c2.lineTo(R * 1.0, -R * 0.35);
    c2.bezierCurveTo(R * 1.0, -R * 1.15, -R * 1.0, -R * 1.15, -R * 1.0, -R * 0.35);
  };
  cel(c, cara, P.piel, -5, 2, 2.6, 0.9);
  // sombra del flequillo sobre la frente
  c.save(); c.beginPath(); cara(c); c.clip();
  c.fillStyle = oscuro(P.piel, 0.86); c.beginPath(); c.ellipse(0, -R * 0.55, R * 1.2, R * 0.45, 0, 0, TAU); c.fill();
  c.restore();
  cel(c, elip(R * 0.98, R * 0.28, R * 0.15, R * 0.24), P.piel, 1, 1, 2.4);
  c.fillStyle = 'rgba(255,120,130,0.22)';
  c.beginPath(); c.ellipse(-R * 0.5, R * 0.72, R * 0.2, R * 0.09, 0, 0, TAU); c.ellipse(R * 0.66, R * 0.72, R * 0.17, R * 0.08, 0, 0, TAU); c.fill();
  // ojos
  let est = pest ? 'cerrado' : ({ feliz: 'feliz', risa: 'feliz', sorpresa: 'sorpresa', decidido: 'decidido', enojado: 'enojado', llanto: 'llanto', dormido: 'cerrado' }[expr] || 'normal');
  if (expr === 'feliz' && (o.boca || 0) < 0.05 && !pest) est = 'normal';
  const ey = R * 0.32, erx = R * (P.adulto ? 0.23 : 0.27), ery = R * (P.adulto ? 0.27 : 0.32);
  ojoXY(c, -R * 0.4 + sx, ey, erx * 0.92, ery * 0.95, P.ojos, est, o.mirar, -1, P.piel);
  ojoXY(c, R * 0.42 + sx, ey, erx, ery, P.ojos, est, o.mirar, 1, P.piel);
  // nariz y boca
  c.strokeStyle = oscuro(P.piel, 0.62); c.lineWidth = 2.2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(sx + R * 0.14, R * 0.62); c.lineTo(sx + R * 0.08, R * 0.74); c.stroke();
  bocaXY(c, sx + R * 0.06, R * 0.96, R, expr, o.boca || 0);
  if (P.bigote) plano(c, (c2) => { c2.moveTo(sx - R * 0.42, R * 0.9); c2.quadraticCurveTo(sx, R * 0.66, sx + R * 0.45, R * 0.9); c2.quadraticCurveTo(sx, R * 0.82, sx - R * 0.42, R * 0.9); }, P.bigote, 2);
  // pelo de adelante
  const brillo = (x, y, w, h) => { c.fillStyle = 'rgba(255,255,255,0.28)'; c.beginPath(); c.ellipse(x, y, w, h, -0.35, 0, TAU); c.fill(); };
  if (P.peinado === 'puntas') {
    cel(c, poli([[-R * 1.06, -R * 0.45], [-R * 1.12, R * 0.62], [-R * 0.86, R * 0.1], [-R * 0.82, R * 0.42], [-R * 0.6, -R * 0.08], [-R * 0.48, R * 0.22], [-R * 0.24, -R * 0.12], [-R * 0.02, R * 0.14], [R * 0.12, -R * 0.14], [R * 0.4, R * 0.1], [R * 0.5, -R * 0.15], [R * 0.82, R * 0.3], [R * 0.86, -R * 0.05], [R * 1.08, R * 0.55], [R * 1.08, -R * 0.45]]), pelo, 3, 2, 2.4);
    if (P.gorra) gorraXY(c, R, P.gorra);
  } else if (P.peinado === 'erizo') {
    cel(c, poli([[-R * 1.08, R * 0.35], [-R * 1.2, -R * 0.6], [-R * 1.5, -R * 1.3], [-R * 0.85, -R * 1.2], [-R * 0.75, -R * 2.0], [-R * 0.2, -R * 1.35], [R * 0.2, -R * 2.15], [R * 0.45, -R * 1.3], [R * 1.1, -R * 1.75], [R * 0.95, -R * 1.0], [R * 1.55, -R * 0.85], [R * 1.1, -R * 0.3], [R * 1.1, R * 0.5], [R * 0.85, R * 0.0], [R * 0.6, R * 0.2], [R * 0.45, -R * 0.12], [R * 0.15, R * 0.15], [-R * 0.1, -R * 0.15], [-R * 0.38, R * 0.15], [-R * 0.55, -R * 0.15], [-R * 0.82, R * 0.2]]), pelo, 6, 3, 2.4);
    brillo(-R * 0.1, -R * 1.0, R * 0.5, R * 0.1);
  } else if (P.peinado === 'largo') {
    cel(c, (c2) => { c2.moveTo(-R * 1.12, R * 1.1); c2.bezierCurveTo(-R * 1.3, -R * 0.8, -R * 0.6, -R * 1.45, R * 0.15, -R * 1.35); c2.bezierCurveTo(R * 1.0, -R * 1.25, R * 1.3, -R * 0.5, R * 1.14, R * 0.95); c2.quadraticCurveTo(R * 1.02, R * 0.1, R * 0.85, -R * 0.25); c2.quadraticCurveTo(R * 0.55, -R * 0.45, R * 0.3, -R * 0.35); c2.lineTo(R * 0.1, -R * 0.05); c2.lineTo(-R * 0.05, -R * 0.38); c2.quadraticCurveTo(-R * 0.7, -R * 0.4, -R * 0.92, -R * 0.1); c2.quadraticCurveTo(-R * 1.0, R * 0.4, -R * 1.12, R * 1.1); c2.closePath(); }, pelo, 5, 3, 2.4);
    brillo(-R * 0.3, -R * 1.0, R * 0.45, R * 0.1);
  } else if (P.peinado === 'cola') {
    cel(c, (c2) => { c2.moveTo(-R * 1.08, R * 0.45); c2.bezierCurveTo(-R * 1.25, -R * 1.65, R * 1.05, -R * 1.75, R * 1.1, R * 0.35); c2.quadraticCurveTo(R * 0.8, -R * 0.35, R * 0.2, -R * 0.4); c2.lineTo(R * 0.05, -R * 0.1); c2.lineTo(-R * 0.15, -R * 0.42); c2.quadraticCurveTo(-R * 0.8, -R * 0.3, -R * 1.08, R * 0.45); }, pelo, 5, 3, 2.4);
    brillo(-R * 0.2, -R * 1.0, R * 0.5, R * 0.1);
  } else {
    cel(c, (c2) => { c2.moveTo(-R * 1.05, R * 0.15); c2.bezierCurveTo(-R * 1.1, -R * 1.2, R * 1.1, -R * 1.2, R * 1.05, R * 0.15); c2.quadraticCurveTo(R * 0.5, -R * 0.5, -R * 1.05, R * 0.15); }, pelo, 4, 2, 2.4);
    if (P.boina) cel(c, elip(R * 0.05, -R * 0.95, R * 1.12, R * 0.34, -0.08), P.boina, 6, 3, 2.4);
  }
  // cejas (se ven por encima del flequillo)
  const ceja = { normal: 0, feliz: -0.05, risa: -0.08, sorpresa: -0.3, decidido: 0.35, enojado: 0.45, triste: -0.35, llanto: -0.3, dormido: 0 }[expr] || 0;
  c.strokeStyle = peloOsc; c.lineWidth = 3.2; c.lineCap = 'round';
  for (const s of [-1, 1]) {
    const cx = s * R * 0.41 + sx, cy = ey - ery * 1.45 - (expr === 'sorpresa' ? 4 : 0);
    c.beginPath(); c.moveTo(cx - s * erx * 0.8, cy + ceja * 7); c.quadraticCurveTo(cx, cy - 2.5, cx + s * erx * 1.05, cy - ceja * 3 + 1); c.stroke();
  }
  if (P.anteojos) {
    c.strokeStyle = '#4a2a1a'; c.lineWidth = 2.4;
    for (const s of [-1, 1]) { c.beginPath(); c.roundRect ? c.roundRect(s * R * 0.41 + sx - erx * 1.35, ey - ery * 1.0, erx * 2.7, ery * 1.9, 5) : c.rect(s * R * 0.41 + sx - erx * 1.35, ey - ery, erx * 2.7, ery * 1.9); c.stroke(); }
    c.beginPath(); c.moveTo(-R * 0.41 + sx + erx * 1.35, ey - 2); c.lineTo(R * 0.41 + sx - erx * 1.35, ey - 2); c.stroke();
  }
}
function gorraXY(c, R, col) {
  cel(c, (c2) => { c2.moveTo(-R * 1.12, -R * 0.38); c2.bezierCurveTo(-R * 1.2, -R * 1.62, R * 1.18, -R * 1.62, R * 1.12, -R * 0.38); c2.quadraticCurveTo(0, -R * 0.62, -R * 1.12, -R * 0.38); }, col, 6, 3, 2.6);
  // frente blanca
  plano(c, (c2) => { c2.moveTo(-R * 0.35, -R * 0.5); c2.bezierCurveTo(-R * 0.45, -R * 1.45, R * 0.75, -R * 1.45, R * 0.8, -R * 0.45); c2.quadraticCurveTo(R * 0.2, -R * 0.56, -R * 0.35, -R * 0.5); }, '#ffffff', 2.2);
  // visera
  cel(c, (c2) => { c2.moveTo(-R * 0.3, -R * 0.45); c2.quadraticCurveTo(R * 1.0, -R * 0.68, R * 1.75, -R * 0.3); c2.quadraticCurveTo(R * 1.2, -R * 0.12, -R * 0.2, -R * 0.3); c2.closePath(); }, oscuro(col, 0.85), 2, 2, 2.4);
  const sx = R * 0.22, sy = -R * 0.95;
  c.fillStyle = '#ffc928'; c.strokeStyle = '#c88a10'; c.lineWidth = 1.6;
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.beginPath(); c.moveTo(sx + Math.cos(a) * R * 0.11, sy + Math.sin(a) * R * 0.11); c.lineTo(sx + Math.cos(a) * R * 0.21, sy + Math.sin(a) * R * 0.21); c.stroke(); }
  c.beginPath(); c.arc(sx, sy, R * 0.11, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.3)'; c.beginPath(); c.ellipse(-R * 0.55, -R * 1.05, R * 0.35, R * 0.1, -0.5, 0, TAU); c.fill();
}
function bocaXY(c, x, y, R, expr, ab) {
  c.save(); c.translate(x, y);
  const w = R * 0.17;
  if (expr === 'sorpresa') { plano(c, elip(0, 2, w * 0.5, w * (0.55 + ab * 0.4)), '#6a1f2c', 2); c.restore(); return; }
  if (ab > 0.08 || expr === 'grito' || expr === 'risa') {
    const a = Math.max(ab, expr === 'grito' ? 1 : expr === 'risa' ? 0.7 : 0);
    const ww = w * (expr === 'feliz' || expr === 'risa' ? 1.3 : 0.95), h = R * 0.07 + a * R * 0.16;
    plano(c, (c2) => { c2.moveTo(-ww, 0); c2.quadraticCurveTo(0, h * 2.1, ww, 0); c2.quadraticCurveTo(0, h * 0.2, -ww, 0); }, '#6a1f2c', 2);
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-ww * 0.7, 1); c.quadraticCurveTo(0, 3, ww * 0.7, 1); c.lineTo(ww * 0.6, 4); c.quadraticCurveTo(0, 6, -ww * 0.6, 4); c.fill();
    c.fillStyle = '#e4707e'; c.beginPath(); c.ellipse(0, h * 0.85, ww * 0.45, h * 0.3, 0, 0, TAU); c.fill();
    c.restore(); return;
  }
  c.beginPath();
  if (expr === 'triste' || expr === 'llanto') { c.moveTo(-w * 0.6, w * 0.25); c.quadraticCurveTo(0, -w * 0.2, w * 0.6, w * 0.25); }
  else if (expr === 'feliz') { c.moveTo(-w, -1); c.quadraticCurveTo(0, w * 0.8, w, -1); }
  else if (expr === 'decidido' || expr === 'enojado') { c.moveTo(-w * 0.55, 0); c.lineTo(w * 0.55, -1); }
  else { c.moveTo(-w * 0.45, 0); c.quadraticCurveTo(0, w * 0.3, w * 0.5, -1); }
  trazo(c, 3); c.stroke();
  c.restore();
}

// ---- criaturas: ojos de serie (óvalo oscuro con brillo) y línea más fina ----
ojosCriatura = function (c, pts, rx, ry, iris, st) {
  const est = st.ojos || (Math.sin(st.t * 0.8 + 1.7) > 0.986 ? 'cerrado' : 'normal');
  for (const [x, y, k0] of pts) {
    const k = (k0 || 1) * 0.85, ex = rx * k, ey = ry * k;
    if (est === 'cerrado') { c.beginPath(); c.moveTo(x - ex, y); c.quadraticCurveTo(x, y + ey * 0.5, x + ex, y); trazo(c, 4); c.stroke(); continue; }
    if (est === 'feliz' || est === 'llanto') { c.beginPath(); c.moveTo(x - ex, y + ey * 0.2); c.quadraticCurveTo(x, y - ey * 0.7, x + ex, y + ey * 0.2); trazo(c, 4.5); c.stroke(); continue; }
    const esc = est === 'sorpresa' ? 0.7 : 1;
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x, y, ex, ey, 0, 0, TAU); c.fill();
    c.fillStyle = '#18121e'; c.beginPath(); c.ellipse(x + ex * 0.12, y + ey * 0.06, ex * 0.78 * esc, ey * 0.86 * esc, 0, 0, TAU); c.fill();
    c.fillStyle = iris; c.globalAlpha = 0.8; c.beginPath(); c.ellipse(x + ex * 0.12, y + ey * 0.5, ex * 0.5 * esc, ey * 0.3 * esc, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x - ex * 0.1, y - ey * 0.35, ex * 0.3, ey * 0.24, 0, 0, TAU); c.fill();
    c.beginPath(); c.arc(x + ex * 0.35, y + ey * 0.3, ex * 0.11, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(x, y, ex, ey, 0, 0, TAU); trazo(c, 2.6); c.stroke();
  }
};
