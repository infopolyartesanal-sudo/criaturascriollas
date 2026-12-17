'use strict';
// =====================================================================================
// ===== ANIMACIONES DE BATALLA (pedido de Felipe, 05/12/2026) =====
// Felipe quería que las batallas se vean más lindas, "como en Pokémon Negro 2" pero sin copiar nada.
// Todo esto está dibujado con código, desde cero:
// - Las criaturas se mueven SIEMPRE (respiran, se balancean de arriba a abajo, las que vuelan o los
//   fantasmas flotan) y tienen sombra.
// - CÁMARA que se mueve sola, empieza con zoom sobre el rival y acompaña los ataques.
// - Cada TIPO tiene su efecto de ataque (llamas, chorro de agua, hojas, rayo, cristales, rocas que caen,
//   ondas psíquicas, espíritus, tajos, haz de dragón, brillos, viento...). Los ataques de contacto
//   hacen que la criatura salte hasta el rival.
// - Golpe: estrella, sacudón de pantalla y el rival se mueve para atrás.
// - Salen de la BOLEADORA con un destello y crecen; vuelven achicándose con luz roja.
// - Flechas que suben (rojas) o bajan (azules) cuando cambia ATAQUE, DEFENSA o VELOCIDAD.
// - Al debilitarse se hunden y se desvanecen.
// - Transición de entrada a la batalla con barras negras que se cruzan.
// =====================================================================================

// ---------- Estado de animación de cada criatura (no se guarda en la partida) ----------
const _AN = new WeakMap();
function an(m) {
  let a = _AN.get(m);
  if (!a) { a = { esc: 1, alfa: 1, dx: 0, dy: 0, tinte: null, tinteN: 0, blancoN: 0 }; _AN.set(m, a); }
  return a;
}
function resetAn(m) { _AN.delete(m); }

// Silueta de un color, guardada para no recalcularla en cada cuadro
const _silCache = new WeakMap();
function siluetaC(c, color = '#ffffff') {
  let mp = _silCache.get(c);
  if (!mp) { mp = {}; _silCache.set(c, mp); }
  return mp[color] || (mp[color] = silueta(c, color));
}
function esFlotante(m) {
  const t = tiposVis(m) || [];
  return t.includes('VOLADOR') || t.includes('FANTASMA');
}

// ---------- Efectos: partículas, cámara, sacudón, tinte de pantalla ----------
const FX = { parts: [], rayos: [], haces: [], cam: { x: 0, y: 0, z: 1 }, obj: null, sac: 0, tinte: null, tinteA: 0, tinteObj: 0, ult: 0 };
function particula(p) {
  FX.parts.push(Object.assign({ vx: 0, vy: 0, ax: 0, ay: 0, vida: 20, t: 0, tam: 3, crece: 0, rot: 0, vr: 0, alfa: 1, forma: 'circulo', color: '#ffffff' }, p));
}
function rnd(a, b) { return a + Math.random() * (b - a); }
function elegirDe(l) { return l[Math.floor(Math.random() * l.length)]; }
function actualizarFX() {
  let n = Math.min(4, tick - FX.ult);
  if (n < 0) n = 1;
  FX.ult = tick;
  for (let k = 0; k < n; k++) {
    for (const p of FX.parts) { p.t++; p.vx += p.ax; p.vy += p.ay; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.tam += p.crece; }
    FX.parts = FX.parts.filter(p => p.t < p.vida && p.tam > 0);
    for (const r of FX.rayos) r.t++;
    FX.rayos = FX.rayos.filter(r => r.t < r.vida);
    for (const h of FX.haces) h.t++;
    FX.haces = FX.haces.filter(h => h.t < h.vida);
    if (FX.sac > 0) FX.sac -= 0.5;
    FX.tinteA += (FX.tinteObj - FX.tinteA) * 0.18;
    // la cámara: se balancea despacito sola, o va hacia donde pasa la acción
    const idle = { x: Math.sin(tick / 170) * 3, y: Math.sin(tick / 230) * 1.5, z: 1.012 + Math.sin(tick / 200) * 0.012 };
    const o = FX.obj || idle, f = FX.obj ? 0.14 : 0.06;
    FX.cam.x += (o.x - FX.cam.x) * f; FX.cam.y += (o.y - FX.cam.y) * f; FX.cam.z += (o.z - FX.cam.z) * f;
  }
}
function aplicarCam(f = 1) {
  const c = FX.cam, s = FX.sac > 0 ? FX.sac : 0;
  const z = 1 + (c.z - 1) * f;
  b.translate(120, 66); b.scale(z, z);
  b.translate(-120 + (c.x + rnd(-s, s)) * f, -66 + (c.y + rnd(-s, s) * 0.6) * f);
}
// Dónde se ve en pantalla un punto del campo de batalla (para las cajitas)
function camPunto(x, y) {
  const c = FX.cam;
  return { x: (x - 120 + c.x) * c.z + 120, y: (y - 66 + c.y) * c.z + 66 };
}
function enfocar(D, z = 1.1) { FX.obj = { x: (120 - D.x) * 0.22, y: (60 - D.y) * 0.18, z }; }
function soltarCam() { FX.obj = null; }
function tintePantalla(color, a) { FX.tinte = color; FX.tinteObj = a; }

// ---------- Dónde está cada criatura ----------
function posDe(m) {
  if (!bt || !m) return null;
  if (bt.multi) {
    for (const l of ['r', 'y']) { const i = bt.L[l].indexOf(m); if (i >= 0) return Object.assign({ lado: l, i }, posMulti(l, i, bt.L[l].length)); }
    return null;
  }
  if (m === bt.rival) return { x: 144, y: 2, s: 64, lado: 'r' };
  if (m === bt.yo) return { x: 30, y: 50, s: 64, lado: 'y' };
  return null;
}
function centroDe(m) {
  const p = posDe(m);
  return p ? { x: p.x + p.s / 2, y: p.y + p.s * 0.58, s: p.s, lado: p.lado } : { x: 120, y: 56, s: 64, lado: 'r' };
}

// ---------- Dibujar ----------
function dibujarCriaturaAnim(m, sp, x, y, s, fase, extra = {}) {
  const a = an(m);
  if (a.esc <= 0.02 || a.alfa <= 0.02) return;
  const t = tick + fase * 37;
  const flota = esFlotante(m) && m.ps > 0;
  const bob = flota ? (Math.sin(t / 17) * 2.5 - 2.5) * s / 64 : 0;
  const resp = Math.sin(t / 15);
  const sy = (1 + 0.04 * resp) * a.esc, sx = (1 - 0.025 * resp) * a.esc;
  const w = s * sx, h = s * sy;
  const dx = (extra.dx || 0) + a.dx + (m._dx || 0), dy = (extra.dy || 0) + a.dy + (m._dy || 0);
  const bx = x + s / 2 + dx, by = y + s + dy;
  let alfa = a.alfa * (extra.alfa === undefined ? 1 : extra.alfa);
  if (m._dy > 0) alfa *= Math.max(0, 1 - m._dy / 56);
  // sombra en el piso
  if (dy < 8) {
    b.globalAlpha = 0.22 * alfa;
    b.fillStyle = '#203020';
    b.beginPath(); b.ellipse(x + s / 2 + dx, y + s - s * 0.05, s * 0.3 * a.esc * (flota ? 0.75 + bob / s : 1), s * 0.065 * a.esc, 0, 0, Math.PI * 2); b.fill();
  }
  const blanco = extra.blanco || a.blancoN > 0 || m._blanco > 0;
  const src = blanco ? siluetaC(sp, a.blancoColor || '#ffffff') : sp;
  const filas = sp.height, paso = filas >= 64 ? 2 : 1;
  const amp = 0.9 * s / 64;
  const dibujar = (img, al) => {
    b.globalAlpha = al;
    for (let r = 0; r < filas; r += paso) {
      const k = 1 - r / filas; // arriba se mueve más que abajo (los pies quedan quietos)
      const off = Math.sin(t / 20 + r / 7) * amp * k;
      const top = by - h + bob + (r / filas) * h;
      b.drawImage(img, 0, r, sp.width, paso, Math.round((bx - w / 2 + off) * 2) / 2, top, w, (h * paso) / filas + 0.6);
    }
  };
  dibujar(src, alfa);
  if (!blanco && a.tinteN > 0) { // brillo de color (sube/baja una estadística, golpe)
    dibujar(siluetaC(sp, a.tinte), alfa * Math.min(0.55, a.tinteN / 20) * (0.6 + 0.4 * Math.sin(tick / 3)));
    a.tinteN--;
  }
  if (a.blancoN > 0 && a.blancoN < 90) a.blancoN--;
  b.globalAlpha = 1;
}

