'use strict';
// ===== Dibujo anime con curvas libres (sin círculos ni rectángulos) =====
// Todo se arma con contornos suaves (splines) y puntas: mechones de pelo, mandíbula,
// manos con dedos, zapatillas y criaturas de una sola silueta. Se carga después de arte_xy.js.

// --- spline Catmull-Rom → Bézier. Un punto [x, y, 1] es una esquina en punta ---
function spline(c, pts, cerrado = true, k = 1) {
  const n = pts.length;
  const P = (i) => (cerrado ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  c.moveTo(pts[0][0], pts[0][1]);
  const lim = cerrado ? n : n - 1;
  for (let i = 0; i < lim; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const s1 = p1[2] ? 0 : k / 6, s2 = p2[2] ? 0 : k / 6;
    c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * s1, p1[1] + (p2[1] - p0[1]) * s1, p2[0] - (p3[0] - p1[0]) * s2, p2[1] - (p3[1] - p1[1]) * s2, p2[0], p2[1]);
  }
  if (cerrado) c.closePath();
}
const sp = (pts) => (c) => spline(c, pts, true);
const LINEA = 3.3; // ≈ 2 px a escala 1
function pieza(c, pts, col, dx = 5, dy = 3, sombra = 0.8) { cel(c, sp(pts), col, dx, dy, LINEA, sombra); }
function raya(c, pts, ancho = 2, col = 'rgba(40,24,40,0.55)') { c.beginPath(); spline(c, pts, false); c.lineWidth = ancho; c.strokeStyle = col; c.lineCap = 'round'; c.stroke(); }
const mov = (pts, dx, dy, sx = 1, sy = 1) => pts.map((p) => [p[0] * sx + dx, p[1] * sy + dy, p[2]]);
const espejo = (pts) => pts.map((p) => [-p[0], p[1], p[2]]);

