'use strict';
// =====================================================================================
// ===== VISTA 3D DEL MAPA (pedido de Felipe, 05/12/2026, con capturas de Pokémon Negro 2) =====
// El piso se ve inclinado, con perspectiva: lo que está lejos se ve más chico y arriba, hay cielo,
// nubes y montañas en el horizonte, y una neblina suave a lo lejos. Los árboles, las rocas, los
// cerros, las casas, las personas y las criaturas se dibujan PARADOS (de frente), cada uno del tamaño
// que le toca según qué tan lejos esté. Todo dibujado con código, sin copiar nada.
// Cómo funciona (como el "modo 7" de las consolas viejas):
//  1) el piso de todo el mapa se pinta una vez en un lienzo grande (con lo animado cerca de Felipe
//     repintado en cada cuadro),
//  2) cada fila de la pantalla toma una franja de ese lienzo, más ancha cuanto más lejos,
//  3) después se dibujan las cosas paradas, de la más lejana a la más cercana.
// El juego (caminar, chocar, hablar) no cambia: es solo otra forma de dibujar el mismo mapa.
// Se puede apagar en MENÚ → OPCIONES → VISTA 3D. En interiores y lugares chicos se usa la vista de siempre.
// =====================================================================================
const V3 = {
  activa: (() => { try { return localStorage.getItem('cc_3d') !== 'no'; } catch (e) { return true; } })(),
  // Cámara alta, como mirando desde arriba y un poco inclinada (pedido de Felipe: con el cielo y el
  // horizonte a la vista, el mapa "parecía una isla flotando"). El horizonte quedó MUY por encima de la
  // pantalla: el piso la llena entera y lo de arriba se ve apenas más chico.
  HOR: -150,     // fila (imaginaria, fuera de la pantalla) del horizonte
  VP: 258,       // distancia del horizonte a los pies de Felipe → Felipe en la fila 108
  VMIN: 150,     // la fila de arriba de la pantalla
  K: 0, F: 0,
  PAD: 30,       // baldosas de margen alrededor del mapa
  cache: null, cacheMapa: null,
};
V3.K = (V3.VP * V3.VP) / 0.85;   // la inclinación: el piso se achica a lo alto un 15% donde está Felipe
V3.F = (1.08 * V3.K) / V3.VP;     // y a lo ancho, cerca de Felipe, todo se ve un 8% más grande

function alternar3D() {
  V3.activa = !V3.activa;
  try { localStorage.setItem('cc_3d', V3.activa ? 'si' : 'no'); } catch (e) {}
}
// Baldosas que se dibujan paradas, y qué alto tienen (en baldosas)
const PARADAS = { T: 1.35, Y: 1.5, C: 1.2, A: 1.3, K: 1.1, N: 1.25, R: 1.15, O: 1.0, X: 0.9, Z: 0.95, D: 1.4, U: 0.8, G: 1.2, Q: 1.0 };

function usar3D(m) {
  if (!V3.activa || m.oscuro || ui.raid) return false;
  const mw = m.grilla[0].length, mh = m.grilla.length;
  if (mw * T <= W * 1.15 && mh * T <= H * 1.3) return false; // lugares chicos (casas, gimnasios chicos)
  const pf = perfilMapa(m);
  return !pf.interior;
}