function dibujarParticula(p) {
  const v = 1 - p.t / p.vida;
  b.globalAlpha = Math.max(0, Math.min(1, p.alfa * (p.t < 3 ? (p.t + 1) / 3 : v < 0.3 ? v / 0.3 : 1)));
  const x = p.x, y = p.y, s = Math.max(0.5, p.tam * (p.forma === 'anillo' || p.forma === 'tajo' ? 1 : 1.4));
  b.save(); b.translate(x, y); b.rotate(p.rot);
  switch (p.forma) {
    case 'llama': {
      const cs = p.colores || ['#ffe060', '#ff9020', '#e03010'];
      b.fillStyle = cs[Math.min(cs.length - 1, Math.floor((p.t / p.vida) * cs.length))];
      b.beginPath(); b.arc(0, 0, s, 0, Math.PI); b.lineTo(0, -s * 2.2); b.closePath(); b.fill();
      b.fillStyle = '#fff4c0'; b.beginPath(); b.arc(0, s * 0.2, s * 0.4, 0, Math.PI * 2); b.fill();
      break;
    }
    case 'gota':
      b.fillStyle = p.color; b.beginPath(); b.arc(0, 0, s, 0, Math.PI * 2); b.fill();
      b.fillStyle = '#ffffff'; b.fillRect(-s * 0.5, -s * 0.5, Math.max(1, s * 0.5), Math.max(1, s * 0.5));
      break;
    case 'hoja':
      b.fillStyle = p.color; b.beginPath(); b.ellipse(0, 0, s * 1.6, s * 0.7, 0, 0, Math.PI * 2); b.fill();
      b.fillStyle = '#e8ffd0'; b.fillRect(-s * 1.4, -0.4, s * 2.8, 0.8);
      break;
    case 'chispa':
      b.fillStyle = p.color; b.fillRect(-s, -0.6, s * 2, 1.2); b.fillRect(-0.6, -s, 1.2, s * 2);
      break;
    case 'cristal':
      b.fillStyle = p.color; b.beginPath(); b.moveTo(0, -s * 1.8); b.lineTo(s * 0.7, 0); b.lineTo(0, s * 1.8); b.lineTo(-s * 0.7, 0); b.closePath(); b.fill();
      b.fillStyle = '#ffffff'; b.fillRect(-0.5, -s * 1.2, 1, s * 1.2);
      break;
    case 'roca':
      b.fillStyle = p.color; b.beginPath(); b.moveTo(-s, -s * 0.6); b.lineTo(-s * 0.2, -s); b.lineTo(s, -s * 0.4); b.lineTo(s * 0.8, s * 0.7); b.lineTo(-s * 0.6, s); b.closePath(); b.fill();
      b.fillStyle = 'rgba(255,255,255,0.35)'; b.fillRect(-s * 0.6, -s * 0.6, s * 0.6, s * 0.4);
      break;
    case 'polvo': case 'humo':
      b.fillStyle = p.color; b.beginPath(); b.arc(0, 0, s, 0, Math.PI * 2); b.fill();
      break;
    case 'anillo':
      b.strokeStyle = p.color; b.lineWidth = p.grosor || 2; b.beginPath(); b.ellipse(0, 0, s, s * (p.aplanado || 1), 0, 0, Math.PI * 2); b.stroke();
      break;
    case 'burbuja':
      b.strokeStyle = p.color; b.lineWidth = 1; b.beginPath(); b.arc(0, 0, s, 0, Math.PI * 2); b.stroke();
      b.fillStyle = p.color + '55'; b.fill();
      b.fillStyle = '#ffffff'; b.fillRect(-s * 0.5, -s * 0.6, 1.2, 1.2);
      break;
    case 'estrella': {
      b.fillStyle = p.color; b.beginPath();
      for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.4 : s, a = (i / 8) * Math.PI * 2; b.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      b.closePath(); b.fill();
      b.fillStyle = '#ffffff'; b.beginPath(); b.arc(0, 0, s * 0.3, 0, Math.PI * 2); b.fill();
      break;
    }
    case 'brillo': {
      const tw = 0.6 + 0.4 * Math.sin(p.t * 0.9);
      b.fillStyle = p.color; b.fillRect(-s * tw, -0.6, s * 2 * tw, 1.2); b.fillRect(-0.6, -s * tw, 1.2, s * 2 * tw);
      b.fillStyle = '#ffffff'; b.fillRect(-0.7, -0.7, 1.4, 1.4);
      break;
    }
    case 'tajo':
      b.fillStyle = p.color; b.beginPath(); b.moveTo(-s, 0); b.quadraticCurveTo(0, -2.2, s, 0); b.quadraticCurveTo(0, 0.8, -s, 0); b.fill();
      break;
    case 'aguja':
      b.fillStyle = p.color; b.fillRect(-s, -0.6, s * 2, 1.2); b.fillStyle = '#ffffff'; b.fillRect(s - 1.5, -0.6, 1.5, 1.2);
      break;
    case 'viento':
      b.strokeStyle = p.color; b.lineWidth = 1.4; b.beginPath(); b.arc(0, 0, s, -0.9, 0.9); b.stroke();
      b.beginPath(); b.arc(-s * 0.4, 0, s * 0.7, -0.8, 0.8); b.stroke();
      break;
    case 'flecha':
      b.fillStyle = p.color;
      b.beginPath(); b.moveTo(0, -s * 1.4); b.lineTo(s, 0); b.lineTo(s * 0.4, 0); b.lineTo(s * 0.4, s * 1.2); b.lineTo(-s * 0.4, s * 1.2); b.lineTo(-s * 0.4, 0); b.lineTo(-s, 0); b.closePath(); b.fill();
      break;
    case 'cruz':
      b.fillStyle = p.color; b.fillRect(-s, -s * 0.35, s * 2, s * 0.7); b.fillRect(-s * 0.35, -s, s * 0.7, s * 2);
      break;
    case 'corazon':
      b.fillStyle = p.color; b.beginPath(); b.arc(-s * 0.45, -s * 0.2, s * 0.5, 0, Math.PI * 2); b.arc(s * 0.45, -s * 0.2, s * 0.5, 0, Math.PI * 2); b.fill();
      b.beginPath(); b.moveTo(-s * 0.95, 0); b.lineTo(0, s); b.lineTo(s * 0.95, 0); b.fill();
      break;
    default:
      b.fillStyle = p.color; b.beginPath(); b.arc(0, 0, s, 0, Math.PI * 2); b.fill();
  }
  b.restore();
  b.globalAlpha = 1;
}
function dibujarRayos() {
  for (const r of FX.rayos) {
    if (r.t % 3 === 2) continue; // titila
    for (const [ancho, color] of [[4, r.c2 || '#fff080'], [1.6, '#ffffff']]) {
      b.strokeStyle = color; b.lineWidth = ancho; b.beginPath();
      r.pts.forEach(([x, y], i) => (i ? b.lineTo(x, y) : b.moveTo(x, y)));
      b.stroke();
    }
  }
  for (const h of FX.haces) {
    const v = 1 - h.t / h.vida, an2 = Math.atan2(h.y2 - h.y1, h.x2 - h.x1), L = Math.hypot(h.x2 - h.x1, h.y2 - h.y1);
    const crece = Math.min(1, h.t / 5);
    b.save(); b.translate(h.x1, h.y1); b.rotate(an2);
    const g = h.grosor * (0.6 + 0.4 * Math.sin(h.t * 1.3)) * Math.min(1, v * 3);
    b.globalAlpha = 0.5; b.fillStyle = h.c[0]; b.fillRect(0, -g, L * crece, g * 2);
    b.globalAlpha = 0.9; b.fillStyle = h.c[1]; b.fillRect(0, -g * 0.55, L * crece, g * 1.1);
    b.fillStyle = '#ffffff'; b.fillRect(0, -g * 0.2, L * crece, g * 0.4);
    b.restore(); b.globalAlpha = 1;
  }
}