// contorno de una extremidad a partir de su "hueso" y anchos
function contornoHueso(hueso, anchos) {
  const izq = [], der = [];
  for (let i = 0; i < hueso.length; i++) {
    const a = hueso[Math.max(0, i - 1)], b = hueso[Math.min(hueso.length - 1, i + 1)];
    const tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1, nx = -ty / L, ny = tx / L, w = anchos[i];
    izq.push([hueso[i][0] + nx * w, hueso[i][1] + ny * w]);
    der.push([hueso[i][0] - nx * w, hueso[i][1] - ny * w]);
  }
  return izq.concat(der.reverse());
}
const lerp2 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
// mechón: raíz → punta, curvado
function mechon(c, raiz, punta, curva, ancho, col) {
  const dx = punta[0] - raiz[0], dy = punta[1] - raiz[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const m = [(raiz[0] + punta[0]) / 2 + nx * curva, (raiz[1] + punta[1]) / 2 + ny * curva];
  pieza(c, [[raiz[0] + nx * ancho, raiz[1] + ny * ancho], [m[0] + nx * ancho * 0.55, m[1] + ny * ancho * 0.55], [punta[0], punta[1], 1], [m[0] - nx * ancho * 0.55, m[1] - ny * ancho * 0.55], [raiz[0] - nx * ancho, raiz[1] - ny * ancho]], col, 2, 2);
}

// ================= PERSONAJES =================
const GA = {
  chico: { hs: 0.8, menton: -327, sh: -312, W: 40, cint: -240, cad: -202, rod: -104, bA: 62, bB: 57 },
  grande: { hs: 0.78, menton: -370, sh: -362, W: 45, cint: -282, cad: -248, rod: -128, bA: 72, bB: 66 },
};
cabezaY = function (P) { const G = P.adulto ? GA.grande : GA.chico; return G.menton - 47 * G.hs; };

persona = function (c, P, o) {
  const G = P.adulto ? GA.grande : GA.chico;
  const t = o.tiempo || 0, pose = o.pose || 'normal';
  c.save(); c.translate(o.x, o.y); c.scale((o.flip ? -1 : 1) * o.s, o.s);
  sombraPiso(c, 4, 0, 44, 9);
  c.translate(0, -(o.salto || 0));
  const resp = Math.sin(t * 2.3) * 1.0;
  const sh = G.sh + resp * 0.4, W = G.W, hc = G.menton - 47 * G.hs + resp * 0.3;
  // pelo largo y cola de caballo: detrás de la espalda
  if (P.peinado === 'largo' || P.peinado === 'cola') { c.save(); c.translate(0, hc); c.scale(G.hs, G.hs); peloEspalda(c, P); c.restore(); }
  // mochila
  if (o.mochila) {
    pieza(c, [[-W - 20, sh + 26], [-W - 4, sh + 14], [-W + 10, sh + 24], [-W + 12, sh + 100], [-W + 2, sh + 116], [-W - 20, sh + 112], [-W - 26, sh + 70]], '#8c5a2c', 5, 3);
    raya(c, [[-W - 22, sh + 62], [-W - 6, sh + 60], [-W + 10, sh + 64]], 2.2, 'rgba(60,30,10,0.7)');
  }
  // piernas
  let a = 0;
  if (pose === 'correr') a = Math.sin(t * 13) * 0.72; else if (pose === 'caminar') a = Math.sin(t * 8) * 0.4;
  const muslo = G.rod * -1 + G.cad, canilla = -G.rod - 16;
  const pierna = (hx, ang, atras) => {
    const cad = [hx, G.cad + 6];
    const rod = desde(cad, -ang, -muslo);
    const angC = -ang - Math.max(0, ang) * 1.1 + (pose === 'correr' ? 0.15 : 0);
    let tob = desde(rod, angC, canilla);
    if (tob[1] > -14) tob = [tob[0], -14];
    const col = atras ? oscuro(P.pant, 0.84) : P.pant;
    const hueso = [cad, lerp2(cad, rod, 0.5), rod, lerp2(rod, tob, 0.45), tob];
    pieza(c, contornoHueso(hueso, [19, 16, 12.5, 13, 10]), col, 5, 2);
    raya(c, [[rod[0] - 8, rod[1] - 4], [rod[0] + 2, rod[1] + 2], [rod[0] + 9, rod[1] - 3]], 1.6);
    zapatilla(c, tob[0], tob[1] + 14, atras ? oscuro(P.zapa, 0.85) : P.zapa);
  };
  pierna(-12, -a, true); pierna(12, a, false);
  const B = posesXY(pose, t, W, sh, { bA: G.bA, bB: G.bB });
  const hA = [-W + 8, sh + 12], hD = [W - 8, sh + 12];
  const manga = P.guardapolvo || P.chaqueta || P.remera;
  const larga = !!(P.guardapolvo || P.chaqueta || P.mangaLarga);
  const brazo = (h, b, atras) => {
    const col = atras ? oscuro(manga, 0.86) : manga, piel = atras ? oscuro(P.piel, 0.9) : P.piel;
    const hueso = [h, lerp2(h, b.codo, 0.5), b.codo, lerp2(b.codo, b.mano, 0.5), b.mano];
    if (larga) {
      pieza(c, contornoHueso(hueso, [13.5, 12, 10, 10.5, 9]), col, 4, 2);
      raya(c, [lerp2(b.codo, h, 0.15), b.codo, lerp2(b.codo, b.mano, 0.12)], 1.5);
      if (P.puno) { const p1 = lerp2(b.codo, b.mano, 0.82); pieza(c, contornoHueso([p1, lerp2(p1, b.mano, 0.5), b.mano], [10, 10, 9.5]), P.puno, 2, 1); }
    } else {
      pieza(c, contornoHueso(hueso, [11, 10, 8.5, 9, 7]), piel, 3, 1, 0.88);
      const p1 = lerp2(h, b.codo, 0.6);
      pieza(c, contornoHueso([h, lerp2(h, p1, 0.5), p1], [14, 13.5, 12.5]), col, 3, 2);
    }
    manoAnime(c, b.mano, b.codo, P, atras, pose === 'puno' && !atras);
  };
  brazo(hA, B.atras, true);
  torsoAnime(c, P, G, sh, W, o);
  // cuello
  pieza(c, [[-8, G.menton - 6], [8, G.menton - 8], [10, sh + 2], [-10, sh + 2]], oscuro(P.piel, 0.86), 2, 0);
  raya(c, [[-7, sh - 6], [-2, sh - 1]], 1.4, 'rgba(80,40,30,0.45)');
  c.save(); c.translate(o.mira ? 3 : 0, hc); c.rotate(o.inclina || 0); c.scale(G.hs, G.hs);
  cabezaAnime(c, P, o, t);
  c.restore();
  brazo(hD, B.adelante, false);
  if (o.sostiene) boleadora(c, B.adelante.mano[0] + 8, B.adelante.mano[1] - 6, 0.5, t, o.sostiene === 'abierta');
  c.restore();
};

function zapatilla(c, x, y, col) {
  pieza(c, mov([[-14, -4], [-12, -16], [0, -22], [14, -20], [26, -14], [34, -8], [36, -2, 1], [-14, -2, 1]], x, y), col, 4, 2);
  pieza(c, mov([[-15, -4], [36, -4], [36, 1, 1], [32, 3], [-12, 3], [-16, 1, 1]], x, y), '#f4f4f6', 2, 1, 0.85);
  raya(c, mov([[2, -19], [8, -15], [14, -17]], x, y), 1.6, 'rgba(255,255,255,0.9)');
  raya(c, mov([[6, -21], [12, -17], [18, -18]], x, y), 1.6, 'rgba(255,255,255,0.9)');
}

function manoAnime(c, p, codo, P, atras, puno) {
  const ang = Math.atan2(p[1] - codo[1], p[0] - codo[0]) - Math.PI / 2;
  c.save(); c.translate(p[0], p[1]); c.rotate(ang);
  const piel = atras ? oscuro(P.piel, 0.9) : P.piel;
  if (puno) {
    pieza(c, [[-8, -2], [-10, 8], [-8, 16], [0, 19], [8, 16], [10, 7], [8, -2]], P.guantes || piel, 2, 1, 0.85);
    for (const x of [-4, 1, 6]) raya(c, [[x, 9], [x, 15]], 1.3);
  } else {
    pieza(c, [[-7, -1], [-9, 9], [-9, 18], [-6, 25], [-1, 27], [4, 25], [8, 18], [9, 8], [7, -1]], P.guantes && !atras ? P.guantes : piel, 2, 1, 0.85);
    if (P.guantes) pieza(c, [[-8, 14], [-7, 24], [0, 27], [6, 24], [8, 14], [0, 17]], piel, 1, 1, 0.88);
    for (const x of [-3.5, 1, 5]) raya(c, [[x, 17], [x * 1.1, 24]], 1.2);
    pieza(c, [[6, 3], [12, 8], [13, 15], [10, 17], [7, 11]], P.guantes || piel, 1, 1, 0.85);
  }
  c.restore();
}

function torsoAnime(c, P, G, sh, W, o) {
  const cint = G.cint, cad = G.cad;
  const cuerpo = [[-9, sh - 8], [-26, sh - 4], [-W, sh + 8], [-W - 3, sh + 30], [-W + 4, sh + 62], [-W * 0.72, cint], [-W * 0.8, cad + 10, 1], [W * 0.8, cad + 10, 1], [W * 0.72, cint], [W - 4, sh + 62], [W + 3, sh + 30], [W, sh + 8], [26, sh - 4], [9, sh - 8]];
  if (P.guardapolvo) {
    pieza(c, [[-10, sh - 8], [-28, sh - 4], [-W - 2, sh + 8], [-W - 6, sh + 40], [-W - 14, cad + 96, 1], [W + 14, cad + 96, 1], [W + 6, sh + 40], [W + 2, sh + 8], [28, sh - 4], [10, sh - 8]], P.guardapolvo, 7, 3);
    pieza(c, [[-12, sh - 6], [12, sh - 6], [11, cad + 8], [-11, cad + 8]], P.remera, 3, 1);
    pieza(c, [[-12, sh - 6], [-2, sh + 34, 1], [-22, sh + 8]], P.guardapolvo, 2, 1);
    pieza(c, [[12, sh - 6], [2, sh + 34, 1], [22, sh + 8]], P.guardapolvo, 2, 1);
    pieza(c, [[W - 22, sh + 52], [W - 8, sh + 52], [W - 8, sh + 68], [W - 22, sh + 68]], '#4a7ad0', 1, 1);
    raya(c, [[16, sh + 50], [18, cad + 40], [16, cad + 90]], 1.4);
    raya(c, [[-W + 6, cint + 10], [-W + 14, cad + 30]], 1.4);
    return;
  }
  pieza(c, cuerpo, P.remera, 6, 2);
  if (P.chaqueta) {
    const panel = (s) => [[s * 9, sh - 8], [s * 26, sh - 4], [s * W, sh + 8], [s * (W + 3), sh + 30], [s * (W - 4), sh + 62], [s * W * 0.72, cint], [s * W * 0.8, cad + 10, 1], [s * 12, cad + 10, 1], [s * 8, sh + 40], [s * 11, sh + 6]];
    pieza(c, panel(-1), P.chaqueta, 5, 2); pieza(c, panel(1), P.chaqueta, 5, 2);
    if (P.raya) for (const s of [-1, 1]) pieza(c, [[s * 9.5, sh + 50, 1], [s * (W + 1), sh + 48, 1], [s * (W + 0.8), sh + 57, 1], [s * 9, sh + 58, 1]], P.raya, 1, 1, 0.88);
    if (P.ribete) for (const s of [-1, 1]) raya(c, [[s * 11, sh + 6], [s * 8, sh + 40], [s * 12, cad + 8]], 3.2, P.ribete);
    for (const s of [-1, 1]) pieza(c, [[s * 9, sh - 8], [s * 22, sh - 20], [s * 26, sh - 4], [s * 14, sh + 6]], oscuro(P.chaqueta, 0.9), 2, 1);
    raya(c, [[-W * 0.7, cint - 4], [-W * 0.55, cint + 6], [-W * 0.6, cint + 18]], 1.5);
    raya(c, [[W * 0.62, cint - 6], [W * 0.5, cint + 4]], 1.5);
  } else {
    if (P.raya) { c.save(); c.beginPath(); spline(c, cuerpo); c.clip(); c.fillStyle = P.raya; c.fillRect(-W - 6, sh + 40, W * 2 + 12, 10); c.restore(); }
    raya(c, [[-6, sh - 6], [0, sh + 4], [6, sh - 6]], 1.6);
    raya(c, [[-W * 0.6, cint - 2], [-W * 0.4, cint + 10]], 1.5);
  }
  if (P.delantal) pieza(c, [[-W * 0.66, sh + 50], [W * 0.66, sh + 50], [W * 0.74, cad + 40], [0, cad + 46], [-W * 0.74, cad + 40]], P.delantal, 4, 2);
  if (!P.delantal) pieza(c, [[-W * 0.8, cad + 4], [W * 0.8, cad + 4], [W * 0.8, cad + 12, 1], [-W * 0.8, cad + 12, 1]], '#3a2a22', 1, 1);
  if (o.mochila) raya(c, [[-W + 16, sh - 2], [-W + 8, sh + 46], [-W + 12, sh + 96]], 6, '#6a4220');
}

// ---- cabeza (coordenadas de diseño: cara ~64 de ancho, mirando a la derecha en 3/4) ----
const CARA = [[-31, -22], [-31, 6], [-27, 22], [-14, 36], [5, 47, 1], [20, 37], [30, 19], [33, -4], [31, -24], [18, -40], [0, -45], [-19, -41]];
function cabezaAnime(c, P, o, t) {
  const expr = o.expr || 'normal';
  const pest = (Math.sin(t * 0.9 + (o.semilla || 0)) > 0.985) || o.ojos === 'cerrado';
  peloAtras(c, P);
  // oreja
  pieza(c, [[-29, -4], [-38, -10], [-41, 2], [-36, 15], [-28, 14]], P.piel, 2, 1, 0.86);
  raya(c, [[-33, -3], [-37, 3], [-33, 9]], 1.3, 'rgba(120,60,50,0.5)');
  // cara
  cel(c, sp(CARA), P.piel, -5, 2, LINEA, 0.88);
  c.save(); c.beginPath(); spline(c, CARA); c.clip();
  c.fillStyle = oscuro(P.piel, 0.85);
  c.beginPath(); spline(c, [[-34, -50], [34, -50], [34, -18], [18, -12], [0, -16], [-18, -12], [-34, -16]]); c.fill();
  c.beginPath(); spline(c, [[-34, 20], [-26, 26], [-12, 40], [-20, 50], [-36, 40]]); c.fill();
  c.restore();
  // rubor: rayitas
  c.strokeStyle = 'rgba(240,110,120,0.55)'; c.lineWidth = 1.4;
  for (const [bx, by] of [[-20, 22], [21, 22]]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(bx + i * 4 - 4, by + 3); c.lineTo(bx + i * 4, by - 2); c.stroke(); }
  // ojos
  let est = pest ? 'cerrado' : ({ feliz: 'feliz', risa: 'feliz', sorpresa: 'sorpresa', decidido: 'decidido', enojado: 'enojado', llanto: 'llanto', dormido: 'cerrado', triste: 'triste' }[expr] || 'normal');
  if (expr === 'feliz' && (o.boca || 0) < 0.05 && !pest) est = 'normal';
  const ad = P.adulto ? 0.88 : 1;
  ojoAnime(c, -13, 6, 14 * ad, 17 * ad, P.ojos, est, -1, o.mirar || 0, P.piel);
  ojoAnime(c, 16, 6, 16 * ad, 18 * ad, P.ojos, est, 1, o.mirar || 0, P.piel);
  // nariz
  raya(c, [[7, 17], [9, 24], [6, 26]], 1.6, 'rgba(110,60,50,0.75)');
  // boca
  bocaAnime(c, 7, 34, expr, o.boca || 0);
  if (P.bigote) pieza(c, [[-6, 30], [6, 26], [18, 30], [10, 33], [6, 31], [0, 33]], P.bigote, 1, 1);
  peloAdelante(c, P, expr);
  if (P.anteojos) {
    c.strokeStyle = '#5a2e1a'; c.lineWidth = 2;
    c.beginPath(); spline(c, [[-24, -2], [-4, -4], [-3, 14], [-22, 16]]); c.stroke();
    c.beginPath(); spline(c, [[3, -4], [28, -2], [28, 15], [4, 15]]); c.stroke();
    c.beginPath(); c.moveTo(-3, 1); c.lineTo(3, 0); c.stroke();
  }
}
function ojoAnime(c, x, y, w, h, iris, est, lado, mirar, piel) {
  // lado: 1 = ojo de la derecha (rabillo a la derecha), -1 = izquierdo
  const ex = (k) => x + lado * k;
  if (est === 'cerrado') { raya(c, [[ex(-w * 0.5), y + 2], [x, y + h * 0.25], [ex(w * 0.55), y]], 3, '#1a1220'); return; }
  if (est === 'feliz' || est === 'llanto') {
    raya(c, [[ex(-w * 0.55), y + 4], [x, y - h * 0.3], [ex(w * 0.55), y + 3]], 3.4, '#1a1220');
    if (est === 'llanto') { c.fillStyle = 'rgba(150,215,255,0.95)'; c.beginPath(); spline(c, [[ex(w * 0.5), y + 6], [ex(w * 0.62), y + 16], [ex(w * 0.4), y + 16]]); c.fill(); }
    return;
  }
  const blanco = [[ex(-w * 0.5), y + 3, 1], [ex(-w * 0.2), y - h * 0.45], [ex(w * 0.3), y - h * 0.5], [ex(w * 0.6), y - h * 0.2, 1], [ex(w * 0.45), y + h * 0.35], [x, y + h * 0.48], [ex(-w * 0.35), y + h * 0.3]];
  c.save(); c.beginPath(); spline(c, blanco); c.fillStyle = '#fdfdff'; c.fill(); c.clip();
  const esc = est === 'sorpresa' ? 0.62 : 1;
  const ix = x + mirar * 2.5 + lado * 0.5, iy = y + 1.5, irx = w * 0.36 * esc, iry = h * 0.47 * esc;
  const g = c.createLinearGradient(ix, iy - iry, ix, iy + iry);
  g.addColorStop(0, oscuro(iris, 0.3)); g.addColorStop(0.5, oscuro(iris, 0.75)); g.addColorStop(0.78, iris); g.addColorStop(1, claro(iris, 0.55));
  c.fillStyle = g; c.beginPath(); spline(c, [[ix, iy - iry], [ix + irx, iy - iry * 0.1], [ix + irx * 0.85, iy + iry * 0.7], [ix, iy + iry], [ix - irx * 0.85, iy + iry * 0.7], [ix - irx, iy - iry * 0.1]]); c.fill();
  c.fillStyle = '#100a16'; c.beginPath(); spline(c, [[ix, iy - iry * 0.55], [ix + irx * 0.42, iy - iry * 0.05], [ix, iy + iry * 0.4], [ix - irx * 0.42, iy - iry * 0.05]]); c.fill();
  c.fillStyle = 'rgba(30,20,50,0.35)'; c.beginPath(); spline(c, [[x - w, y - h], [x + w, y - h], [x + w, y - h * 0.2], [x, y - h * 0.1], [x - w, y - h * 0.2]]); c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath(); spline(c, [[ix - irx * 0.55, iy - iry * 0.6], [ix - irx * 0.05, iy - iry * 0.55], [ix - irx * 0.1, iy - iry * 0.2], [ix - irx * 0.6, iy - iry * 0.25]]); c.fill();
  c.beginPath(); spline(c, [[ix + irx * 0.3, iy + iry * 0.35], [ix + irx * 0.55, iy + iry * 0.38], [ix + irx * 0.45, iy + iry * 0.6]]); c.fill();
  c.restore();
  // párpado superior: trazo grueso que se afina hacia adentro, con rabillo
  const arriba = [[ex(-w * 0.55), y + 3], [ex(-w * 0.2), y - h * 0.47], [ex(w * 0.3), y - h * 0.54], [ex(w * 0.66), y - h * 0.22], [ex(w * 0.8), y - h * 0.02]];
  const grosor = [0.6, 1.6, 2.6, 3.0, 1.2];
  const ida = arriba.map((p, i) => [p[0], p[1] - grosor[i]]), vuelta = arriba.map((p, i) => [p[0], p[1] + grosor[i] * 0.6]).reverse();
  c.fillStyle = '#18101e'; c.beginPath(); spline(c, ida.concat(vuelta)); c.fill();
  raya(c, [[ex(w * 0.5), y + h * 0.3], [ex(w * 0.25), y + h * 0.47], [ex(-w * 0.05), y + h * 0.5]], 1.3, '#2a1e2a');
  if (est === 'decidido' || est === 'enojado' || est === 'triste') {
    const k = est === 'enojado' ? 0.15 : est === 'triste' ? -0.2 : 0.4;
    const yIn = y - h * (est === 'triste' ? 0.9 : k), yOut = y - h * (est === 'triste' ? 0.3 : 0.95);
    c.fillStyle = piel; c.beginPath();
    spline(c, [[ex(-w * 0.8), y - h * 1.4, 1], [ex(w * 0.95), y - h * 1.4, 1], [ex(w * 0.95), yOut, 1], [ex(-w * 0.8), yIn, 1]]); c.fill();
    c.beginPath(); c.moveTo(ex(w * 0.85), yOut); c.lineTo(ex(-w * 0.6), yIn); c.lineWidth = 3; c.strokeStyle = '#18101e'; c.stroke();
  }
  // ceja
  const cy = y - h * 0.95, inc = { decidido: 5, enojado: 7, triste: -5, sorpresa: -4 }[est] || 0;
  c.fillStyle = '#3a2418';
  c.beginPath(); spline(c, [[ex(-w * 0.5), cy + inc], [ex(0), cy - 3 - (inc < 0 ? 2 : 0)], [ex(w * 0.7), cy - 1 - inc * 0.3, 1], [ex(0), cy - 0.5], [ex(-w * 0.5), cy + inc + 2, 1]]); c.fill();
}
function bocaAnime(c, x, y, expr, ab) {
  if (expr === 'sorpresa') { pieza(c, mov([[0, -4], [4, 0], [0, 5], [-4, 0]], x, y), '#6a1f2c', 1, 1); return; }
  if (ab > 0.08 || expr === 'grito' || expr === 'risa') {
    const a = Math.max(ab, expr === 'grito' ? 1 : expr === 'risa' ? 0.75 : 0);
    const w = expr === 'feliz' || expr === 'risa' ? 9 : 7, h = 3 + a * 8;
    pieza(c, mov([[-w, -1, 1], [0, 0], [w, -2, 1], [w * 0.5, h * 0.8], [0, h], [-w * 0.6, h * 0.7]], x, y), '#6a1f2c', 1, 1, 0.85);
    c.fillStyle = '#ffffff'; c.beginPath(); spline(c, mov([[-w * 0.8, -0.5, 1], [w * 0.8, -1.5, 1], [w * 0.6, 2], [-w * 0.6, 2.5]], x, y)); c.fill();
    c.fillStyle = '#e4707e'; c.beginPath(); spline(c, mov([[-w * 0.4, h * 0.75], [0, h * 0.5], [w * 0.4, h * 0.7], [0, h * 0.95]], x, y)); c.fill();
    return;
  }
  if (expr === 'triste' || expr === 'llanto') { raya(c, mov([[-6, 2], [0, -1], [6, 2]], x, y), 2, '#3a1e24'); return; }
  if (expr === 'feliz') { raya(c, mov([[-8, -2], [0, 3], [8, -3]], x, y), 2.2, '#3a1e24'); return; }
  if (expr === 'decidido' || expr === 'enojado') { raya(c, mov([[-6, 0], [6, -1]], x, y), 2.2, '#3a1e24'); return; }
  raya(c, mov([[-5, 0], [1, 1.5], [6, -1]], x, y), 2, '#3a1e24');
}

// ---- pelo ----
function peloEspalda(c, P) {
  if (P.peinado === 'largo') pieza(c, [[-30, -36], [-42, 0], [-46, 60], [-44, 120], [-38, 168, 1], [-20, 150], [-6, 176, 1], [8, 150], [24, 164, 1], [32, 110], [36, 40], [34, -30], [0, -50]], P.pelo, 6, 3);
  if (P.peinado === 'cola') { pieza(c, [[-26, -40], [-48, -34], [-60, -8], [-58, 30], [-50, 66], [-44, 92, 1], [-40, 60], [-38, 20], [-30, -10], [-20, -30]], P.pelo, 5, 3); pieza(c, [[-34, -38], [-24, -42], [-22, -32], [-32, -28]], '#e86a8a', 1, 1); }
}
function peloAtras(c, P) {
  const col = P.pelo;
  if (P.peinado === 'puntas') pieza(c, [[-26, -42], [-44, -32], [-56, -20, 1], [-44, -12], [-54, 2, 1], [-42, 4], [-46, 20, 1], [-34, 16], [-32, 32, 1], [-24, 22], [-14, 0], [0, -44]], col, 5, 3);
  else if (P.peinado === 'erizo') pieza(c, [[-28, -8], [-54, -4, 1], [-40, -22], [-62, -40, 1], [-36, -42], [-42, -70, 1], [-16, -56], [-6, -86, 1], [8, -58], [30, -76, 1], [28, -48], [50, -46, 1], [34, -28], [30, -12]], col, 6, 3);
  else if (P.peinado === 'largo' || P.peinado === 'cola') pieza(c, [[-34, 8], [-38, -28], [-24, -48], [2, -54], [26, -46], [38, -24], [36, 10], [0, -10]], col, 5, 3);
  else pieza(c, [[-32, 10], [-38, -18], [-26, -42], [0, -48], [24, -42], [34, -20], [32, 4], [0, -16]], col, 5, 3);
}
function peloAdelante(c, P) {
  const col = P.pelo, brillo = (pts) => { c.fillStyle = 'rgba(255,255,255,0.28)'; c.beginPath(); spline(c, pts); c.fill(); };
  if (P.peinado === 'puntas') {
    pieza(c, [[-32, -30], [-33, -4, 1], [-25, -16], [-19, 4, 1], [-12, -14], [-4, 3, 1], [2, -14], [10, 0, 1], [15, -16], [22, -2, 1], [27, -16], [34, 4, 1], [35, -30], [0, -40]], col, 3, 2);
    mechon(c, [29, -22], [35, 16], 3, 4, col);
    if (P.gorra) gorraAnime(c, P.gorra);
    return;
  }
  if (P.peinado === 'erizo') {
    pieza(c, [[-33, -26], [-32, 4, 1], [-23, -12], [-13, 9, 1], [-6, -14], [3, 6, 1], [8, -16], [17, 2, 1], [23, -18], [32, -1, 1], [35, -28], [12, -46], [-14, -46]], col, 4, 2);
    brillo([[-14, -40], [8, -44], [2, -38], [-12, -36]]);
    return;
  }
  if (P.peinado === 'largo') {
    pieza(c, [[-36, 14, 1], [-38, -24], [-24, -48], [0, -54], [24, -48], [37, -26], [37, 18, 1], [30, -12], [18, -28], [8, -30], [3, -10, 1], [-3, -28], [-18, -28], [-29, -10]], col, 4, 2);
    brillo([[-20, -42], [4, -48], [-4, -42], [-18, -38]]);
    return;
  }
  if (P.peinado === 'cola') {
    pieza(c, [[-35, 6, 1], [-37, -26], [-22, -48], [2, -54], [26, -46], [37, -24], [35, 8, 1], [28, -16], [10, -26], [-6, -22], [-20, -14], [-29, -2]], col, 4, 2);
    brillo([[-18, -42], [6, -48], [-2, -42], [-16, -38]]);
    return;
  }
  pieza(c, [[-33, 0, 1], [-35, -22], [-22, -40], [2, -44], [24, -38], [33, -20], [32, 2, 1], [24, -16], [6, -22], [-14, -18], [-26, -8]], col, 3, 2);
  if (P.boina) pieza(c, [[-38, -28], [-30, -48], [-2, -58], [30, -54], [44, -40], [36, -30], [6, -32]], P.boina, 5, 3);
}
function gorraAnime(c, col) {
  pieza(c, [[-35, -26, 1], [-34, -42], [-22, -56], [0, -62], [22, -56], [36, -40], [37, -27, 1], [12, -33], [-12, -32]], col, 5, 3);
  pieza(c, [[-6, -33], [-6, -50], [6, -60], [24, -54], [34, -38], [35, -29, 1], [14, -33, 1]], '#ffffff', 2, 1, 0.9);
  pieza(c, [[-4, -32, 1], [18, -37], [44, -36], [62, -29], [60, -24, 1], [34, -24], [10, -27]], oscuro(col, 0.86), 2, 2);
  const sx = 14, sy = -46;
  c.strokeStyle = '#d08a10'; c.lineWidth = 1.4;
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.beginPath(); c.moveTo(sx + Math.cos(a) * 3.5, sy + Math.sin(a) * 3.5); c.lineTo(sx + Math.cos(a) * (i % 2 ? 6 : 7.5), sy + Math.sin(a) * (i % 2 ? 6 : 7.5)); c.stroke(); }
  c.fillStyle = '#ffc928'; c.beginPath(); spline(c, [[sx, sy - 3.8], [sx + 3.8, sy], [sx, sy + 3.8], [sx - 3.8, sy]]); c.fill(); c.stroke();
}