// ---------- El piso de todo el mapa en un lienzo ----------
function baseDe(m, x, y) {
  // para una baldosa "parada" (árbol, roca), qué piso va abajo: el más común de alrededor
  const cuenta = {};
  for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]) {
    const ch = m.grilla[y + c] && m.grilla[y + c][x + a];
    if (ch && !PARADAS[ch] && ch !== '#') cuenta[ch] = (cuenta[ch] || 0) + 1;
  }
  const mejor = Object.entries(cuenta).sort((p, q) => q[1] - p[1])[0];
  return mejor ? mejor[0] : (m.cueva ? ':' : '.');
}
function prepararCache3D(m) {
  if (V3.cacheMapa === S.mapa && V3.cache) return V3.cache;
  const mw = m.grilla[0].length, mh = m.grilla.length, P = V3.PAD;
  const c = nuevoCanvas((mw + 2 * P) * T, (mh + 2 * P) * T), x = c.getContext('2d');
  // afuera del mapa: más de lo mismo que hay en el borde (monte, arena, roca o nieve)
  const borde = {};
  for (let i = 0; i < mw; i++) for (const j of [0, mh - 1]) { const ch = m.grilla[j][i]; borde[ch] = (borde[ch] || 0) + 1; }
  const chB = Object.entries(borde).sort((p, q) => q[1] - p[1])[0][0];
  const fondo = PARADAS[chB] ? (m.cueva ? '#3a3430' : chB === 'N' || chB === 'Z' ? '#e8eef4' : chB === 'C' || chB === 'K' || chB === 'X' ? '#d8b878' : '#3f7a3c') : null;
  if (fondo) { x.fillStyle = fondo; x.fillRect(0, 0, c.width, c.height); }
  else { const pat = x.createPattern(TILES[chB] || TILES['.'], 'repeat'); x.fillStyle = pat; x.fillRect(0, 0, c.width, c.height); }
  const bases = {};
  for (let y = 0; y < mh; y++) for (let i = 0; i < mw; i++) {
    let ch = m.grilla[y][i];
    if (PARADAS[ch]) { ch = baseDe(m, i, y); bases[i + ',' + y] = ch; }
    x.drawImage(ch === '~' ? TILES['~0'] : TILES[ch] || TILES['.'], (i + P) * T, (y + P) * T);
  }
  V3.cache = c; V3.cacheMapa = S.mapa; V3.bases = bases;
  return c;
}
// Repinta lo que se mueve (pasto, agua, flores, lava) cerca de Felipe
function refrescarCache3D(m, px, py) {
  const c = V3.cache.getContext('2d'), P = V3.PAD, mw = m.grilla[0].length, mh = m.grilla.length;
  const tx = Math.floor(px / T), ty = Math.floor(py / T), agua = (tick >> 5) % 2;
  for (let y = Math.max(0, ty - 18); y <= Math.min(mh - 1, ty + 3); y++) for (let x = Math.max(0, tx - 14); x <= Math.min(mw - 1, tx + 14); x++) {
    const ch = m.grilla[y][x];
    if (ch === '~' || TILE_VIENTO[ch] && !PARADAS[ch] || ch === 'L') c.drawImage(tileAnimado(ch, x, y, agua), (x + P) * T, (y + P) * T);
  }
}

// ---------- Proyección ----------
// De un punto del piso (en píxeles del mapa) a la pantalla: { x, y, s } (s = cuánto se agranda)
function proyectar(wx, wy, cam) {
  const z = cam.y + V3.K / V3.VP - wy;      // distancia hacia adelante
  if (z <= 1) return null;
  const v = V3.K / z;
  if (v < V3.VMIN - 60) return null; // un poco más allá del borde de arriba (los árboles altos asoman)
  const s = (V3.F * v) / V3.K;
  return { x: 120 + (wx - cam.x) * s, y: V3.HOR + v, s, v };
}

function dibujarCielo3D(m, cam) {
  const hor = V3.HOR + V3.VMIN;
  const pf = perfilMapa(m);
  const g = b.createLinearGradient(0, 0, 0, hor + 4);
  if (m.cueva) { g.addColorStop(0, '#141018'); g.addColorStop(1, '#3a3038'); }
  else if (pf.tipo === 'nieve') { g.addColorStop(0, '#9cc4e8'); g.addColorStop(1, '#e8f0f8'); }
  else if (pf.tipo === 'polvo') { g.addColorStop(0, '#7ab0e0'); g.addColorStop(1, '#f0e0c0'); }
  else { g.addColorStop(0, '#5aa8ec'); g.addColorStop(1, '#d8f0ff'); }
  b.fillStyle = g; b.fillRect(0, 0, W, hor + 4);
  if (m.cueva) return;
  // nubes
  b.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 5; i++) {
    const x = ((i * 71 - cam.x * 0.05 + tick * 0.05 * (1 + i % 2)) % (W + 60) + W + 60) % (W + 60) - 30, y = 4 + (i * 7) % 14;
    b.beginPath(); b.ellipse(x, y, 14, 3.5, 0, 0, Math.PI * 2); b.ellipse(x + 9, y - 2, 8, 3.5, 0, 0, Math.PI * 2); b.ellipse(x - 8, y + 1, 7, 2.5, 0, 0, Math.PI * 2); b.fill();
  }
  // montañas lejanas (se corren un poquito al moverse: parallax)
  const capas = pf.tipo === 'polvo' ? [['#c8a888', 10, 0.02], ['#b08868', 6, 0.04]]
    : pf.tipo === 'nieve' ? [['#a8b8d0', 14, 0.02], ['#8898b8', 8, 0.04]]
      : [['#9aaccc', 14, 0.02], ['#7a9a8a', 7, 0.05]];
  for (const [color, alto, par] of capas) {
    b.fillStyle = color; b.beginPath(); b.moveTo(0, hor + 2);
    for (let x = 0; x <= W; x += 4) {
      const wx = x + cam.x * par;
      const h = alto * (0.55 + 0.45 * Math.sin(wx / 23) * Math.sin(wx / 9.3 + 1.7));
      b.lineTo(x, hor + 1 - Math.abs(h));
    }
    b.lineTo(W, hor + 2); b.fill();
    if (alto >= 14) { // nieve en las puntas
      b.fillStyle = 'rgba(255,255,255,0.8)';
      for (let x = 0; x <= W; x += 4) { const wx = x + cam.x * par, h = alto * (0.55 + 0.45 * Math.sin(wx / 23) * Math.sin(wx / 9.3 + 1.7)); if (Math.abs(h) > alto * 0.85) b.fillRect(x - 1, hor + 1 - Math.abs(h), 4, 2); }
    }
  }
}