function dibujarFondoBatalla() {
  const g = b.createLinearGradient(0, 0, 0, 112);
  if (bt.sol > 0) { g.addColorStop(0, '#ffc870'); g.addColorStop(1, '#f8e0a0'); }
  else if (bt.lluvia > 0) { g.addColorStop(0, '#8898b0'); g.addColorStop(1, '#b8d0d8'); }
  else if (bt.nieve > 0) { g.addColorStop(0, '#d8e8f8'); g.addColorStop(1, '#f0f8ff'); }
  else { g.addColorStop(0, '#a8d8f8'); g.addColorStop(0.55, '#e8f4f0'); g.addColorStop(1, '#f8f0c8'); }
  b.fillStyle = g; b.fillRect(0, 0, W, H);
  cieloClima(); // fenómenos nuevos (js/climas.js)
  // nubes que pasan despacito
  if (!(bt.lluvia > 0)) {
    b.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 4; i++) {
      const x = ((i * 83 + tick * (0.08 + i * 0.03)) % (W + 80)) - 40, y = 8 + i * 9;
      b.beginPath(); b.ellipse(x, y, 16 + i * 3, 4, 0, 0, Math.PI * 2); b.ellipse(x + 10, y - 3, 9, 4, 0, 0, Math.PI * 2); b.fill();
    }
  }
  const pc = PISO_CAMPO[bt.campo ? bt.campo.tipo : ''] || PISO_CAMPO[''];
  // lomas lejanas (se mueven menos que el piso: da profundidad)
  b.save(); aplicarCam(0.35);
  b.fillStyle = bt.campo && bt.campo.tipo === 'montana' ? '#a89888' : 'rgba(120,170,120,0.55)';
  b.beginPath(); b.moveTo(-40, 62);
  for (let x = -40; x <= W + 40; x += 20) b.lineTo(x, 54 - Math.abs(Math.sin(x / 37)) * (bt.campo && bt.campo.tipo === 'montana' ? 30 : 10));
  b.lineTo(W + 40, 62); b.fill();
  if (bt.campo && bt.campo.tipo === 'montana') {
    b.fillStyle = '#f0f0f8';
    for (let x = -40; x <= W + 40; x += 20) { const yy = 54 - Math.abs(Math.sin(x / 37)) * 30; if (yy < 32) b.fillRect(x - 3, yy, 6, 3); }
  }
  b.restore();
}

function dibujarBatalla() {
  actualizarFX();
  dibujarFondoBatalla();
  const pc = PISO_CAMPO[bt.campo ? bt.campo.tipo : ''] || PISO_CAMPO[''];
  b.save();
  b.beginPath(); b.rect(0, 0, W, 112); b.clip();
  aplicarCam(1);
  // piso
  const gp = b.createLinearGradient(0, 58, 0, 112);
  gp.addColorStop(0, pc[0]); gp.addColorStop(1, pc[1]);
  b.fillStyle = gp; b.fillRect(-60, 58, W + 120, 70);
  if (bt.campo && bt.campo.tipo === 'humedal') { b.fillStyle = '#78b8c8'; for (let i = 0; i < 6; i++) b.fillRect((i * 47 + 9) % W, 70 + (i * 13) % 36, 22, 3); }
  if (bt.campo && bt.campo.tipo === 'pampa') { b.fillStyle = '#a8a040'; for (let i = 0; i < 24; i++) b.fillRect((i * 37) % W, 62 + (i * 17) % 46, 1, 4); }
  // plataformas (con borde claro arriba)
  elipse(b, 176, 64, 50, 11, pc[1], pc[2]);
  elipse(b, 64, 112, 64, 14, pc[1], pc[2]);
  b.strokeStyle = 'rgba(255,255,255,0.35)'; b.lineWidth = 1;
  b.beginPath(); b.ellipse(176, 63, 46, 9, 0, Math.PI * 1.05, Math.PI * 1.95); b.stroke();
  b.beginPath(); b.ellipse(64, 111, 60, 12, 0, Math.PI * 1.05, Math.PI * 1.95); b.stroke();
  if (bt.entVis && bt.ent) { b.fillStyle = 'rgba(20,30,20,0.25)'; b.beginPath(); b.ellipse(176 + (bt.entDX || 0), 61, 14, 3, 0, 0, Math.PI * 2); b.fill(); pintarPJ(b, bt.ent.pal, 0, 0, 176 + (bt.entDX || 0), 61, 34); }
  if (bt.multi) dibujarMulti();
  else {
    if (bt.rival && bt.rivalVis && !(bt.parp.r > 0 && (bt.parp.r-- >> 1) % 2)) {
      b.save(); b.beginPath(); b.rect(-60, -40, W + 120, 106); b.clip(); // se hunde detrás de su plataforma
      dibujarCriaturaAnim(bt.rival, spriteDe(bt.rival), 144, 2, 64, 0, { dx: bt.rDX, dy: bt.rDY, blanco: bt.blanco.r > 0, alfa: bt.rDY > 0 ? Math.max(0, 1 - bt.rDY / 60) : 1 });
      b.restore();
    }
    if (bt.yo && bt.yoVis && !(bt.parp.y > 0 && (bt.parp.y-- >> 1) % 2)) {
      dibujarCriaturaAnim(bt.yo, spriteDe(bt.yo, true), 30, 50, 64, 2.2, { dx: bt.yDX, dy: bt.yDY, alfa: bt.yDY > 0 ? Math.max(0, 1 - bt.yDY / 60) : 1 });
    }
  }
  for (const p of FX.parts) dibujarParticula(p);
  dibujarRayos();
  if (bt.bola) {
    b.save(); b.translate(bt.bola.x, bt.bola.y); b.rotate(bt.bola.ang);
    b.drawImage(spriteBoleadora(bt.bola.tipo), -8, -8); b.restore();
  }
  b.restore();
  // clima: lluvia y nieve por delante de todo
  if (bt.lluvia > 0) { b.fillStyle = 'rgba(70,100,170,0.55)'; for (let i = 0; i < 40; i++) { const x = (i * 53 + tick * 3) % W, y = (i * 29 + tick * 6) % 112; b.fillRect(x, y, 1, 5); } }
  if (bt.nieve > 0) { b.fillStyle = '#ffffff'; for (let i = 0; i < 34; i++) { const x = (i * 41 + Math.round(Math.sin((tick + i * 20) / 18) * 4)) % W, y = (i * 23 + tick) % 112; b.fillRect(x, y, 2, 2); } }
  if (bt.sol > 0) { b.globalAlpha = 0.18 + 0.06 * Math.sin(tick / 20); b.fillStyle = '#fff0a0'; b.beginPath(); b.moveTo(0, 0); b.lineTo(70, 0); b.lineTo(0, 90); b.fill(); b.globalAlpha = 1; }
  if (hayIlusion()) { b.globalAlpha = 0.13 + 0.05 * Math.sin(tick / 25); b.fillStyle = '#7030c0'; b.fillRect(0, 0, W, 112); b.globalAlpha = 1; } // REALIDAD ALTERNATIVA
  particulasClimaBatalla(b, 112); // fenómenos nuevos (js/climas.js)
  if (FX.tinteA > 0.01 && FX.tinte) { b.globalAlpha = FX.tinteA; b.fillStyle = FX.tinte; b.fillRect(0, 0, W, 112); b.globalAlpha = 1; }
}