// ================= CRIATURAS (una silueta cada una) =================
function ojoBicho(c, x, y, rx, ry, iris, st) {
  const est = st.ojos || (Math.sin(st.t * 0.8 + 1.7) > 0.986 ? 'cerrado' : 'normal');
  if (est === 'cerrado') { raya(c, [[x - rx, y], [x, y + ry * 0.4], [x + rx, y]], 2.6, '#1a1220'); return; }
  if (est === 'feliz' || est === 'llanto') { raya(c, [[x - rx, y + 2], [x, y - ry * 0.6], [x + rx, y + 2]], 2.8, '#1a1220'); return; }
  pieza(c, [[x, y - ry], [x + rx, y - ry * 0.1], [x + rx * 0.8, y + ry * 0.75], [x, y + ry], [x - rx * 0.8, y + ry * 0.75], [x - rx, y - ry * 0.1]], '#18121e', 0, 0, 1);
  c.fillStyle = iris; c.globalAlpha = 0.85; c.beginPath(); spline(c, [[x - rx * 0.55, y + ry * 0.4], [x, y + ry * 0.2], [x + rx * 0.55, y + ry * 0.4], [x, y + ry * 0.85]]); c.fill(); c.globalAlpha = 1;
  c.fillStyle = '#fff'; c.beginPath(); spline(c, [[x - rx * 0.45, y - ry * 0.55], [x + rx * 0.1, y - ry * 0.6], [x + rx * 0.05, y - ry * 0.15], [x - rx * 0.45, y - ry * 0.15]]); c.fill();
  c.beginPath(); spline(c, [[x + rx * 0.3, y + ry * 0.25], [x + rx * 0.5, y + ry * 0.3], [x + rx * 0.4, y + ry * 0.5]]); c.fill();
}
function bocaBicho(c, pts, st) {
  if ((st.boca || 0) > 0.1) {
    const [a, b] = [pts[0], pts[pts.length - 1]], m = lerp2(a, b, 0.5);
    pieza(c, [[a[0], a[1], 1], [m[0], m[1] - 1], [b[0], b[1], 1], [m[0] + 2, m[1] + 6 + st.boca * 8], [a[0] + 4, a[1] + 4]], '#6a1f2c', 1, 1);
  } else raya(c, pts, 2.2, '#2a1620');
}