function dibujarPiso3D(cache, cam) {
  const P = V3.PAD * T;
  for (let sy = V3.HOR + V3.VMIN; sy < H; sy++) {
    const v = sy - V3.HOR + 0.5, z = V3.K / v, wy = cam.y + V3.K / V3.VP - z, s = (V3.F * v) / V3.K;
    const sw = W / s, sx = cam.x - 120 / s;
    b.imageSmoothingEnabled = s < 0.8; // lejos, suavizado (si no, titila)
    b.drawImage(cache, sx + P, wy + P, sw, Math.max(0.5, V3.K / (v * v)), 0, sy, W, 1);
  }
  b.imageSmoothingEnabled = false;
}
function niebla3D(m, b) {
  const hor = V3.HOR + V3.VMIN, pf = perfilMapa(m);
  const col = m.cueva ? '58,48,56' : pf.tipo === 'nieve' ? '232,240,248' : pf.tipo === 'polvo' ? '240,224,192' : '216,240,255';
  const g = b.createLinearGradient(0, hor, 0, hor + 46);
  g.addColorStop(0, `rgba(${col},0.3)`); g.addColorStop(1, `rgba(${col},0)`);
  b.fillStyle = g; b.fillRect(0, hor, W, 46);
}

// ---------- Todo el mapa en 3D ----------
function dibujarMundo3D(m) {
  const mw = m.grilla[0].length, mh = m.grilla.length;
  const ox = S.moviendo ? DX[S.dir] * S.prog : 0, oy = S.moviendo ? DY[S.dir] * S.prog : 0;
  const ppx = S.x * T + ox, ppy = S.y * T + oy;
  // la cámara sigue a Felipe con suavidad
  const obj = { x: ppx + 8, y: ppy + 14 };
  if (!V3.cam || V3.camMapa !== S.mapa || Math.abs(V3.cam.x - obj.x) > 64 || Math.abs(V3.cam.y - obj.y) > 64) V3.cam = { ...obj };
  V3.camMapa = S.mapa;
  V3.cam.x += (obj.x - V3.cam.x) * 0.35; V3.cam.y += (obj.y - V3.cam.y) * 0.35;
  const cam = V3.cam;
  const cache = prepararCache3D(m);
  pasoFXMundo(m);
  ui._capa = [];
  refrescarCache3D(m, ppx, ppy);
  b.fillStyle = '#000'; b.fillRect(0, 0, W, H);
  dibujarCielo3D(m, cam);
  dibujarPiso3D(cache, cam);
  // ---- cosas paradas ----
  const lista = [];
  const zMax = V3.K / (V3.VMIN - 2);
  const yLejos = cam.y + V3.K / V3.VP - zMax, yCerca = cam.y + 60;
  const ty0 = Math.max(0, Math.floor(yLejos / T) - 1), ty1 = Math.min(mh - 1, Math.ceil(yCerca / T));
  for (let y = ty0; y <= ty1; y++) {
    const q = proyectar(cam.x, (y + 1) * T, cam); if (!q) continue;
    const ancho = 140 / q.s;
    const tx0 = Math.max(0, Math.floor((cam.x - ancho) / T)), tx1 = Math.min(mw - 1, Math.ceil((cam.x + ancho) / T));
    for (let x = tx0; x <= tx1; x++) {
      const ch = m.grilla[y][x], alto = PARADAS[ch];
      if (!alto) continue;
      lista.push({ wy: (y + 1) * T - 0.5, wx: x * T + 8, alto: 16 * alto, dibujar: g => {
        const img = TILES[ch];
        g.drawImage(img, -8, -16 * alto, 16, 16 * alto);
        // un poco de sombra en la mitad de abajo para que se vea redondo
        g.globalAlpha *= 0.18; g.fillStyle = '#102010'; g.fillRect(-8, -16 * alto * 0.35, 16, 16 * alto * 0.35);
      } });
    }
  }
  // casas
  for (const e of m.edificios || []) {
    const k = e.tipo + e.w + 'x' + e.h + e.puerta;
    if (!EDIF[k]) EDIF[k] = crearEdificio(e.tipo, e.w, e.h, e.puerta);
    const img = EDIF[k], w = e.w * T, h = e.h * T;
    lista.push({ wy: (e.y + e.h) * T, wx: e.x * T + w / 2, ancho: w, alto: h * 1.2, dibujar: g => {
      g.drawImage(img, -w / 2, -h * 1.2, w, h * 1.2);
      g.globalAlpha *= 0.2; g.fillStyle = '#000000'; g.fillRect(-w / 2 + w * 0.82, -h * 1.2, w * 0.18, h * 1.2); // costado en sombra
    } });
  }
  // boleadoras con objetos y las de los iniciales
  for (const it of m.itemsSuelo || []) if (!S.flags['item_' + it.id] && it.x !== undefined)
    lista.push({ wy: it.y * T + 14, wx: it.x * T + 8, dibujar: g => { sombraLocal(g, 4); g.drawImage(spriteBoleadora(), -8, -15 + (((tick + it.x * 9) >> 5) % 2 ? -1 : 0)); } });
  for (const bo of m.boleadoras || []) {
    if (S.flags.inicial === bo.id || S.flags.inicialTomi === bo.id) continue;
    lista.push({ wy: bo.y * T + 14, wx: bo.x * T + 8, dibujar: g => { sombraLocal(g, 4); g.drawImage(spriteBoleadora(), -8, -15); } });
  }
  // barreras de los templos
  if (typeof TEMPLOS !== 'undefined') for (const [k, t] of Object.entries(TEMPLOS)) {
    if (t.ruta !== S.mapa || S.flags['templo_' + k]) continue;
    for (const [x, y] of t.barrera) lista.push({ wy: (y + 1) * T - 1, wx: x * T + 8, dibujar: g => {
      g.globalAlpha *= 0.55 + 0.25 * Math.sin(tick / 7 + x); g.fillStyle = BARRERA[k][0]; g.fillRect(-8, -30, 16, 30);
      g.globalAlpha = 1; g.fillStyle = '#ffffff'; g.fillRect(-8, -30, 16, 1); g.fillStyle = '#404048'; g.fillRect(-8, -32, 2, 32); g.fillRect(6, -32, 2, 32);
    } });
  }
  // vecinos
  for (const n of npcsVisibles()) {
    if (n.criatura) {
      lista.push({ wy: n.y * T + 14, wx: n.x * T + 8, dibujar: g => {
        const tam = n.tam || 40, resp = ((tick >> 4) % 2) ? 1 : 0; sombraLocal(g, 12);
        g.drawImage(spriteCriatura(n.criatura), -tam / 2, -tam + resp, tam, tam - resp);
      } });
      continue;
    }
    lista.push({ wy: n.y * T + 14, wx: n.x * T + 8, pj: true, tx: n.x, ty: n.y, dibujar: g => { sombraLocal(g, 5); pintarPJ(g, n.pal, dirVisualNPC(n), 0, 0, 0); } });
  }
  // Felipe
  let frame = 0;
  if (S.moviendo && !S.bici) frame = S.prog < 12 ? 1 + S.pasoAlt : 0;
  lista.push({ wy: ppy + 14, wx: ppx + 8, pj: true, yo: true, tx: S.x, ty: S.y, dibujar: g => {
    if (S.bici) { sombraLocal(g, 7); dibujarBici(S.dir, -8, -14, g); pintarPJ(g, PAL.felipe, S.dir, 0, 0, -3); return; }
    if (enAgua(m)) {
      const ola = ((tick >> 3) % 2) ? 1 : 0;
      g.fillStyle = '#5a3a1a'; g.fillRect(-8, -6 + ola, 16, 7);
      g.fillStyle = '#9a6a3a'; g.fillRect(-7, -6 + ola, 14, 2); g.fillRect(-7, -3 + ola, 14, 2);
      g.fillStyle = '#e8f4ff'; g.fillRect(-9, ola, 3, 1); g.fillRect(6, ola, 3, 1);
      pintarPJ(g, PAL.felipe, S.dir, 0, 0, -4 + ola);
      return;
    }
    sombraLocal(g, 5);
    pintarPJ(g, PAL.felipe, S.dir, frame, 0, 0);
  } });
  // los otros jugadores de la sala
  for (const e of entesMP()) lista.push({ wy: e.y + 14, wx: e.x + 8, pj: true, tx: e.tx, ty: e.ty, dibujar: g => { sombraLocal(g, 5); pintarPJ(g, e.pal, e.dir, e.f, 0, 0); } });
  // criaturas salvajes en el pasto
  prepararSalvajes();
  for (const c of SALV.lista) {
    const px = c.x * T + (c.mov ? DX[c.dir] * c.prog : 0), py = c.y * T + (c.mov ? DY[c.dir] * c.prog : 0);
    const tx = c.mov && c.prog >= 8 ? c.x + DX[c.dir] : c.x, ty = c.mov && c.prog >= 8 ? c.y + DY[c.dir] : c.y;
    lista.push({ wy: py + 14, wx: px + 8, pj: true, tx, ty, dibujar: g => {
      const salto = c.mov ? -Math.abs(Math.sin(c.prog / 16 * Math.PI)) * 3 : ((tick + c.x * 7) >> 4) % 2 ? -1 : 0;
      if (c.nace > 0) g.globalAlpha *= 1 - c.nace / 20; else sombraLocal(g, 5);
      if (c.dir === 3) { g.save(); g.scale(-1, 1); g.drawImage(spriteCriatura(c.id), -10, -20 + salto, 20, 20); g.restore(); }
      else g.drawImage(spriteCriatura(c.id), -10, -20 + salto, 20, 20);
    } });
  }
  // de lo más lejano a lo más cercano
  lista.sort((p, q) => p.wy - q.wy || p.wx - q.wx);
  const hor = V3.HOR + V3.VMIN;
  let nieblaPuesta = false;
  // lo que queda DELANTE de Felipe y lo tapa se vuelve medio transparente (así nunca se pierde de vista)
  const qF = proyectar(ppx + 8, ppy + 14, cam);
  const tapa = (o, q) => {
    if (!qF || o.yo || o.wy <= ppy + 15) return false;
    const k = o.pj ? q.s * 1.12 : q.s, w = (o.ancho || 16) * k / 2, h = (o.alto || 26) * k;
    return qF.x + 7 > q.x - w && qF.x - 7 < q.x + w && qF.y - 4 > q.y - h && qF.y - 28 < q.y;
  };
  for (const o of lista) {
    const q = proyectar(o.wx, o.wy, cam);
    if (!q) continue;
    if (!nieblaPuesta && q.v > 60) { capa(g => niebla3D(m, g)); nieblaPuesta = true; } // la neblina tapa lo lejano, no lo cercano
    if (q.x < -60 * q.s - (o.ancho || 0) * q.s || q.x > W + 60 * q.s + (o.ancho || 0) * q.s) continue;
    const k = o.pj ? q.s * 1.12 : q.s;
    const alfa = (tapa(o, q) ? 0.45 : 1);
    let pasto = null;
    if (o.pj && o.tx !== undefined) {
      const ch = m.grilla[o.ty] && m.grilla[o.ty][o.tx];
      if ((ch === ',' || ch === 'u') && !(o.yo && S.moviendo && S.prog < 8)) pasto = TILES[ch];
    }
    capa(g => {
      g.imageSmoothingEnabled = false;
      g.globalAlpha = alfa;
      g.translate(q.x, q.y); g.scale(k, k);
      o.dibujar(g);
      g.globalAlpha = 1;
      if (pasto) g.drawImage(pasto, 0, 9, 16, 7, -8, -5, 16, 7); // el pasto alto tapa los pies
    });
  }
  if (!nieblaPuesta) capa(g => niebla3D(m, g));
  // hojitas y polvo que saltan al caminar
  for (const p of FXM.parts) {
    const q = proyectar(p.x, p.y, cam); if (!q) continue;
    const pp = Object.assign({}, p, { x: q.x, y: q.y, tam: p.tam * q.s });
    dibujarParticula(pp);
  }
  ambiente(m, 0, 0);
  ui._cam = null;
  ui._proy = (wx, wy) => proyectar(wx, wy, cam);
  if (S.cartelLugar && S.cartelLugar.t > 0) S.cartelLugar.t--;
}
function sombraLocal(b, r) {
  const a = b.globalAlpha;
  b.globalAlpha = a * 0.28; b.fillStyle = '#142014';
  b.beginPath(); b.ellipse(0, 0, r, r * 0.4, 0, 0, Math.PI * 2); b.fill();
  b.globalAlpha = a;
}