// Combates de a varios: mismas animaciones para cada criatura
function dibujarMulti() {
  for (const lado of ['r', 'y']) {
    const L = bt.L[lado], n = L.length;
    // los de atrás primero
    const orden = L.map((m, i) => i).sort((i, j) => posMulti(lado, i, n).y - posMulti(lado, j, n).y);
    b.save(); b.beginPath(); b.rect(-60, -40, W + 120, lado === 'r' ? 106 : 160); b.clip();
    for (const i of orden) {
      const m = L[i];
      if (!m || m._oculto) continue;
      if (m._parp > 0 && (m._parp-- >> 1) % 2) continue;
      const p = posMulti(lado, i, n);
      const dx = m === bt.yo ? bt.yDX : m === bt.rival ? bt.rDX : 0;
      dibujarCriaturaAnim(m, spriteDe(m, lado === 'y'), p.x, p.y, p.s, i * 1.3 + (lado === 'y' ? 2.2 : 0), { dx });
    }
    b.restore();
  }
}

// ---------- Transición de entrada (barras que se cruzan) ----------
function dibujarBarras() {
  const p = ui.barras, n = 8, h = H / n;
  sc.fillStyle = '#101018';
  for (let i = 0; i < n; i++) {
    const w = W * Math.min(1, Math.max(0, p * 1.4 - i * 0.05));
    if (i % 2) sc.fillRect(W - w, i * h, w, h + 0.5); else sc.fillRect(0, i * h, w, h + 0.5);
  }
}
async function transicionBatalla() {
  FX.parts = []; FX.rayos = []; FX.haces = []; FX.obj = null; FX.tinteA = 0; FX.tinteObj = 0;
  for (let i = 0; i < 2; i++) { ui.flash = 1; await esperar(3); ui.flash = 0; await esperar(3); }
  for (let i = 0; i <= 18; i++) { ui.barras = i / 18; await esperar(1); }
  ui.fundido = 1; ui.barras = 0;
  FX.cam = { x: -40, y: 20, z: 1.25 }; // la cámara arranca cerca del rival y se aleja sola
}

// ---------- Salir de la boleadora y volver ----------
function easeBack(t) { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
async function animSalida(m, tirar) {
  const a = an(m), C = centroDe(m);
  a.esc = 0.05; a.blancoN = 99; a.alfa = 1; a.dx = 0; a.dy = 0;
  if (tirar) { // la boleadora sale volando desde atrás de Felipe
    const x0 = -10, y0 = 120;
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      bt.bola = { x: x0 + (C.x - x0) * t, y: y0 + (C.y - 10 - y0) * t - Math.sin(t * Math.PI) * 40, ang: i * 0.7 };
      await esperar(1);
    }
    bt.bola = null;
  }
  const cols = (ESTILO_TIPO[tiposVis(m)[0]] || ESTILO_TIPO.NORMAL).c;
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2;
    particula({ x: C.x, y: C.y - 4, vx: Math.cos(ang) * 2.2, vy: Math.sin(ang) * 1.6, ax: -Math.cos(ang) * 0.06, vida: 18, tam: 3, forma: 'brillo', color: elegirDe(cols) });
  }
  particula({ x: C.x, y: C.y - 4, vida: 12, tam: 4, crece: 2.4, forma: 'anillo', color: '#ffffff', grosor: 2 });
  for (let i = 1; i <= 11; i++) { a.esc = easeBack(i / 11); await esperar(1); }
  a.esc = 1;
  await esperar(3);
  a.blancoN = 6;
}
async function animRetiro(m) {
  const a = an(m), C = centroDe(m);
  a.blancoColor = '#ff5050'; a.blancoN = 99;
  for (let i = 0; i < 6; i++) particula({ x: C.x + rnd(-10, 10), y: C.y + rnd(-10, 10), vx: (C.x < 120 ? -1 : 1) * rnd(0.5, 1.5), vy: rnd(-1, 0.5), vida: 14, tam: 2, forma: 'brillo', color: '#ff8080' });
  for (let i = 1; i <= 9; i++) { a.esc = 1 - i / 9; await esperar(1); }
  a.blancoN = 0; a.blancoColor = null; a.esc = 1;
}