dibLagartija = function (c, st, e) {
  const t = st.t, sc = [1, 1.3, 1.75][e];
  const col = ['#ff8a2c', '#f2632a', '#cf3a20'][e], vientre = '#ffe2a6', osc = oscuro(col, 0.8);
  c.save(); c.scale(sc, sc);
  sombraPiso(c, 0, 0, 62, 10);
  const r = Math.sin(t * 3) * 1.5, ct = Math.sin(t * 2.2) * 4;
  if (e >= 1) { const ab = Math.sin(t * (st.vuela ? 10 : 2)) * (st.vuela ? 0.4 : 0.06); c.save(); c.translate(-6, -60 + r); c.rotate(-0.3 + ab); pieza(c, [[0, 0], [-20, -40], [-30, -78 - e * 14, 1], [-36, -50], [-60, -54 - e * 10, 1], [-46, -30], [-62, -16, 1], [-30, -6]], e === 2 ? '#7a1a10' : '#b8401c', 4, 3); c.restore(); }
  const punta = [-94, -98 + ct];
  pieza(c, [[-20, -46 + r], [-50, -48], [-76, -62], [punta[0] + 4, punta[1] + 10], [punta[0], punta[1], 1], [punta[0] + 10, punta[1] + 6], [-64, -56], [-44, -32], [-18, -26 + r]], col, 5, 4);
  llama(c, punta[0], punta[1], 15 + e * 4, t, st.llamaFuerte || 1);
  pieza(c, [[-24, -26], [-12, -24], [-8, -10], [-2, -2], [-4, 0, 1], [-26, 0, 1], [-26, -12]], osc, 2, 2);
  pieza(c, [[-28, -32 + r], [-22, -54 + r], [-2, -64 + r], [22, -62 + r], [38, -50 + r], [42, -30], [34, -14], [12, -8], [-14, -10], [-28, -18]], col, 7, 5);
  c.save(); c.beginPath(); spline(c, [[-28, -32 + r], [-22, -54 + r], [-2, -64 + r], [22, -62 + r], [38, -50 + r], [42, -30], [34, -14], [12, -8], [-14, -10], [-28, -18]]); c.clip();
  c.fillStyle = vientre; c.beginPath(); spline(c, [[2, -48 + r], [24, -50 + r], [38, -38], [34, -16], [14, -10], [-2, -22]]); c.fill(); c.restore();
  for (const [x, y] of [[-18, -56], [-4, -64], [12, -64]]) pieza(c, [[x - 6, y + 3 + r], [x + 1, y - 10 + r, 1], [x + 7, y + 3 + r]], '#ffd23a', 1, 1);
  pieza(c, [[20, -24], [32, -28], [36, -12], [44, -3], [46, 0, 1], [22, 0, 1], [20, -10]], col, 3, 2);
  raya(c, [[28, -2], [30, 0]], 1.4); raya(c, [[36, -2], [38, 0]], 1.4);
  pieza(c, [[30, -44 + r], [42, -40 + r], [48, -30 + r], [46, -24 + r], [38, -28 + r]], col, 2, 1);
  const hx = 0, hy = r;
  pieza(c, [[14, -50 + hy], [24, -70 + hy], [44, -74 + hy], [52, -62 + hy], [40, -44 + hy]], col, 3, 2);
  if (e >= 1) for (const [x, k] of [[36, 1], [54, 1.15]]) pieza(c, [[x - 5, hy - 98], [x - 10, hy - 118 - e * 8 * k, 1], [x + 4, hy - 100]], '#3b2b2b', 1, 1);
  const cabeza = [[24, -72], [28, -92], [44, -104], [64, -104], [80, -96], [95, -86], [99, -76], [92, -67], [74, -63], [52, -60], [34, -62]].map((p) => [p[0] + hx, p[1] + hy, p[2]]);
  pieza(c, cabeza, col, 5, 4);
  c.save(); c.beginPath(); spline(c, cabeza); c.clip(); c.fillStyle = vientre; c.beginPath(); spline(c, [[50, -66 + hy], [80, -70 + hy], [98, -72 + hy], [96, -60 + hy], [60, -56 + hy]]); c.fill(); c.restore();
  ojoBicho(c, 52, -86 + hy, 7, 10, e === 2 ? '#ffc020' : '#c86a10', st);
  ojoBicho(c, 72, -85 + hy, 8, 11, e === 2 ? '#ffc020' : '#c86a10', st);
  raya(c, [[44, -98 + hy], [52, -100 + hy], [60, -97 + hy]], 2, '#6a2a10');
  c.fillStyle = OL; c.beginPath(); spline(c, [[93, -82 + hy], [95, -80 + hy], [93, -79 + hy]]); c.fill();
  bocaBicho(c, [[70, -70 + hy], [84, -71 + hy], [96, -74 + hy]], st);
  c.restore();
};

dibAjolote = function (c, st, e) {
  const t = st.t, sc = [1, 1.3, 1.7][e];
  const col = ['#8fcaff', '#4c7fd6', '#6a4cba'][e], panza = ['#d8eeff', '#b6d0ff', '#c8b8f0'][e], agal = ['#ff8ab4', '#c66aff', '#ff5ad2'][e];
  c.save(); c.scale(sc, sc);
  sombraPiso(c, 0, 0, 66, 10);
  const r = Math.sin(t * 2.6) * 1.5, ola = Math.sin(t * 4) * 5;
  pieza(c, [[-24, -42 + r], [-60, -58 + ola], [-100, -54 + ola], [-120, -42 + ola, 1], [-98, -30], [-60, -22], [-26, -22 + r]], claro(col, 0.3), 4, 3);
  raya(c, [[-36, -34], [-70, -42 + ola * 0.6], [-104, -42 + ola]], 1.4);
  pieza(c, [[-20, -14], [-8, -14], [-6, -2], [-2, 0, 1], [-22, 0, 1], [-24, -8]], oscuro(col, 0.85), 2, 1);
  const cuerpo = [[-34, -30 + r], [-24, -52 + r], [4, -58 + r], [30, -52 + r], [42, -36], [36, -16], [10, -10], [-20, -12], [-34, -20]];
  pieza(c, cuerpo, col, 6, 4);
  c.save(); c.beginPath(); spline(c, cuerpo); c.clip(); c.fillStyle = panza; c.beginPath(); spline(c, [[-20, -24], [10, -30], [40, -26], [36, -8], [-20, -8]]); c.fill();
  if (e >= 1) { c.fillStyle = e === 1 ? '#a64ad8' : '#3ad0a0'; for (const [x, y] of [[-24, -44], [-6, -50], [14, -48], [-14, -36]]) { c.beginPath(); spline(c, [[x - 4, y], [x, y - 4], [x + 4, y], [x, y + 4]]); c.fill(); } }
  c.restore();
  pieza(c, [[24, -14], [36, -14], [40, -2], [44, 0, 1], [24, 0, 1], [22, -8]], col, 2, 1);
  const fronda = (x0, y0, ang, L) => {
    const a2 = ang + Math.sin(t * 3 + x0) * 0.08, a3 = a2 + 0.35;
    const base = [x0, y0], mid = [x0 + Math.cos(a2) * L * 0.55, y0 + Math.sin(a2) * L * 0.55], tip = [mid[0] + Math.cos(a3) * L * 0.5, mid[1] + Math.sin(a3) * L * 0.5];
    const hueso = [base, lerp2(base, mid, 0.5), mid, lerp2(mid, tip, 0.5), tip];
    pieza(c, contornoHueso(hueso, [4.5, 6, 5.5, 4, 1.2]), agal, 2, 1);
    c.strokeStyle = oscuro(agal, 0.7); c.lineWidth = 1.2;
    for (let i = 1; i < 4; i++) { const p = hueso[i], q = hueso[i + 1], ang2 = Math.atan2(q[1] - p[1], q[0] - p[0]);
      for (const sgn of [-1, 1]) { c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + Math.cos(ang2 + sgn * 1.0) * 6, p[1] + Math.sin(ang2 + sgn * 1.0) * 6); c.stroke(); } }
  };
  const L = 24 + e * 8, hy = r;
  fronda(24, -78 + hy, -2.4, L); fronda(20, -66 + hy, -2.9, L * 0.9); fronda(22, -54 + hy, 2.7, L * 0.8);
  const cabeza = [[12, -60 + hy], [20, -84 + hy], [46, -96 + hy], [74, -92 + hy], [92, -76 + hy], [94, -58 + hy], [82, -44 + hy], [56, -38 + hy], [30, -42 + hy], [16, -50 + hy]];
  pieza(c, cabeza, col, 6, 4);
  c.save(); c.beginPath(); spline(c, cabeza); c.clip(); c.fillStyle = panza; c.beginPath(); spline(c, [[24, -48 + hy], [60, -54 + hy], [96, -52 + hy], [80, -34 + hy], [30, -34 + hy]]); c.fill(); c.restore();
  fronda(70, -90 + hy, -1.2, L); fronda(84, -82 + hy, -0.7, L * 0.9); fronda(90, -68 + hy, -0.2, L * 0.8);
  if (e === 2) pieza(c, [[40, -94 + hy], [44, -114 + hy, 1], [52, -98 + hy], [60, -118 + hy, 1], [66, -96 + hy]], '#ffd23a', 1, 1);
  ojoBicho(c, 42, -72 + hy, 5.5, 7, e === 2 ? '#ff60c0' : '#2a4a90', st);
  ojoBicho(c, 74, -71 + hy, 6, 7.5, e === 2 ? '#ff60c0' : '#2a4a90', st);
  bocaBicho(c, [[40, -56 + hy], [58, -50 + hy], [80, -56 + hy]], st);
  c.strokeStyle = 'rgba(255,120,160,0.55)'; c.lineWidth = 1.3;
  for (const bx of [32, 84]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(bx + i * 3, -60 + hy); c.lineTo(bx + i * 3 + 3, -64 + hy); c.stroke(); }
  c.restore();
};