// ---------- Ataques ----------
const ESTILO_TIPO = {
  FUEGO: { c: ['#ff5020', '#ffa030', '#ffe060'], forma: 'llama', proy: 'bola' },
  AGUA: { c: ['#3080f0', '#60b0ff', '#c8ecff'], forma: 'gota', proy: 'chorro' },
  PLANTA: { c: ['#30a030', '#70d050', '#b0e860'], forma: 'hoja', proy: 'hojas' },
  ELECTRICO: { c: ['#ffe030', '#fff8a0', '#ffffff'], forma: 'chispa', proy: 'rayo' },
  HIELO: { c: ['#90d8ff', '#d8f4ff', '#ffffff'], forma: 'cristal', proy: 'cristales' },
  ROCA: { c: ['#a08060', '#c0a080', '#706050'], forma: 'roca', proy: 'caida' },
  TIERRA: { c: ['#c09050', '#a07040', '#e0c080'], forma: 'polvo', proy: 'suelo' },
  PSIQUICO: { c: ['#ff60c0', '#ffa0e0', '#c060ff'], forma: 'anillo', proy: 'ondas' },
  FANTASMA: { c: ['#8050c0', '#b080f0', '#503080'], forma: 'humo', proy: 'espiritus' },
  SINIESTRO: { c: ['#403040', '#806080', '#c03050'], forma: 'tajo', proy: 'oscuro' },
  LUCHA: { c: ['#e04020', '#ffa040', '#fff0a0'], forma: 'estrella', proy: 'contacto' },
  VENENO: { c: ['#a040c0', '#d070f0', '#7030a0'], forma: 'burbuja', proy: 'burbujas' },
  ACERO: { c: ['#c0c8d8', '#ffffff', '#8890a0'], forma: 'brillo', proy: 'contacto' },
  DRAGON: { c: ['#6040e0', '#40a0ff', '#c060ff'], forma: 'llama', proy: 'haz' },
  HADA: { c: ['#ff90d0', '#ffd0f0', '#ffffff'], forma: 'corazon', proy: 'brillos' },
  BICHO: { c: ['#90c030', '#c0e050', '#607020'], forma: 'aguja', proy: 'agujas' },
  VOLADOR: { c: ['#ffffff', '#d8ecff', '#a0c8f0'], forma: 'viento', proy: 'viento' },
  NORMAL: { c: ['#ffffff', '#fff0c0', '#f0d080'], forma: 'estrella', proy: 'contacto' },
};
const RE_CONTACTO = /embest|placaj|golpe|patad|mordi|colmill|garra|cabez|zarpa|tacle|puñ|pun[oi]|colet|latig|cornad|picot|arañ|choque|carga|tajo|corte|derrib|lanza|rápid|rapid|acróbata|ala |aletaz|pisot|tritur|martill|espad|filo|cola |doble|furia|salto|estrujo|abrazo|envoltura|pique|ataque/i;
function esContacto(M, slotId) {
  if (M.punio || M.muerde || M.corta || M.contacto) return true;
  if (['LUCHA'].includes(M.tipo)) return true;
  return RE_CONTACTO.test(M.nombre + ' ' + (slotId || ''));
}
async function viaje(A, D, frames, alto, cadaCuadro) {
  for (let i = 0; i <= frames; i++) {
    const t = i / frames;
    cadaCuadro(A.x + (D.x - A.x) * t, A.y + (D.y - A.y) * t - Math.sin(t * Math.PI) * alto, i);
    await esperar(1);
  }
}
async function impacto(de, st, fuerte) {
  const D = centroDe(de), a = an(de);
  const dir = D.lado === 'r' ? 1 : -1;
  particula({ x: D.x, y: D.y, vida: 8, tam: fuerte ? 10 : 7, crece: 0.6, forma: 'estrella', color: '#ffffff' });
  for (let i = 0; i < (fuerte ? 16 : 11); i++) {
    const ang = rnd(0, Math.PI * 2), v = rnd(1, fuerte ? 3.4 : 2.4);
    particula({ x: D.x + rnd(-4, 4), y: D.y + rnd(-4, 4), vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 0.4, ay: st.forma === 'roca' || st.forma === 'gota' ? 0.12 : 0, vida: rnd(12, 20), tam: rnd(1.5, 3.2), forma: st.forma === 'anillo' ? 'brillo' : st.forma, color: elegirDe(st.c), rot: rnd(0, 6), vr: rnd(-0.3, 0.3) });
  }
  FX.sac = fuerte ? 5 : 3;
  a.tinte = '#ffffff'; a.tinteN = 8;
  for (let i = 0; i < 8; i++) { a.dx = dir * [4, 7, 8, 6, 3, -2, -1, 0][i]; await esperar(1); }
  a.dx = 0;
}
// La animación del ataque (antes de calcular el daño)
async function animarAtaque(at, de, M, slotId) {
  if (!bt || !posDe(at)) return;
  const st = ESTILO_TIPO[M.tipo] || ESTILO_TIPO.NORMAL;
  const A = centroDe(at), D = centroDe(de || at), aA = an(at);
  try {
    if (!M.pot) { await animarEstado(at, de, M, st); return; }
    if (esContacto(M, slotId) || st.proy === 'contacto') {
      enfocar(D, 1.12);
      const dxF = (D.x - A.x) * 0.62, dyF = (D.y - A.y) * 0.62;
      for (let i = 1; i <= 3; i++) { aA.dx = -Math.sign(dxF) * i * 1.5; await esperar(1); } // toma envión
      for (let i = 1; i <= 6; i++) {
        const t = i / 6;
        aA.dx = dxF * t; aA.dy = dyF * t - Math.sin(t * Math.PI) * 10;
        if (i % 2 === 0) particula({ x: A.x + aA.dx, y: A.y + aA.dy, vida: 8, tam: 3, crece: -0.3, forma: 'polvo', color: 'rgba(255,255,255,0.6)' });
        await esperar(1);
      }
      const golpe = impacto(de, st, M.pot >= 80);
      for (let i = 1; i <= 7; i++) { const t = 1 - i / 7; aA.dx = dxF * t; aA.dy = dyF * t; await esperar(1); }
      aA.dx = 0; aA.dy = 0;
      await golpe;
      soltarCam();
      return;
    }
    // ataques que se tiran
    enfocar({ x: (A.x + D.x) / 2, y: (A.y + D.y) / 2 }, 1.06);
    for (let i = 0; i < 4; i++) { aA.dx = (D.x > A.x ? 1 : -1) * [2, 4, 3, 1][i]; await esperar(1); }
    aA.dx = 0;
    const fuerte = M.pot >= 80;
    switch (st.proy) {
      case 'bola':
        await viaje(A, D, 14, 12, (x, y) => {
          particula({ x, y, vida: 5, tam: fuerte ? 7 : 5, forma: st.forma, color: st.c[0], colores: st.c.slice().reverse() });
          particula({ x: x + rnd(-3, 3), y: y + rnd(-3, 3), vx: rnd(-0.5, 0.5), vy: rnd(-0.8, 0), vida: 12, tam: 2.5, forma: st.forma, color: elegirDe(st.c) });
        });
        break;
      case 'chorro':
        for (let i = 0; i < 14; i++) {
          for (let k = 0; k < 3; k++) particula({ x: A.x, y: A.y - 4, vx: (D.x - A.x) / 12 + rnd(-0.3, 0.3), vy: (D.y - A.y) / 12 - 1.5 + rnd(-0.3, 0.3), ay: 0.25, vida: 13, tam: rnd(1.8, 3), forma: 'gota', color: elegirDe(st.c) });
          await esperar(1);
        }
        await esperar(8);
        break;
      case 'hojas': case 'cristales': case 'agujas': case 'brillos':
        for (let i = 0; i < 7; i++) {
          const ox = rnd(-6, 6), oy = rnd(-8, 8);
          particula({ x: A.x + ox, y: A.y + oy, vx: (D.x - A.x) / 15, vy: (D.y - A.y) / 15, vida: 16, tam: st.proy === 'brillos' ? 3 : 2.6, rot: Math.atan2(D.y - A.y, D.x - A.x), vr: st.proy === 'hojas' ? 0.4 : 0, forma: st.proy === 'brillos' ? elegirDe(['brillo', 'corazon']) : st.forma, color: elegirDe(st.c) });
          await esperar(2);
        }
        await esperar(10);
        break;
      case 'rayo': {
        const pts = [[D.x + rnd(-10, 10), -20]];
        for (let y = -10; y < D.y; y += 10) pts.push([D.x + rnd(-9, 9), y]);
        pts.push([D.x, D.y]);
        FX.rayos.push({ pts, t: 0, vida: 12 });
        tintePantalla('#fff8a0', 0.35);
        for (let i = 0; i < 10; i++) particula({ x: D.x, y: D.y, vx: rnd(-2.5, 2.5), vy: rnd(-2.5, 1.5), vida: 14, tam: 3, forma: 'chispa', color: elegirDe(st.c) });
        await esperar(12);
        tintePantalla(null, 0);
        break;
      }
      case 'caida':
        for (let i = 0; i < 5; i++) {
          particula({ x: D.x + rnd(-16, 16), y: -14 - i * 8, vy: 3, ay: 0.35, vida: 22, tam: rnd(3, 5), forma: 'roca', color: elegirDe(st.c), rot: rnd(0, 6), vr: rnd(-0.2, 0.2) });
          await esperar(2);
        }
        await esperar(8);
        break;
      case 'suelo':
        FX.sac = 8;
        for (let i = 0; i < 12; i++) {
          particula({ x: D.x + rnd(-D.s * 0.4, D.s * 0.4), y: D.y + D.s * 0.38, vy: rnd(-2.6, -1), ay: 0.1, vida: 18, tam: rnd(2, 4), crece: 0.15, forma: 'polvo', color: elegirDe(st.c) });
          if (i % 3 === 0) await esperar(1);
        }
        await esperar(10);
        break;
      case 'ondas':
        tintePantalla('#ff80d0', 0.18);
        for (let i = 0; i < 4; i++) {
          particula({ x: A.x, y: A.y, vx: (D.x - A.x) / 14, vy: (D.y - A.y) / 14, vida: 15, tam: 4, crece: 0.7, forma: 'anillo', color: elegirDe(st.c), aplanado: 0.55 });
          await esperar(3);
        }
        await esperar(8);
        for (let i = 0; i < 3; i++) particula({ x: D.x, y: D.y, vida: 14, tam: 4 + i * 4, crece: 1.2, forma: 'anillo', color: st.c[i % 3], aplanado: 0.5 });
        await esperar(6);
        tintePantalla(null, 0);
        break;
      case 'espiritus':
        tintePantalla('#201030', 0.35);
        for (let i = 0; i < 5; i++) {
          particula({ x: A.x + rnd(-8, 8), y: A.y + rnd(-8, 8), vx: (D.x - A.x) / 16, vy: (D.y - A.y) / 16 + rnd(-0.5, 0.5), vida: 18, tam: rnd(3, 5), crece: -0.08, forma: 'humo', color: elegirDe(st.c), alfa: 0.75 });
          await esperar(2);
        }
        await esperar(10);
        tintePantalla(null, 0);
        break;
      case 'oscuro':
        tintePantalla('#100010', 0.5);
        await esperar(8);
        for (let i = 0; i < 3; i++) {
          particula({ x: D.x + rnd(-6, 6), y: D.y + rnd(-8, 8), vida: 10, tam: 14, forma: 'tajo', color: i === 1 ? '#ffffff' : st.c[2], rot: elegirDe([-0.7, 0.7, -0.4]) });
          await esperar(3);
        }
        tintePantalla(null, 0);
        break;
      case 'haz':
        FX.haces.push({ x1: A.x, y1: A.y - 4, x2: D.x, y2: D.y, t: 0, vida: 18, grosor: fuerte ? 5 : 3.5, c: st.c });
        for (let i = 0; i < 9; i++) { particula({ x: D.x, y: D.y, vx: rnd(-2, 2), vy: rnd(-2, 2), vida: 12, tam: 2.5, forma: 'llama', color: elegirDe(st.c), colores: ['#ffffff', st.c[1], st.c[0]] }); await esperar(2); }
        break;
      case 'burbujas':
        for (let i = 0; i < 8; i++) {
          particula({ x: A.x, y: A.y, vx: (D.x - A.x) / 16 + rnd(-0.3, 0.3), vy: (D.y - A.y) / 16 + rnd(-0.6, 0.2), vida: 17, tam: rnd(2, 3.5), forma: 'burbuja', color: elegirDe(st.c) });
          await esperar(2);
        }
        await esperar(10);
        break;
      case 'viento':
        for (let i = 0; i < 6; i++) {
          particula({ x: A.x, y: A.y + rnd(-10, 10), vx: (D.x - A.x) / 12, vy: (D.y - A.y) / 12, vida: 13, tam: rnd(5, 8), forma: 'viento', color: elegirDe(st.c), rot: Math.atan2(D.y - A.y, D.x - A.x) });
          await esperar(2);
        }
        await esperar(8);
        particula({ x: D.x, y: D.y, vida: 9, tam: 14, forma: 'tajo', color: '#ffffff', rot: -0.6 });
        break;
    }
    enfocar(D, 1.1);
    await impacto(de, st, fuerte);
    soltarCam();
  } finally {
    aA.dx = 0; aA.dy = 0;
    tintePantalla(null, 0);
  }
}
// Movimientos sin daño: brillo propio (subir algo o curarse) o algo que le cae al rival
async function animarEstado(at, de, M, st) {
  const propio = !de || de === at || M.ef === 'cura' || M.propio || (M.ef && M.ef[3] === '+');
  const quien = propio ? at : de, C = centroDe(quien), a = an(quien);
  enfocar(C, 1.08);
  if (M.ef === 'cura') {
    a.tinte = '#80ff90'; a.tinteN = 24;
    for (let i = 0; i < 12; i++) { particula({ x: C.x + rnd(-C.s * 0.3, C.s * 0.3), y: C.y + C.s * 0.3, vy: rnd(-1.4, -0.7), vida: 22, tam: 2.4, forma: 'cruz', color: elegirDe(['#60e070', '#a0ffa0', '#ffffff']) }); await esperar(2); }
  } else if (propio) {
    a.tinte = st.c[0]; a.tinteN = 22;
    for (let i = 0; i < 4; i++) particula({ x: C.x, y: C.y + C.s * 0.3, vida: 14, tam: 6 + i * 5, crece: 0.9, forma: 'anillo', color: elegirDe(st.c), aplanado: 0.35, alfa: 0.8 });
    for (let i = 0; i < 10; i++) { particula({ x: C.x + rnd(-C.s * 0.35, C.s * 0.35), y: C.y + C.s * 0.35, vy: rnd(-1.6, -0.8), vida: 18, tam: 2.4, forma: 'brillo', color: elegirDe(st.c) }); await esperar(2); }
  } else {
    // se lo tira al rival: unas partículas viajan y lo rodean
    const A = centroDe(at);
    for (let i = 0; i < 5; i++) { particula({ x: A.x, y: A.y, vx: (C.x - A.x) / 14, vy: (C.y - A.y) / 14, vida: 14, tam: 2.5, forma: st.forma === 'anillo' ? 'brillo' : st.forma, color: elegirDe(st.c) }); await esperar(2); }
    await esperar(8);
    for (let i = 0; i < 10; i++) { const ang = (i / 10) * Math.PI * 2; particula({ x: C.x + Math.cos(ang) * 18, y: C.y + Math.sin(ang) * 10, vx: -Math.cos(ang) * 0.6, vy: -Math.sin(ang) * 0.4, vida: 16, tam: 2.2, forma: 'brillo', color: elegirDe(st.c) }); }
    a.tinte = st.c[0]; a.tinteN = 16;
    await esperar(12);
  }
  soltarCam();
}
// Falló: salta igual y el rival lo esquiva
async function animFalla(at, de) {
  if (!posDe(at) || !posDe(de)) return;
  const A = centroDe(at), D = centroDe(de), aA = an(at), aD = an(de);
  for (let i = 1; i <= 5; i++) { aA.dx = (D.x - A.x) * 0.25 * (i / 5); await esperar(1); }
  for (let i = 0; i < 8; i++) { aD.dx = [6, 11, 13, 12, 9, 5, 2, 0][i] * (D.lado === 'r' ? 1 : -1); aD.dy = -[2, 4, 5, 4, 3, 2, 1, 0][i]; await esperar(1); }
  aA.dx = 0; aD.dx = 0; aD.dy = 0;
}
// Flechas cuando sube o baja una estadística
async function animarEtapa(m, n) {
  if (!bt || !posDe(m)) return;
  const C = centroDe(m), a = an(m), sube = n > 0;
  a.tinte = sube ? '#ff7030' : '#4080ff'; a.tinteN = 26;
  for (let i = 0; i < 12; i++) {
    particula({ x: C.x + rnd(-C.s * 0.35, C.s * 0.35), y: sube ? C.y + C.s * 0.3 : C.y - C.s * 0.45, vy: sube ? rnd(-1.8, -1.1) : rnd(1.1, 1.8), vida: 18, tam: 3.2, forma: 'flecha', color: sube ? elegirDe(['#ff6030', '#ff9040']) : elegirDe(['#3070f0', '#60a0ff']), rot: sube ? 0 : Math.PI, alfa: 0.85 });
    if (i % 2) await esperar(1);
  }
  await esperar(12);
}