dibHornero = function (c, st, e) {
  const t = st.t, sc = [1, 1.3, 1.75][e];
  const col = '#bf6a36', espalda = '#8c4b25', panza = '#f3dcb8';
  c.save(); c.scale(sc, sc);
  sombraPiso(c, 0, 0, 34, 7);
  const vuela = st.vuela, salto = vuela ? 40 + Math.sin(t * 3) * 8 : Math.abs(Math.sin(t * 5)) * (st.saltitos ? 10 : 0);
  c.translate(0, -salto);
  const r = Math.sin(t * 3) * 1.2;
  if (!vuela) for (const x of [-4, 8]) { raya(c, [[x, -24], [x - 1, -10], [x, -2]], 2.6, '#6a4a3a'); raya(c, [[x - 5, 0], [x + 5, 0]], 2.2, '#6a4a3a'); }
  pieza(c, [[-18, -50 + r], [-40, -70], [-52, -88, 1], [-36, -84], [-12, -62 + r]], espalda, 2, 2);
  if (vuela) { const a = Math.sin(t * 14) * 0.6; c.save(); c.translate(-2, -56); c.rotate(-1.1 + a); pieza(c, [[0, 0], [-30, -6], [-62, -2, 1], [-52, 6], [-56, 14, 1], [-36, 12], [-10, 10]], espalda, 3, 2); c.restore(); }
  const cuerpo = [[-22, -50 + r], [-10, -66 + r], [12, -70 + r], [26, -58 + r], [27, -36], [14, -22], [-6, -20], [-20, -30]];
  pieza(c, cuerpo, col, 5, 4);
  c.save(); c.beginPath(); spline(c, cuerpo); c.clip(); c.fillStyle = panza; c.beginPath(); spline(c, [[2, -54 + r], [24, -58 + r], [30, -34], [12, -20], [-2, -28]]); c.fill(); c.restore();
  if (!vuela) { pieza(c, [[-16, -58 + r], [6, -62 + r], [16, -50 + r], [6, -38], [-14, -36], [-22, -44]], espalda, 3, 2); raya(c, [[-12, -46], [0, -44], [10, -46]], 1.3); }
  else { const a = Math.sin(t * 14) * 0.6; c.save(); c.translate(2, -56); c.rotate(-0.9 - a); pieza(c, [[0, 0], [-30, -8], [-64, -4, 1], [-54, 6], [-58, 16, 1], [-36, 14], [-10, 10]], espalda, 3, 2); c.restore(); }
  if (e === 2) { pieza(c, [[-44, -60], [-42, -100], [-24, -116], [0, -112], [18, -96], [22, -62]], '#c88648', 5, 4); pieza(c, [[-18, -62], [-18, -80], [-8, -88], [2, -80], [2, -62]], '#4a2a18', 1, 1); for (let i = 0; i < 4; i++) raya(c, [[-38, -72 - i * 9], [-10, -73 - i * 9], [16, -72 - i * 9]], 1.3); }
  const hy = r;
  const cabeza = [[12, -74 + hy], [16, -92 + hy], [30, -100 + hy], [44, -96 + hy], [50, -84 + hy], [46, -72 + hy], [32, -66 + hy], [18, -66 + hy]];
  pieza(c, cabeza, col, 4, 3);
  if (e >= 1) pieza(c, [[12, -86 + hy], [18, -104 + hy], [34, -110 + hy], [48, -100 + hy], [50, -88 + hy], [30, -94 + hy]], '#c88648', 3, 2);
  else pieza(c, [[20, -96 + hy], [26, -106 + hy, 1], [32, -98 + hy]], espalda, 1, 1);
  pieza(c, [[46, -88 + hy], [74, -82 + hy, 1], [46, -78 + hy]], '#5a4636', 1, 1);
  ojoBicho(c, 36, -86 + hy, 4.5, 6, '#7a3a10', st);
  c.restore();
};

dibRamoa = function (c, st) {
  const t = st.t, col = '#6cbd4c', cara = '#f6d4aa';
  sombraPiso(c, 0, 0, 30, 7);
  const r = Math.sin(t * 3) * 1.5;
  c.lineCap = 'round';
  c.beginPath(); spline(c, [[-16, -30], [-46, -24], [-56, -52], [-46, -80], [-30, -84], [-24, -72]], false); c.strokeStyle = OL; c.lineWidth = 9; c.stroke(); c.strokeStyle = col; c.lineWidth = 5.5; c.stroke();
  pieza(c, [[-26, -76], [-34, -96], [-18, -104, 1], [-16, -88]], '#4a9a2a', 2, 1);
  for (const x of [-10, 12]) pieza(c, [[x - 8, -14], [x + 6, -14], [x + 8, -2], [x + 10, 0, 1], [x - 10, 0, 1], [x - 10, -6]], col, 2, 1);
  const cuerpo = [[-22, -36 + r], [-16, -62 + r], [4, -68 + r], [22, -58 + r], [24, -34], [16, -14], [-14, -12], [-24, -22]];
  pieza(c, cuerpo, col, 5, 4);
  c.save(); c.beginPath(); spline(c, cuerpo); c.clip(); c.fillStyle = claro(col, 0.5); c.beginPath(); spline(c, [[-8, -50 + r], [12, -52 + r], [16, -24], [-6, -18]]); c.fill(); c.restore();
  const hy = r;
  for (const [x, f] of [[-26, -1], [32, 1]]) { pieza(c, [[x - 10 * f, -86 + hy], [x + 2 * f, -98 + hy], [x + 12 * f, -88 + hy], [x + 4 * f, -76 + hy]], col, 2, 1); pieza(c, [[x - 4 * f, -86 + hy], [x + 3 * f, -92 + hy], [x + 8 * f, -86 + hy], [x + 3 * f, -80 + hy]], cara, 1, 1); }
  const cab = [[-22, -82 + hy], [-14, -102 + hy], [6, -108 + hy], [26, -102 + hy], [32, -84 + hy], [26, -66 + hy], [4, -60 + hy], [-16, -66 + hy]];
  pieza(c, cab, col, 4, 3);
  pieza(c, [[-12, -80 + hy], [-4, -92 + hy], [6, -88 + hy], [16, -94 + hy], [26, -82 + hy], [20, -66 + hy], [4, -62 + hy], [-10, -68 + hy]], cara, 2, 1, 0.88);
  pieza(c, [[2, -106 + hy], [8, -126 + hy], [26, -128 + hy, 1], [16, -112 + hy]], '#4a9a2a', 2, 1);
  ojoBicho(c, -2, -80 + hy, 4.5, 6, '#2a5a1a', st);
  ojoBicho(c, 15, -80 + hy, 5, 6.5, '#2a5a1a', st);
  bocaBicho(c, [[0, -70 + hy], [7, -67 + hy], [14, -70 + hy]], st);
};