// =====================================================================================
// ===== ANIMACIONES EN EL MAPA (modo historia, pedido de Felipe 05/12/2026) =====
// - El pasto alto y los árboles se mueven con el viento (una ola que cruza el campo).
// - Al pisar pasto alto se sacude y saltan hojitas; corriendo o en bici se levanta polvo.
// - El agua brilla, la lava burbujea, las flores se mecen.
// - Sombra debajo de todos los personajes y criaturas.
// - Los vecinos miran para los costados cuando Felipe está lejos.
// - Partículas del lugar: copos donde hay nieve, hojas que caen en los bosques, polvo en el
//   desierto, luciérnagas en las cuevas, chispas cerca de la lava, mariposas en las flores.
// - La caja de diálogo sube con un deslizamiento.
// =====================================================================================
const FXM = { parts: [], amb: [], sacude: {}, ultClave: null, ultMapa: null, perfil: null, ult: 0 };

// --- Pasto y árboles que se mueven: se guardan 8 cuadros de cada baldosa ---
const _tileOnda = {};
function tileOndulado(ch, fr, amp, curva) {
  const k = ch + fr + '_' + amp;
  if (_tileOnda[k]) return _tileOnda[k];
  const base = TILES[ch], c = nuevoCanvas(16, 16), x = c.getContext('2d');
  x.drawImage(base, 0, 0);
  const w = Math.sin((fr / 8) * Math.PI * 2);
  for (let r = 0; r < 16; r++) {
    const off = Math.round(w * amp * Math.pow(1 - r / 16, curva));
    if (off) x.drawImage(base, 0, r, 16, 1, off, r, 16, 1);
  }
  return (_tileOnda[k] = c);
}
const TILE_VIENTO = { ',': [1.4, 1.2], u: [1.4, 1.2], T: [0.9, 2.2], Y: [0.9, 2.2], f: [1, 1.5], C: [0.6, 2.5] };
function tileAnimado(ch, x, y, agua) {
  if (ch === '~') return TILES['~' + agua];
  const v = TILE_VIENTO[ch];
  if (!v || !TILES[ch]) return TILES[ch] || TILES['.'];
  const sac = FXM.sacude[x + ',' + y];
  if (sac > 0) return tileOndulado(ch, (sac * 3) % 8, 2.2, 1);
  const lento = ch === 'T' || ch === 'Y' || ch === 'C';
  const fr = (((tick >> (lento ? 4 : 3)) - x - (y >> 1)) % 8 + 8) % 8; // la ola avanza hacia la derecha
  return tileOndulado(ch, fr, v[0], v[1]);
}