dibTero = function (c, st) {
  const t = st.t, p = Math.sin(t * 6) * 4;
  sombraPiso(c, 0, 0, 16, 5);
  for (const [x, d] of [[-4, p], [4, -p]]) raya(c, [[x, -30], [x - 1 + d * 0.5, -14], [x + d, 0]], 2.4, '#e88aa0');
  const cuerpo = [[-24, -38], [-8, -50], [14, -48], [24, -40], [18, -30], [-2, -28], [-28, -32, 1]];
  pieza(c, cuerpo, '#b8b8c4', 3, 2);
  c.save(); c.beginPath(); spline(c, cuerpo); c.clip(); c.fillStyle = '#fff'; c.beginPath(); spline(c, [[0, -36], [22, -40], [20, -28], [0, -28]]); c.fill(); c.restore();
  pieza(c, [[6, -48], [18, -50], [22, -38], [12, -36]], '#22222a', 1, 1);
  pieza(c, [[8, -56], [14, -66], [24, -64], [26, -54], [18, -50]], '#b8b8c4', 2, 1);
  pieza(c, [[24, -60], [36, -57, 1], [24, -55]], '#e05050', 1, 1);
  c.fillStyle = '#e02020'; c.beginPath(); spline(c, [[16, -62], [19, -60], [16, -58], [14, -60]]); c.fill();
  raya(c, [[12, -64], [2, -72], [-6, -70]], 1.8, '#202028');
};

// el registro de especies apuntaba a los dibujos viejos
for (const k of ['flamartija', 'dracobrasa', 'ignidraxx']) ESPECIES_SERIE[k].f = dibLagartija;
for (const k of ['ajolodo', 'branquiotox', 'iberaxolot']) ESPECIES_SERIE[k].f = dibAjolote;
for (const k of ['hornerito', 'arquineo', 'arquitemplillo']) ESPECIES_SERIE[k].f = dibHornero;
ESPECIES_SERIE.ramoa.f = dibRamoa;
ESPECIES_SERIE.tero.f = dibTero;