// --- Qué tiene el mapa (para las partículas del ambiente) ---
function perfilMapa(m) {
  if (FXM.ultMapa === S.mapa && FXM.perfil) return FXM.perfil;
  const cuenta = {};
  for (const fila of m.grilla) for (const ch of fila) cuenta[ch] = (cuenta[ch] || 0) + 1;
  const tot = m.grilla.length * m.grilla[0].length;
  const fr = ch => (cuenta[ch] || 0) / tot;
  let tipo = null;
  if (fr('N') + fr('Z') > 0.12) tipo = 'nieve';
  else if (fr('L') > 0.03) tipo = 'brasas';
  else if (m.cueva || fr(':') > 0.25) tipo = 'luciernagas';
  else if (fr('T') + fr('Y') > 0.18) tipo = 'hojas';
  else if (fr('-') + fr('w') > 0.3) tipo = 'polvo';
  else if (fr('f') > 0.02) tipo = 'mariposas';
  FXM.ultMapa = S.mapa; FXM.amb = []; FXM.parts = [];
  return (FXM.perfil = { tipo, interior: !!(cuenta['_'] && fr('_') > 0.3) });
}
function ambiente(m, cx, cy) {
  const pf = perfilMapa(m);
  if (!pf.tipo || pf.interior) return;
  const max = { nieve: 40, hojas: 10, polvo: 12, luciernagas: 14, brasas: 18, mariposas: 5 }[pf.tipo];
  if (FXM.amb.length < max && Math.random() < 0.25) {
    const p = { t: 0, x: rnd(0, W), y: rnd(0, H), vx: 0, vy: 0, vida: 400, tipo: pf.tipo, fase: rnd(0, 6) };
    if (pf.tipo === 'nieve') { p.y = -4; p.vx = rnd(-0.2, 0.1); p.vy = rnd(0.35, 0.7); p.tam = elegirDe([1, 1, 2]); }
    if (pf.tipo === 'hojas') { p.y = -4; p.vx = rnd(0.1, 0.4); p.vy = rnd(0.25, 0.45); p.color = elegirDe(['#6ab048', '#a8c040', '#d0a040']); }
    if (pf.tipo === 'polvo') { p.x = -6; p.vx = rnd(0.6, 1.2); p.vy = rnd(-0.1, 0.1); p.vida = 300; }
    if (pf.tipo === 'luciernagas') { p.vida = 260; }
    if (pf.tipo === 'brasas') { p.y = H + 2; p.vy = rnd(-0.7, -0.3); p.vida = 220; }
    if (pf.tipo === 'mariposas') { p.color = elegirDe(['#f8f8f8', '#f8d040', '#f080c0', '#80b8f8']); p.vida = 600; p.vx = rnd(-0.4, 0.4); }
    FXM.amb.push(p);
  }
  for (const p of FXM.amb) {
    p.t++;
    if (p.tipo === 'nieve') p.x += p.vx + Math.sin((p.t + p.fase * 20) / 25) * 0.25;
    else if (p.tipo === 'hojas') p.x += p.vx + Math.sin((p.t + p.fase * 20) / 18) * 0.5;
    else if (p.tipo === 'luciernagas' || p.tipo === 'mariposas') { p.x += Math.sin((p.t + p.fase * 30) / 40) * 0.4 + p.vx; p.y += Math.cos((p.t + p.fase * 30) / 33) * 0.3; }
    else p.x += p.vx + (p.tipo === 'brasas' ? Math.sin(p.t / 10 + p.fase) * 0.3 : 0);
    p.y += p.vy;
  }
  FXM.amb = FXM.amb.filter(p => p.t < p.vida && p.y < H + 6 && p.y > -10 && p.x > -10 && p.x < W + 10);
  for (const p of FXM.amb) {
    const v = Math.min(1, p.t / 20, (p.vida - p.t) / 30);
    b.globalAlpha = Math.max(0, v);
    if (p.tipo === 'nieve') { b.fillStyle = '#ffffff'; b.fillRect(Math.round(p.x), Math.round(p.y), p.tam, p.tam); }
    else if (p.tipo === 'hojas') { b.fillStyle = p.color; const a = Math.sin(p.t / 8 + p.fase); b.fillRect(Math.round(p.x), Math.round(p.y), a > 0 ? 3 : 2, a > 0 ? 2 : 3); }
    else if (p.tipo === 'polvo') { b.fillStyle = 'rgba(230,200,150,0.5)'; b.fillRect(Math.round(p.x), Math.round(p.y), 3, 1); }
    else if (p.tipo === 'luciernagas') { const br = 0.5 + 0.5 * Math.sin(p.t / 9 + p.fase); b.globalAlpha *= br; b.fillStyle = '#f8f080'; b.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); b.globalAlpha *= 0.35; b.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 4, 4); }
    else if (p.tipo === 'brasas') { b.fillStyle = p.t % 20 < 10 ? '#ffb030' : '#ff6020'; b.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
    else if (p.tipo === 'mariposas') { const ab = (p.t >> 3) % 2; b.fillStyle = p.color; b.fillRect(Math.round(p.x) - (ab ? 2 : 1), Math.round(p.y), ab ? 2 : 1, 2); b.fillRect(Math.round(p.x) + 1, Math.round(p.y), ab ? 2 : 1, 2); b.fillStyle = '#303030'; b.fillRect(Math.round(p.x), Math.round(p.y), 1, 2); }
  }
  b.globalAlpha = 1;
}

// --- Cosas que pasan al caminar ---
function pasoFXMundo(m) {
  // las baldosas sacudidas se van calmando
  const n = Math.max(1, Math.min(4, tick - FXM.ult)); FXM.ult = tick;
  for (const k of Object.keys(FXM.sacude)) { FXM.sacude[k] -= n; if (FXM.sacude[k] <= 0) delete FXM.sacude[k]; }
  for (let i = 0; i < n; i++) for (const p of FXM.parts) { p.t++; p.vx += p.ax; p.vy += p.ay; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.tam += p.crece; }
  FXM.parts = FXM.parts.filter(p => p.t < p.vida && p.tam > 0);
  if (!S.moviendo) { FXM.ultClave = null; return; }
  const tx = S.x + DX[S.dir], ty = S.y + DY[S.dir], clave = S.mapa + ':' + tx + ',' + ty;
  if (clave === FXM.ultClave) return;
  FXM.ultClave = clave;
  const ch = m.grilla[ty] && m.grilla[ty][tx];
  if (ch === ',' || ch === 'u') { // pasto alto: se sacude y saltan hojitas
    FXM.sacude[tx + ',' + ty] = 16;
    for (let i = 0; i < 5; i++) FXM.parts.push({ x: tx * T + rnd(3, 13), y: ty * T + rnd(6, 12), vx: rnd(-0.8, 0.8), vy: rnd(-1.6, -0.8), ax: 0, ay: 0.12, vida: 18, t: 0, tam: 1.3, crece: 0, rot: rnd(0, 6), vr: rnd(-0.3, 0.3), alfa: 1, forma: 'hoja', color: ch === 'u' ? '#c8b060' : elegirDe(['#58a848', '#88d070', '#3a8038']) });
  } else if ((S.bici || held.b) && !enAgua(m)) { // corriendo o en bici: polvito en los pies
    FXM.parts.push({ x: S.x * T + 8, y: S.y * T + 14, vx: -DX[S.dir] * 0.4, vy: -0.2, ax: 0, ay: 0, vida: 14, t: 0, tam: 1.6, crece: 0.12, rot: 0, vr: 0, alfa: 0.6, forma: 'polvo', color: ch === '-' || ch === 'w' ? '#e8d8a8' : '#f0f0e0' });
  }
  if (ch === 'N' || ch === 'Z') FXM.parts.push({ x: tx * T + 8, y: ty * T + 13, vx: 0, vy: -0.3, ax: 0, ay: 0, vida: 12, t: 0, tam: 1.2, crece: 0.1, rot: 0, vr: 0, alfa: 0.8, forma: 'polvo', color: '#ffffff' });
}
function sueloAnimado(m, x0, y0, x1, y1, cx, cy) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const ch = m.grilla[y][x];
    if (ch === '~') { // brillitos en el agua
      const h = (x * 73 + y * 151) % 97, fase = (tick + h * 7) % 120;
      if (fase < 14) {
        const px = x * T - cx + (h % 12) + 2, py = y * T - cy + ((h >> 2) % 10) + 3, s = fase < 7 ? fase >> 1 : (14 - fase) >> 1;
        b.fillStyle = '#ffffff'; b.fillRect(px - s, py, s * 2 + 1, 1); b.fillRect(px, py - s, 1, s * 2 + 1);
      }
    } else if (ch === 'L') { // lava: brilla y burbujea
      b.globalAlpha = 0.12 + 0.1 * Math.sin(tick / 12 + x + y);
      b.fillStyle = '#fff060'; b.fillRect(x * T - cx, y * T - cy, 16, 16);
      b.globalAlpha = 1;
      const h = (x * 31 + y * 17) % 50, f = (tick + h * 5) % 70;
      if (f < 20) { b.fillStyle = f < 14 ? '#ffd040' : '#ff8020'; const r = f < 14 ? 1 + (f >> 2) : 1; b.fillRect(x * T - cx + 3 + (h % 9), y * T - cy + 10 - (f >> 1), r, r); }
    }
  }
}
function sombraPj(x, y, ancho = 5) {
  b.fillStyle = 'rgba(20,30,20,0.25)';
  b.beginPath(); b.ellipse(Math.round(x) + 8, Math.round(y) + 15, ancho, 2, 0, 0, Math.PI * 2); b.fill();
}
// Los vecinos miran para los costados cuando Felipe está lejos (solo el dibujo, no cambia nada del juego)
function dirVisualNPC(n) {
  if (Math.abs(n.x - S.x) + Math.abs(n.y - S.y) <= 3) return n.dir;
  const h = (n.x * 13 + n.y * 7) % 23, ciclo = (tick + h * 37) % 420;
  if (ciclo < 300) return n.dir;
  return [n.dir, 2, 3, 0][((tick + h * 37) / 420 | 0) % 4];
}
function dibujarFXMundo(m, cx, cy) {
  b.save(); b.translate(-cx, -cy);
  for (const p of FXM.parts) dibujarParticula(p);
  b.restore();
  ambiente(m, cx, cy);
}
// La caja de diálogo sube deslizándose (solo cuando aparece, no en cada renglón)
let _dlgAntes = false, _dlgSube = 0;
function desplazamientoDialogo() {
  const hay = !!ui.dialogo;
  if (hay && !_dlgAntes && S.escena !== 'batalla') _dlgSube = 6;
  _dlgAntes = hay;
  if (_dlgSube > 0) { _dlgSube--; return (_dlgSube + 1) * 7; }
  return 0;
}

// Sombras en el piso de árboles y casas: dan sensación de volumen (como si fuera 3D)
function sombrasMundo(m, x0, y0, x1, y1, cx, cy) {
  b.fillStyle = 'rgba(20,40,20,0.22)';
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const ch = m.grilla[y][x];
    if (ch !== 'T' && ch !== 'Y' && ch !== 'C' && ch !== 'A') continue;
    const abajo = m.grilla[y + 1] && m.grilla[y + 1][x];
    if (!abajo || 'TYCA#'.includes(abajo)) continue;
    b.beginPath(); b.ellipse(x * T - cx + 10, (y + 1) * T - cy + 1.5, 7, 2.5, 0, 0, Math.PI * 2); b.fill();
  }
  b.fillStyle = 'rgba(10,20,10,0.24)';
  for (const e of m.edificios || []) {
    const ex = e.x * T - cx, ey = e.y * T - cy, ew = e.w * T, eh = e.h * T;
    b.beginPath(); b.moveTo(ex + ew, ey + 8); b.lineTo(ex + ew + 5, ey + 12); b.lineTo(ex + ew + 5, ey + eh + 4); b.lineTo(ex + 5, ey + eh + 4); b.lineTo(ex, ey + eh); b.lineTo(ex + ew, ey + eh); b.closePath(); b.fill();
  }
}
