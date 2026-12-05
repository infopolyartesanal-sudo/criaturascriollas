'use strict';
// ===== Motor de pixel-art: dibuja sprites a partir de figuras simples =====

function hexRgb(h) {
  h = h.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function rgbHex(r, g, b) {
  return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
const _cacheTono = {};
// f < 1 oscurece, f > 1 aclara
function tono(h, f) {
  const k = h + f;
  if (_cacheTono[k]) return _cacheTono[k];
  const [r, g, b] = hexRgb(h);
  let out;
  if (f < 1) out = rgbHex(r * f, g * f, b * f);
  else out = rgbHex(r + (255 - r) * (f - 1), g + (255 - g) * (f - 1), b + (255 - b) * (f - 1));
  _cacheTono[k] = out;
  return out;
}
function nuevoCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function enPoligono(x, y, pts) {
  let dentro = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) dentro = !dentro;
  }
  return dentro;
}
// Línea de puntos (Bresenham) como lista de primitivas 'd'
function linea(x0, y0, x1, y1, c) {
  const out = [];
  let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx + dy;
  while (true) {
    out.push(['d', x0, y0, c]);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
  return out;
}

// Primitivas:
//  ['e', cx, cy, rx, ry, color, flags]  elipse (con sombreado automático)
//  ['r', x, y, w, h, color, flags]      rectángulo
//  ['p', [[x,y],...], color, flags]     polígono
//  ['d', x, y, color, flags]            punto
// flags: 'c' = solo pinta sobre lo ya pintado, 's' = sin sombreado
function rasterizar(tam, prims, op = {}) {
  const sombra = op.sombra !== false, borde = op.borde !== false;
  const g = new Array(tam * tam).fill(null);
  for (const p of prims) {
    const t = p[0];
    const flag = (t === 'p' ? p[3] : t === 'd' ? p[4] : p[6]) || '';
    const clip = flag.includes('c'), sinSombra = flag.includes('s');
    for (let py = 0; py < tam; py++) {
      for (let px = 0; px < tam; px++) {
        const x = px + 0.5, y = py + 0.5, i = py * tam + px;
        let col = null;
        if (t === 'e') {
          const nx = (x - p[1]) / p[3], ny = (y - p[2]) / p[4];
          if (nx * nx + ny * ny <= 1) {
            col = p[5];
            if (sombra && !sinSombra) {
              if (ny > 0.5 || nx > 0.72) col = tono(col, 0.8);
              else if (ny < -0.45 && nx < 0) col = tono(col, 1.2);
            }
          }
        } else if (t === 'r') {
          if (x >= p[1] && x < p[1] + p[3] && y >= p[2] && y < p[2] + p[4]) col = p[5];
        } else if (t === 'p') {
          if (enPoligono(x, y, p[1])) col = p[2];
        } else if (t === 'd') {
          if (px === p[1] && py === p[2]) col = p[3];
        }
        if (col === null) continue;
        if (clip && !g[i]) continue;
        g[i] = col;
      }
    }
  }
  let out = g;
  if (borde) {
    out = g.slice();
    for (let py = 0; py < tam; py++) {
      for (let px = 0; px < tam; px++) {
        const i = py * tam + px;
        if (g[i]) continue;
        let n = null;
        if (px > 0 && g[i - 1]) n = g[i - 1];
        else if (px < tam - 1 && g[i + 1]) n = g[i + 1];
        else if (py > 0 && g[i - tam]) n = g[i - tam];
        else if (py < tam - 1 && g[i + tam]) n = g[i + tam];
        if (n) out[i] = tono(n, 0.32);
      }
    }
  }
  const c = nuevoCanvas(tam, tam), ctx = c.getContext('2d'), img = ctx.createImageData(tam, tam);
  for (let i = 0; i < out.length; i++) {
    if (!out[i]) continue;
    const [r, gg, bb] = hexRgb(out[i]);
    img.data[i * 4] = r; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = bb; img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}
function espejar(c) {
  const m = nuevoCanvas(c.width, c.height), x = m.getContext('2d');
  x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0);
  return m;
}
// Versión en blanco (para destellos de evolución / captura)
function silueta(c, color = '#ffffff') {
  const m = nuevoCanvas(c.width, c.height), x = m.getContext('2d');
  x.drawImage(c, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  return m;
}

// ===== Personajes humanos (16x16) =====
// dir: 0 abajo, 1 arriba, 2 izquierda, 3 derecha · frame: 0 parado, 1 y 2 caminando
const _cacheChar = {};
// Personajes 16x26 con volumen (pedido de Felipe, 05/12/2026: "parecen levitar, que se vea más 3D").
// Se pintan píxel por píxel por partes (cabeza, pelo, remera, brazos, piernas, zapatillas) y después:
//  - luz desde arriba a la izquierda (borde claro) y sombra del lado derecho y abajo,
//  - contorno oscuro del color de cada parte (no negro),
//  - caminar en 3 cuadros: quieto, paso con un pie y paso con el otro, con los brazos al revés de las
//    piernas y el cuerpo que baja un píxel en cada paso (así se ve que pisa).
// Los pies tocan la fila 24: dibujarPersonaje() los apoya en el piso de la baldosa.
const CHAR_W = 16, CHAR_H = 26;
function spriteChar(pal, dir, frame) {
  const clave = pal.id + '_' + dir + '_' + frame + '_v2';
  if (_cacheChar[clave]) return _cacheChar[clave];
  if (dir === 3) {
    const c = espejar(spriteChar(pal, 2, frame));
    _cacheChar[clave] = c;
    return c;
  }
  const col = [], part = [];
  for (let y = 0; y < CHAR_H; y++) { col.push(new Array(CHAR_W).fill(null)); part.push(new Array(CHAR_W).fill(null)); }
  const R = (x, y, w, h, c, p) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
      if (yy < 0 || yy >= CHAR_H || xx < 0 || xx >= CHAR_W) continue;
      col[yy][xx] = c; part[yy][xx] = p;
    }
  };
  const borrar = (x, y) => { if (col[y]) { col[y][x] = null; part[y][x] = null; } };
  const zap = pal.zapas || '#4a3428';
  const lejos = c => tono(c, 0.78); // la pierna/brazo de atrás, más oscuro
  const bj = frame ? 1 : 0;        // al dar el paso el cuerpo baja un píxel
  const H0 = 2 + bj;               // fila de arriba de la cabeza
  const T0 = 13 + bj;              // fila de arriba del torso
  const largo = pal.guardapolvo ? 3 : 0;

  // ---------- Piernas y zapatillas ----------
  if (dir === 0 || dir === 1) {
    const pierna = (x, alto, abajo, c, cz) => { R(x, 19, 3, alto, c, 'pant' + x); R(x, abajo - 1, 3, 2, cz, 'zap' + x); };
    if (frame === 0) { pierna(5, 4, 24, pal.pant, zap); pierna(8, 4, 24, pal.pant, zap); }
    else if (frame === 1) { pierna(5, 2, 22, pal.pant, zap); pierna(8, 4, 24, pal.pant, zap); }
    else { pierna(5, 4, 24, pal.pant, zap); pierna(8, 2, 22, pal.pant, zap); }
  } else { // de costado, mirando a la izquierda
    if (frame === 0) { R(6, 19, 4, 4, pal.pant, 'pant'); R(5, 23, 5, 2, zap, 'zap'); }
    else {
      // pierna de adelante (más clara) y de atrás (más oscura); los dos cuadros cambian cuál es cuál
      const cA = frame === 1 ? pal.pant : lejos(pal.pant), cB = frame === 1 ? lejos(pal.pant) : pal.pant;
      R(9, 19, 3, 3, cB, 'pantB'); R(10, 21, 3, 2, frame === 1 ? lejos(zap) : zap, 'zapB');
      R(5, 19, 3, 2, cA, 'pantA'); R(4, 21, 3, 2, cA, 'pantA'); R(2, 23, 4, 2, frame === 1 ? zap : lejos(zap), 'zapA');
    }
  }
  // ---------- Pelo largo (por detrás) ----------
  if (pal.peloLargo) {
    if (dir === 2) R(8, H0 + 4, 4, 8, pal.pelo, 'pelo');
    else R(2, H0 + 4, 12, dir === 1 ? 9 : 8, pal.pelo, 'pelo');
  }
  // ---------- Torso ----------
  if (dir === 0 || dir === 1) {
    R(4, T0, 8, 6 + largo, pal.remera, 'remera');
    if (pal.raya) { R(6, T0, 1, 5, pal.raya, 'raya'); R(9, T0, 1, 5, pal.raya, 'raya'); }
    if (pal.guardapolvo && dir === 0) R(7, T0 + 1, 2, 6 + largo, tono(pal.remera, 0.85), 'remera');
    R(4, T0 + 5 + largo, 8, 1, tono(pal.pant, 0.8), 'cinto');
    // brazos (2 px): al caminar, uno va para adelante (mano más abajo) y el otro para atrás
    const brazo = (x, d) => { R(x, T0, 2, 3 + d, pal.remera, 'manga' + x); R(x, T0 + 3 + d, 2, 2, pal.piel, 'mano' + x); };
    if (frame === 0) { brazo(2, 0); brazo(12, 0); }
    else if (frame === 1) { brazo(2, -1); brazo(12, 1); }
    else { brazo(2, 1); brazo(12, -1); }
    R(6, T0 - 1, 4, 1, pal.piel, 'cuello');
  } else {
    R(5, T0, 6, 6 + largo, pal.remera, 'remera');
    if (pal.raya) R(8, T0, 1, 5, pal.raya, 'raya');
    R(5, T0 + 5 + largo, 6, 1, tono(pal.pant, 0.8), 'cinto');
    R(7, T0 - 1, 3, 1, pal.piel, 'cuello');
    // el brazo de nuestro lado
    if (frame === 0) { R(7, T0, 2, 4, pal.remera, 'manga'); R(7, T0 + 4, 2, 2, pal.piel, 'mano'); }
    else if (frame === 1) { R(8, T0, 2, 3, pal.remera, 'manga'); R(9, T0 + 3, 2, 2, pal.piel, 'mano'); }
    else { R(6, T0, 2, 3, pal.remera, 'manga'); R(4, T0 + 3, 2, 2, pal.piel, 'mano'); }
  }
  // ---------- Cabeza ----------
  const filasCab = dir === 2
    ? [[6, 10], [5, 11], [4, 11], [4, 11], [4, 11], [4, 11], [4, 11], [4, 11], [5, 11], [6, 10]]
    : [[5, 10], [4, 11], [3, 12], [3, 12], [3, 12], [3, 12], [3, 12], [3, 12], [4, 11], [5, 10]];
  filasCab.forEach(([a, z], i) => R(a, H0 + i, z - a + 1, 1, pal.piel, 'cara'));
  if (dir === 2) R(3, H0 + 5, 1, 2, pal.piel, 'cara'); // nariz
  // pelo
  const pelo = (x, y, w, h) => R(x, y, w, h, pal.pelo, 'pelo');
  if (dir === 1) { filasCab.forEach(([a, z], i) => { if (i < 9) R(a, H0 + i, z - a + 1, 1, pal.pelo, 'pelo'); }); }
  else if (dir === 0) { pelo(4, H0, 8, 3); pelo(3, H0 + 2, 1, 4); pelo(12, H0 + 2, 1, 4); pelo(5, H0 + 3, 2, 1); pelo(9, H0 + 3, 2, 1); }
  else { pelo(5, H0, 7, 3); pelo(9, H0 + 3, 3, 4); pelo(4, H0 + 2, 2, 1); }
  // sombreros
  if (pal.gorra) {
    const g = pal.gorra, gv = tono(g, 0.72);
    if (dir === 2) { R(5, H0 - 1, 7, 4, g, 'gorra'); borrar(5, H0 - 1); R(1, H0 + 3, 6, 1, gv, 'visera'); }
    else { R(4, H0 - 1, 8, 4, g, 'gorra'); R(3, H0 + 1, 10, 2, g, 'gorra'); borrar(4, H0 - 1); borrar(11, H0 - 1); if (dir === 0) R(3, H0 + 3, 10, 1, gv, 'visera'); else R(4, H0 + 3, 8, 1, tono(g, 0.85), 'gorra'); }
    if (pal.raya && dir !== 1) R(dir === 2 ? 8 : 7, H0 - 1, dir === 2 ? 1 : 2, 3, pal.raya, 'raya');
  } else if (pal.boina) {
    R(2, H0, 12, 2, pal.boina, 'boina'); R(4, H0 - 1, 8, 1, pal.boina, 'boina');
  } else if (pal.sombrero) {
    R(1, H0 + 2, 14, 1, tono(pal.sombrero, 0.8), 'ala'); R(4, H0 - 1, 8, 3, pal.sombrero, 'copa'); R(4, H0 + 1, 8, 1, tono(pal.sombrero, 0.65), 'cinta');
  }
  // cara
  const ojo = '#202028';
  if (dir === 0) {
    R(5, H0 + 5, 1, 2, ojo, 'ojo'); R(10, H0 + 5, 1, 2, ojo, 'ojo');
    R(5, H0 + 5, 1, 1, '#505060', 'ojo'); R(10, H0 + 5, 1, 1, '#505060', 'ojo');
    R(4, H0 + 7, 1, 1, tono(pal.piel, 0.92), 'cara'); R(11, H0 + 7, 1, 1, tono(pal.piel, 0.92), 'cara');
    if (pal.barba) R(5, H0 + 7, 6, 2, pal.barba, 'barba'); else R(7, H0 + 8, 2, 1, tono(pal.piel, 0.78), 'boca');
  } else if (dir === 2) {
    R(5, H0 + 5, 1, 2, ojo, 'ojo');
    if (pal.barba) R(4, H0 + 7, 4, 2, pal.barba, 'barba');
  }

  // ---------- Volumen: luz arriba-izquierda, sombra derecha-abajo, contorno ----------
  const c = nuevoCanvas(CHAR_W, CHAR_H), x = c.getContext('2d');
  const img = x.createImageData(CHAR_W, CHAR_H), d = img.data;
  const lleno = (xx, yy) => yy >= 0 && yy < CHAR_H && xx >= 0 && xx < CHAR_W && col[yy][xx];
  const mismo = (xx, yy, p) => lleno(xx, yy) && part[yy][xx] === p;
  const pon = (xx, yy, hex, a = 255) => { const [r, g, bb] = hexRgb(hex), i = (yy * CHAR_W + xx) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = bb; d[i + 3] = a; };
  for (let yy = 0; yy < CHAR_H; yy++) for (let xx = 0; xx < CHAR_W; xx++) {
    const cc = col[yy][xx];
    if (cc) {
      const p = part[yy][xx];
      let f = 1;
      if (p !== 'ojo') {
        if (!mismo(xx + 1, yy, p) || !mismo(xx, yy + 1, p)) f = 0.8;        // borde derecho/abajo: sombra
        else if (!mismo(xx - 1, yy, p) || !mismo(xx, yy - 1, p)) f = 1.13;  // borde izquierdo/arriba: luz
      }
      pon(xx, yy, f === 1 ? cc : tono(cc, f));
    } else {
      // contorno: el color de al lado, bien oscuro
      const v = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, bb]) => lleno(xx + a, yy + bb)).find(Boolean);
      if (v) pon(xx, yy, tono(v, 0.38));
    }
  }
  x.putImageData(img, 0, 0);
  _cacheChar[clave] = c;
  return c;
}

// ===== Criaturas =====
// Dibujos de Felipe pasados a pixel-art (img/ -> js/imagenes.js).
// Si una especie tiene dibujo se usa ese; si no, el sprite hecho con figuras.
const _dibujos = {};
function precargarDibujos() {
  const lista = typeof IMAGENES === 'undefined' ? [] : Object.entries(IMAGENES);
  return Promise.all(lista.map(([id, src]) => new Promise(listo => {
    const im = new Image();
    im.onload = () => {
      const c = nuevoCanvas(im.width, im.height);
      c.getContext('2d').drawImage(im, 0, 0);
      _dibujos[id] = c;
      listo();
    };
    im.onerror = listo;
    im.src = src;
  })));
}
const _cacheCriatura = {};
// SHINY: la misma criatura con otros colores (los tonos giran en la rueda de colores)
function variarColor(c0) {
  const c = nuevoCanvas(c0.width, c0.height), x = c.getContext('2d');
  x.drawImage(c0, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    let r = p[i] / 255, g = p[i + 1] / 255, b = p[i + 2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    if (mx - mn < 0.06) continue; // blancos, grises y negros quedan iguales
    const dd = mx - mn, s = l > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn);
    let h = mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4;
    h = (h / 6 + 0.42) % 1;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, pp = 2 * l - q;
    const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? pp + (q - pp) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? pp + (q - pp) * (2 / 3 - t) * 6 : pp; };
    p[i] = f(h + 1 / 3) * 255; p[i + 1] = f(h) * 255; p[i + 2] = f(h - 1 / 3) * 255;
  }
  x.putImageData(d, 0, 0);
  return c;
}
function spriteCriatura(id, espalda, shiny) {
  if (shiny) {
    const k = id + (espalda ? '_b' : '') + '_shiny';
    return _cacheCriatura[k] || (_cacheCriatura[k] = variarColor(spriteCriatura(id, espalda)));
  }
  const clave = id + (espalda ? '_b' : '');
  if (_cacheCriatura[clave]) return _cacheCriatura[clave];
  let c;
  if (_dibujos[id]) {
    c = espalda ? (_dibujos[id + '_espalda'] || espejar(_dibujos[id])) : _dibujos[id];
    _cacheCriatura[clave] = c;
    return c;
  }
  c = rasterizar(32, ESPECIES[id].sprite);
  if (espalda) c = espejar(c);
  _cacheCriatura[clave] = c;
  return c;
}

// ===== Boleadora (la "pokebola" criolla) =====
let _boleadora = null;
// Cuatro boleadoras (05/12/2026): cada una con sus colores de bolas y de tiento
const COLOR_BOLEADORA = {
  boleadora: ['#c08850', '#6cb4ee', '#5a3a1a'],
  superBoleadora: ['#4a80e0', '#f0f0f0', '#203a7a'],
  megaBoleadora: ['#e8c030', '#e03030', '#3a2a10'],
  boleadoraMaestra: ['#9050d0', '#f8e070', '#2a1040'],
};
const _boleadoras = {};
function spriteBoleadora(tipo = 'boleadora') {
  if (_boleadoras[tipo]) return _boleadoras[tipo];
  const [bola, banda, tiento] = COLOR_BOLEADORA[tipo] || COLOR_BOLEADORA.boleadora;
  const P = [
    ...linea(8, 5, 4, 11, tiento),
    ...linea(8, 5, 12, 11, tiento),
    ['e', 8, 4.5, 2.7, 2.7, bola],
    ['e', 4, 11.5, 2.7, 2.7, bola],
    ['e', 12, 11.5, 2.7, 2.7, bola],
    ['r', 5, 4, 6, 1, banda, 'c'],
    ['r', 1, 11, 6, 1, banda, 'c'],
    ['r', 9, 11, 6, 1, banda, 'c'],
  ];
  if (tipo === 'boleadoraMaestra') P.push(['d', 8, 4, '#ffffff'], ['d', 4, 11, '#ffffff'], ['d', 12, 11, '#ffffff']);
  return (_boleadoras[tipo] = rasterizar(16, P));
}

// ===== Baldosas del mapa (16x16) =====
function crearTiles() {
  const t = {};
  const mk = fn => { const c = nuevoCanvas(16, 16), x = c.getContext('2d'); fn(x); return c; };
  const R = (x, a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  const pasto = x => {
    R(x, 0, 0, 16, 16, '#88d070');
    for (const [a, b] of [[2, 3], [10, 1], [6, 9], [12, 11], [1, 13], [13, 6]]) {
      R(x, a, b, 1, 1, '#68b050'); R(x, a + 2, b, 1, 1, '#68b050'); R(x, a + 1, b + 1, 1, 1, '#68b050');
    }
  };
  const piso = x => {
    R(x, 0, 0, 16, 16, '#ecd29a');
    for (const y of [3, 7, 11, 15]) R(x, 0, y, 16, 1, '#d4b070');
    R(x, 4, 0, 1, 3, '#d4b070'); R(x, 12, 4, 1, 3, '#d4b070'); R(x, 7, 8, 1, 3, '#d4b070'); R(x, 14, 12, 1, 3, '#d4b070');
  };
  const sobre = (x, prims) => x.drawImage(rasterizar(16, prims), 0, 0);

  t['.'] = mk(pasto);
  t[','] = mk(x => {
    R(x, 0, 0, 16, 16, '#58a848');
    for (let k = 0; k < 4; k++) {
      const bx = (k % 2) * 8, by = (k >> 1) * 8;
      R(x, bx, by + 7, 8, 1, '#3a8038');
      for (const [o, hh] of [[1, 5], [3, 7], [5, 6]]) {
        R(x, bx + o, by + 7 - hh, 1, hh, '#3a8038');
        R(x, bx + o + 1, by + 8 - hh, 1, hh - 1, '#70c058');
        R(x, bx + o, by + 7 - hh, 1, 1, '#98e078');
      }
    }
  });
  t['='] = mk(x => {
    R(x, 0, 0, 16, 16, '#e8d8a0');
    for (const [a, b] of [[3, 2], [11, 5], [6, 12], [13, 13], [1, 8], [8, 7]]) R(x, a, b, 1, 1, '#d0bc80');
  });
  for (let f = 0; f < 2; f++) {
    t['~' + f] = mk(x => {
      R(x, 0, 0, 16, 16, '#4898e0');
      R(x, 0, 0, 16, 1, '#3a80c8');
      R(x, 2 + f * 2, 4, 5, 1, '#a0d4ff'); R(x, 9 - f * 2, 10, 5, 1, '#a0d4ff');
      R(x, 12 - f, 1, 2, 1, '#78b8f0'); R(x, 1 + f, 13, 2, 1, '#78b8f0');
    });
  }
  t['T'] = mk(x => {
    pasto(x);
    sobre(x, [['r', 6, 11, 4, 4, '#7a4a22'], ['e', 8, 7, 6.6, 5.8, '#2e8b3a'], ['e', 5.5, 5, 2.2, 1.6, '#5cc060', 's'], ['e', 11, 9, 2, 1.4, '#227030', 's']]);
  });
  // Árbol RARO: retorcido y violeta, se corta con CORTE
  t['A'] = mk(x => {
    pasto(x);
    sobre(x, [['p', [[6, 15], [7, 8], [4, 4], [6, 4], [8, 7], [10, 3], [12, 4], [9, 9], [10, 15]], '#4a2a5a'],
      ['e', 4, 4, 3, 2.2, '#9a50c0'], ['e', 11.5, 3.5, 3.4, 2.6, '#b060d8'], ['e', 8, 2, 2.4, 1.8, '#d080f0', 's'], ['d', 3, 3, '#f8e0ff'], ['d', 12, 2, '#f8e0ff']]);
  });
  t['F'] = mk(x => {
    pasto(x);
    const flor = (cx, cy, c) => { R(x, cx - 1, cy, 3, 1, c); R(x, cx, cy - 1, 1, 3, c); R(x, cx, cy, 1, 1, '#f8e040'); };
    flor(4, 4, '#e83a3a'); flor(11, 10, '#e83a3a'); flor(12, 3, '#ffffff'); flor(4, 12, '#ffffff');
  });
  t['f'] = mk(x => {
    pasto(x);
    sobre(x, [['r', 0, 5, 16, 2, '#c08848'], ['r', 0, 10, 16, 2, '#c08848'], ['r', 2, 3, 3, 12, '#a06a30'], ['r', 11, 3, 3, 12, '#a06a30']]);
  });
  t['S'] = mk(x => {
    pasto(x);
    sobre(x, [['r', 7, 10, 2, 5, '#7a4a22'], ['r', 2, 2, 12, 8, '#c89050'], ['r', 4, 4, 8, 1, '#8a5a2a'], ['r', 4, 6, 8, 1, '#8a5a2a']]);
  });
  // Litoral: juncos/totoras en el agua y puente de madera
  t['j'] = mk(x => {
    R(x, 0, 0, 16, 16, '#4898e0');
    R(x, 2, 12, 5, 1, '#a0d4ff'); R(x, 10, 14, 4, 1, '#a0d4ff');
    for (const [a, hh] of [[2, 10], [5, 13], [8, 9], [11, 12], [13, 8]]) {
      R(x, a, 14 - hh, 1, hh, '#3a8038'); R(x, a + 1, 15 - hh, 1, hh - 2, '#70c058');
      R(x, a, 12 - hh, 2, 3, '#8a5a2a');
    }
  });
  t['h'] = mk(x => {
    R(x, 0, 0, 16, 16, '#4898e0');
    R(x, 1, 0, 14, 16, '#b07a40');
    for (const y of [3, 7, 11, 15]) R(x, 1, y, 14, 1, '#7a4a22');
    R(x, 0, 0, 1, 16, '#6a3a1a'); R(x, 15, 0, 1, 16, '#6a3a1a');
  });
  // Selva Misionera: árbol de selva, tierra colorada; cueva: roca, piso de cueva, amatistas
  t['Y'] = mk(x => {
    R(x, 0, 0, 16, 16, '#3a8a3a');
    sobre(x, [['r', 6, 10, 4, 6, '#5a3414'], ['e', 8, 6, 7.6, 6.4, '#1e6a2a'], ['e', 5, 4, 3, 2.2, '#3a9a40', 's'], ['e', 12, 8, 2.4, 2, '#145020', 's']]);
    R(x, 3, 9, 1, 6, '#2a7a2a'); R(x, 13, 7, 1, 7, '#2a7a2a');
  });
  t['q'] = mk(x => {
    R(x, 0, 0, 16, 16, '#c8603a');
    for (const [a, b] of [[3, 2], [11, 5], [6, 12], [13, 13], [1, 8], [8, 7]]) R(x, a, b, 1, 1, '#a84828');
    R(x, 9, 2, 2, 1, '#d87a50'); R(x, 2, 13, 2, 1, '#d87a50');
  });
  t['R'] = mk(x => {
    R(x, 0, 0, 16, 16, '#6a5a4a');
    sobre(x, [['e', 5, 5, 5, 4, '#8a7a68'], ['e', 12, 11, 5, 4.5, '#7a6a58'], ['e', 4, 13, 3.5, 2.5, '#8a7a68']], { borde: false });
  });
  t[':'] = mk(x => {
    R(x, 0, 0, 16, 16, '#9a8670');
    for (const [a, b] of [[3, 2], [11, 5], [6, 12], [13, 13], [1, 8], [8, 7]]) R(x, a, b, 1, 1, '#7a6852');
  });
  t['a'] = mk(x => {
    R(x, 0, 0, 16, 16, '#9a8670');
    sobre(x, [['p', [[2, 15], [5, 3], [8, 15]], '#a050e0'], ['p', [[7, 15], [10, 6], [13, 15]], '#d8a0ff'], ['p', [[11, 15], [14, 9], [15, 15]], '#a050e0']]);
  });
  // Norte: arena, paja brava (con criaturas), cerros de colores y cardones
  const arena = x => {
    R(x, 0, 0, 16, 16, '#e0c890');
    for (const [a, b] of [[3, 2], [11, 5], [6, 12], [13, 13], [1, 8], [8, 7]]) R(x, a, b, 1, 1, '#c8a870');
  };
  t['-'] = mk(arena);
  t['u'] = mk(x => {
    arena(x);
    for (let k = 0; k < 4; k++) {
      const bx = (k % 2) * 8, by = (k >> 1) * 8;
      for (const [o, hh] of [[1, 6], [3, 7], [5, 5], [6, 6]]) {
        R(x, bx + o, by + 8 - hh, 1, hh, '#a08838');
        R(x, bx + o, by + 8 - hh, 1, 1, '#d8c060');
      }
    }
  });
  t['C'] = mk(x => {
    const fr = ['#c84a3a', '#e08a3a', '#9a5aa8', '#d8b050', '#6a9a5a', '#c86a5a'];
    for (let i = 0; i < 6; i++) { R(x, 0, i * 3 - 1, 16, 3, fr[i]); }
    R(x, 0, 15, 16, 1, '#7a3a2a');
    R(x, 3, 4, 2, 1, '#f0b080'); R(x, 10, 10, 3, 1, '#c090d0');
  });
  t['K'] = mk(x => {
    arena(x);
    sobre(x, [['r', 6, 2, 4, 13, '#3a8a4a'], ['r', 2, 6, 3, 6, '#3a8a4a'], ['r', 2, 6, 2, 2, '#3a8a4a'], ['r', 11, 4, 3, 6, '#3a8a4a'],
      ['r', 7, 3, 1, 11, '#5aaa60', 'c'], ['d', 7, 1, '#f0f0a0'], ['d', 12, 3, '#f0f0a0']]);
  });
  // Lava (Gimnasio 7)
  t['L'] = mk(x => {
    R(x, 0, 0, 16, 16, '#d84010');
    R(x, 2, 3, 5, 2, '#f8a020'); R(x, 9, 9, 5, 2, '#f8a020'); R(x, 4, 12, 3, 1, '#f8d040'); R(x, 11, 2, 2, 1, '#f8d040');
    R(x, 0, 7, 3, 1, '#a02008'); R(x, 13, 14, 3, 1, '#a02008');
  });
  // Puna: salinas y cerros nevados
  t['w'] = mk(x => {
    R(x, 0, 0, 16, 16, '#f4f6f8');
    R(x, 0, 7, 16, 1, '#d8dee6'); R(x, 7, 0, 1, 7, '#d8dee6'); R(x, 3, 8, 1, 8, '#d8dee6'); R(x, 12, 8, 1, 8, '#d8dee6');
    R(x, 2, 2, 1, 1, '#ffffff'); R(x, 11, 12, 1, 1, '#ffffff');
  });
  t['N'] = mk(x => {
    R(x, 0, 0, 16, 16, '#e0c890');
    sobre(x, [['p', [[0, 16], [8, 1], [16, 16]], '#7a6a6a'], ['p', [[5, 7], [8, 1], [11, 7], [9, 6], [8, 8], [6, 6]], '#ffffff'], ['p', [[8, 1], [16, 16], [12, 16], [10, 8]], '#5a4a4a', 'c']]);
  });
  // Se rompen con el PICO: X roca (sobre arena), Z bloque de hielo (sobre nieve), O roca de cueva
  const grietas = (x, c) => { R(x, 7, 4, 1, 3, c); R(x, 8, 7, 2, 1, c); R(x, 10, 8, 1, 3, c); R(x, 5, 10, 2, 1, c); };
  t['X'] = mk(x => { arena(x); sobre(x, [['e', 8, 9, 7, 6, '#8a7a6a'], ['e', 6, 7, 3, 2, '#aa9c8a', 's']]); grietas(x, '#3a2e24'); });
  t['Z'] = mk(x => {
    t['w'] && x.drawImage(t['w'], 0, 0);
    sobre(x, [['r', 1, 2, 14, 13, '#9ad8f0'], ['r', 2, 3, 5, 4, '#d8f4ff', 's'], ['r', 1, 12, 14, 3, '#70b0d0', 's']]);
    grietas(x, '#3a78a0');
  });
  t['O'] = mk(x => {
    R(x, 0, 0, 16, 16, '#9a8670');
    sobre(x, [['e', 8, 9, 7, 6, '#6a5a4a'], ['e', 6, 7, 3, 2, '#8a7a68', 's']]);
    grietas(x, '#2a2018');
  });
  // Interiores
  t['_'] = mk(piso);
  t['#'] = mk(x => {
    R(x, 0, 0, 16, 16, '#e8dcc0');
    R(x, 0, 0, 16, 2, '#c8b490');
    R(x, 4, 2, 1, 10, '#dccfae'); R(x, 12, 2, 1, 10, '#dccfae');
    R(x, 0, 12, 16, 4, '#a87850'); R(x, 0, 12, 16, 1, '#c89868');
  });
  t['m'] = mk(x => { piso(x); R(x, 1, 3, 14, 10, '#902828'); R(x, 2, 4, 12, 8, '#c84848'); R(x, 3, 7, 10, 1, '#e87070'); });
  t['r'] = mk(x => { R(x, 0, 0, 16, 16, '#5a7ad0'); R(x, 0, 2, 16, 1, '#8aa8f0'); R(x, 0, 13, 16, 1, '#8aa8f0'); for (let i = 1; i < 16; i += 4) R(x, i, 7, 2, 2, '#f0d060'); });
  t['k'] = mk(x => {
    piso(x);
    const libros = [];
    const cols = ['#d04040', '#4060c0', '#40a050', '#e0b030', '#8040a0'];
    for (let fila = 0; fila < 3; fila++) for (let i = 0; i < 5; i++) libros.push(['r', 2 + i * 2.4, 2 + fila * 4.5, 2, 3.5, cols[(i + fila) % 5]]);
    sobre(x, [['r', 1, 0, 14, 15, '#8a5a2a'], ...libros.map(l => [...l, 'c'])]);
  });
  t['x'] = mk(x => { piso(x); sobre(x, [['r', 1, 10, 14, 5, '#a06a3a'], ['r', 3, 1, 10, 9, '#303040'], ['r', 4, 2, 8, 6, '#70b0e0', 'c']]); });
  t['p'] = mk(x => { piso(x); sobre(x, [['r', 5, 10, 6, 5, '#c0603a'], ['e', 8, 6.5, 5.5, 5, '#3a9a4a'], ['e', 5, 4, 2, 2, '#5cc060', 's']]); });
  t['b'] = mk(x => { piso(x); sobre(x, [['r', 2, 0, 12, 15, '#a06a3a'], ['r', 3, 1, 10, 13, '#f4f4f4'], ['r', 3, 6, 10, 8, '#e05050'], ['r', 3, 9, 10, 1, '#f08080']]); });
  t['t'] = mk(x => { piso(x); sobre(x, [['r', 0, 2, 16, 10, '#c48a50'], ['r', 0, 12, 16, 3, '#8a5a2a'], ['r', 1, 3, 14, 1, '#dca870', 'c']]); });
  t['o'] = t['t'];
  // Gimnasio psíquico: piso violeta y esferas sobre pedestales
  t['v'] = mk(x => {
    R(x, 0, 0, 16, 16, '#b8a0d8');
    R(x, 0, 0, 16, 1, '#a088c8'); R(x, 0, 0, 1, 16, '#a088c8');
    R(x, 7, 7, 2, 2, '#d8c8f0');
  });
  t['g'] = mk(x => {
    R(x, 0, 0, 16, 16, '#b8a0d8');
    sobre(x, [['r', 4, 10, 8, 5, '#6a5a8a'], ['r', 3, 9, 10, 2, '#8a7aaa'], ['e', 8, 6, 4.5, 4.5, '#f85888'], ['e', 6.5, 4.5, 1.3, 1.3, '#ffd0e0', 's']]);
  });
  t['c'] = mk(x => { piso(x); sobre(x, [['r', 1, 8, 14, 7, '#909aa8'], ['r', 3, 1, 10, 7, '#404858'], ['r', 4, 2, 8, 5, '#80e0a0', 'c']]); });
  // ===== Mansión embrujada y Cueva mágica (06/12/2026) =====
  // Q: compuerta de madera vieja en la roca (se corta con CORTE)
  t['Q'] = mk(x => {
    R(x, 0, 0, 16, 16, '#9a8670');
    R(x, 1, 1, 14, 15, '#6a4422');
    for (const xx of [2, 6, 10]) { R(x, xx, 1, 3, 15, '#8a5a2e'); R(x, xx, 1, 1, 15, '#a07040'); }
    R(x, 1, 4, 14, 2, '#4a2c14'); R(x, 1, 11, 14, 2, '#4a2c14');
    R(x, 3, 4, 1, 1, '#c0c0c8'); R(x, 12, 4, 1, 1, '#c0c0c8'); R(x, 3, 11, 1, 1, '#c0c0c8'); R(x, 12, 11, 1, 1, '#c0c0c8');
  });
  // U: lápida
  t['U'] = mk(x => {
    pasto(x); R(x, 0, 0, 16, 16, '#6a8a5a');
    sobre(x, [['r', 3, 4, 10, 11, '#8a8a96'], ['e', 8, 4.5, 5, 3.5, '#8a8a96'], ['r', 4, 13, 8, 2, '#5a5a66'], ['r', 7, 6, 2, 6, '#5a5a66', 'c'], ['r', 5, 8, 6, 1.6, '#5a5a66', 'c']]);
  });
  // D: árbol seco y retorcido
  t['D'] = mk(x => {
    R(x, 0, 0, 16, 16, '#6a8a5a');
    sobre(x, [['p', [[7, 16], [6, 9], [3, 5], [2, 2], [4, 3], [7, 7], [8, 2], [9, 1], [9, 7], [12, 3], [14, 3], [10, 9], [9, 16]], '#3a2a2a']]);
  });
  // M: alfombra vieja de la mansión (ahí aparecen las criaturas)
  t['M'] = mk(x => {
    R(x, 0, 0, 16, 16, '#5a2030');
    R(x, 1, 1, 14, 14, '#7a2a3e');
    for (let i = 0; i < 16; i += 4) { R(x, i, 0, 2, 1, '#c0a040'); R(x, i + 1, 15, 2, 1, '#c0a040'); }
    R(x, 6, 6, 4, 4, '#9a4058'); R(x, 7, 7, 2, 2, '#c0a040');
    R(x, 3, 10, 3, 1, '#3a1420'); R(x, 11, 3, 2, 2, '#3a1420');
  });
  // H: piso de madera vieja
  t['H'] = mk(x => {
    R(x, 0, 0, 16, 16, '#6a5040');
    for (const y of [3, 7, 11, 15]) R(x, 0, y, 16, 1, '#4a3428');
    R(x, 5, 0, 1, 3, '#4a3428'); R(x, 11, 4, 1, 3, '#4a3428'); R(x, 3, 8, 1, 3, '#4a3428'); R(x, 13, 12, 1, 3, '#4a3428');
    R(x, 9, 9, 2, 1, '#7a6050');
  });
  // V: pared vieja de la mansión (papel tapiz violeta despegado)
  t['V'] = mk(x => {
    R(x, 0, 0, 16, 16, '#4a3a5a');
    for (let xx = 2; xx < 16; xx += 5) R(x, xx, 0, 1, 12, '#5a4a6a');
    R(x, 0, 12, 16, 4, '#2a2030'); R(x, 0, 12, 16, 1, '#3a2c40');
    R(x, 9, 3, 4, 5, '#6a5a7a'); R(x, 10, 7, 2, 2, '#4a3a5a');
  });
  // G: pared de cristal de la Cueva mágica
  t['G'] = mk(x => {
    R(x, 0, 0, 16, 16, '#6a4a8a');
    sobre(x, [['p', [[1, 15], [4, 3], [7, 15]], '#d090f0'], ['p', [[6, 15], [10, 1], [14, 15]], '#f0b0e0'], ['p', [[11, 15], [15, 7], [16, 15]], '#a070e0'], ['p', [[9, 6], [10, 2], [11, 6]], '#ffffff']]);
  });
  // P: piso mágico, brilla (ahí aparecen las criaturas)
  t['P'] = mk(x => {
    R(x, 0, 0, 16, 16, '#c8a8e0');
    for (const [a, b] of [[3, 2], [11, 5], [6, 12], [13, 13], [1, 8], [8, 7]]) R(x, a, b, 1, 1, '#ffffff');
    R(x, 10, 10, 3, 1, '#f0c8f8'); R(x, 11, 9, 1, 3, '#f0c8f8');
    R(x, 2, 4, 2, 1, '#a888d0');
  });
  // I: piso de cristal liso (camino)
  t['I'] = mk(x => {
    R(x, 0, 0, 16, 16, '#dccaf0');
    R(x, 0, 0, 16, 1, '#c8b0e8'); R(x, 0, 0, 1, 16, '#c8b0e8');
    R(x, 7, 7, 2, 2, '#ffffff');
  });
  return t;
}

// ===== Edificios =====
function crearEdificio(tipo, w, h, puerta) {
  const c = nuevoCanvas(w * 16, h * 16), x = c.getContext('2d');
  const R = (a, b, ww, hh, col) => { x.fillStyle = col; x.fillRect(a, b, ww, hh); };
  const ancho = w * 16, alto = h * 16;
  if (tipo === 'obelisco') {
    // EL OBELISCO de Buenos Aires: base de piedra, fuste blanco altísimo, ventanita arriba y punta de pirámide
    const cx = ancho / 2;
    R(cx - 14, alto - 10, 28, 8, '#a8a090'); R(cx - 12, alto - 12, 24, 3, '#c8c0b0'); R(cx - 14, alto - 3, 28, 3, '#807868');
    x.fillStyle = '#f2f0ea'; x.beginPath(); x.moveTo(cx - 7, alto - 12); x.lineTo(cx - 4, 14); x.lineTo(cx + 4, 14); x.lineTo(cx + 7, alto - 12); x.fill();
    x.fillStyle = '#d6d2c8'; x.beginPath(); x.moveTo(cx + 1, alto - 12); x.lineTo(cx + 1, 14); x.lineTo(cx + 4, 14); x.lineTo(cx + 7, alto - 12); x.fill();
    x.fillStyle = '#e8e4dc'; x.beginPath(); x.moveTo(cx - 4, 14); x.lineTo(cx, 2); x.lineTo(cx + 4, 14); x.fill();
    R(cx - 1, 18, 2, 3, '#4a5a6a');
    for (let yy = 30; yy < alto - 14; yy += 12) R(cx - 6, yy, 12, 1, '#e0dcd2');
    return c;
  }
  const techoH = (h - 2) * 16 + 4;
  const pared = tipo === 'mansion' ? '#8a8098' : tipo === 'lab' ? '#eef2f6' : tipo.startsWith('gimnasio') ? '#ece4f4' : tipo === 'adobe' ? '#e0c08a' : tipo.startsWith('templo') ? '#d8d0c4' : '#f6eedc';
  R(2, techoH - 4, ancho - 4, alto - techoH + 4, pared);
  R(2, alto - 3, ancho - 4, 3, '#a89878');
  const TECHOS = { lab: '#4f7fa8', casa2: '#3f8f6f', centro: '#d84848', gimnasio: '#7a4aa8', gimnasio2: '#7a6a5a', gimnasio3: '#3f8a3a', gimnasio4: '#3a7ab0', gimnasio5: '#2a2040', gimnasio6: '#c83a3a', gimnasio7: '#e06a20', gimnasio8: '#3a3a8a', gimnasioLiga: '#5a9ad8', adobe: '#9a6a3a', mansion: '#3a2a4a',
    // templos de los guardianes de las gemas: techo del color de cada clan
    templo_mente: '#c030a0', templo_alma: '#8a4ae0', templo_poder: '#c02828', templo_realidad: '#2a1a2a', templo_espacio: '#2a5ac8', templo_tiempo: '#b08a30' };
  const tc = TECHOS[tipo] || '#c8553a';
  R(0, 0, ancho, techoH, tc);
  let fila = 0;
  for (let yy = 5; yy < techoH - 2; yy += 5, fila++) {
    R(0, yy, ancho, 1, tono(tc, 0.75));
    for (let xx = (fila % 2) * 4; xx < ancho; xx += 8) R(xx, yy - 4, 1, 4, tono(tc, 0.85));
  }
  R(0, 0, ancho, 2, tono(tc, 1.25));
  R(0, techoH - 2, ancho, 2, tono(tc, 0.6));
  if (tipo === 'mansion') {
    // MANSIÓN EMBRUJADA: dos torrecitas, ventanas con luz amarilla (algunas rotas) y un murciélago
    R(4, 0, 10, techoH, tono(tc, 0.8)); R(ancho - 14, 0, 10, techoH, tono(tc, 0.8));
    for (const tx of [9, ancho - 9]) { x.fillStyle = tono(tc, 0.7); x.beginPath(); x.moveTo(tx - 7, 6); x.lineTo(tx, -6); x.lineTo(tx + 7, 6); x.fill(); }
    for (let i = 0; i < w; i++) if (i !== puerta) {
      const vx = i * 16 + 4, vy = techoH + 3;
      R(vx, vy, 8, 9, '#2a2030'); R(vx + 1, vy + 1, 6, 7, (i * 7) % 3 ? '#f0d060' : '#3a3048'); R(vx + 4, vy, 1, 9, '#2a2030'); R(vx, vy + 4, 8, 1, '#2a2030');
    }
    R(ancho / 2 - 5, 8, 2, 1, '#101010'); R(ancho / 2 - 3, 7, 6, 2, '#101010'); R(ancho / 2 + 3, 8, 2, 1, '#101010'); // murciélago
  }
  if (tipo === 'lab') { R(ancho / 2 - 6, 6, 12, 10, '#f8f8f8'); R(ancho / 2 - 1, 8, 2, 6, '#40a050'); R(ancho / 2 - 4, 10, 8, 2, '#40a050'); }
  else if (tipo === 'centro') {
    // Cartel del CEMIC: cruz roja sobre fondo blanco
    R(ancho / 2 - 8, 5, 16, 13, '#ffffff'); R(ancho / 2 - 8, 5, 16, 1, '#c03030'); R(ancho / 2 - 8, 17, 16, 1, '#c03030');
    R(ancho / 2 - 2, 7, 4, 9, '#e03a3a'); R(ancho / 2 - 5, 10, 10, 3, '#e03a3a');
  } else if (tipo === 'gimnasioLiga') {
    // LIGA CRIOLLA: techo celeste con una franja blanca y el SOL DE MAYO
    const cx = ancho / 2;
    R(0, techoH / 3, ancho, techoH / 3, '#f4f4f4');
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; R(cx + Math.cos(a) * 9 - 1, techoH / 2 + Math.sin(a) * 9 - 1, 2, 2, '#e8a020'); }
    x.fillStyle = '#f8c830'; x.beginPath(); x.arc(cx, techoH / 2, 6, 0, Math.PI * 2); x.fill();
    R(cx - 3, techoH / 2 - 2, 2, 2, '#a86010'); R(cx + 1, techoH / 2 - 2, 2, 2, '#a86010'); R(cx - 2, techoH / 2 + 2, 4, 1, '#a86010');
  } else if (tipo.startsWith('gimnasio')) {
    // Cartel con una estrella (insignia)
    const cx = ancho / 2;
    R(cx - 9, 4, 18, 15, '#f8f0ff'); R(cx - 9, 4, 18, 1, '#4a2a6a');
    R(cx - 1, 6, 2, 11, '#f0c030'); R(cx - 5, 10, 10, 2, '#f0c030'); R(cx - 3, 8, 6, 6, '#f0c030'); R(cx - 1, 10, 2, 2, '#f85888');
  } else if (tipo.startsWith('templo')) {
    // Templo de un guardián: una gema en el frente y columnas de piedra
    const cx = ancho / 2;
    R(cx - 2, 4, 4, 14, '#f8f0ff'); R(cx - 5, 7, 10, 8, '#f8f0ff'); R(cx - 3, 6, 6, 10, tono(tc, 1.6)); R(cx - 1, 8, 2, 3, '#ffffff');
    for (let i = 0; i < w; i++) if (i !== puerta) { R(i * 16 + 5, techoH + 1, 6, alto - techoH - 4, '#f2ece2'); R(i * 16 + 4, techoH, 8, 2, '#b8b0a4'); R(i * 16 + 4, alto - 5, 8, 2, '#b8b0a4'); }
  } else { R(ancho - 14, 3, 6, 8, '#8a6a5a'); R(ancho - 15, 2, 8, 2, '#6a4a3a'); }
  const ventanas = tipo === 'lab' ? [1, 4] : tipo.startsWith('gimnasio') ? [1, 5] : tipo.startsWith('templo') ? [] : [1, 3];
  for (const i of ventanas) {
    if (i === puerta) continue;
    const vx = i * 16 + 2, vy = alto - 26;
    R(vx, vy, 12, 11, '#6a4a2a'); R(vx + 1, vy + 1, 10, 9, '#88c8f0');
    R(vx + 1, vy + 1, 4, 3, '#c0e4ff'); R(vx + 6, vy + 1, 1, 9, '#6a4a2a'); R(vx + 1, vy + 5, 10, 1, '#6a4a2a');
  }
  const dx = puerta * 16;
  if (tipo === 'lab' || tipo.startsWith('gimnasio') || tipo === 'centro') {
    R(dx + 2, alto - 17, 12, 15, '#5a6a7a'); R(dx + 3, alto - 16, 10, 14, '#90d0f0'); R(dx + 7, alto - 16, 2, 14, '#5a6a7a'); R(dx + 4, alto - 15, 2, 4, '#d0f0ff');
  } else {
    R(dx + 3, alto - 16, 10, 14, '#5a3214'); R(dx + 4, alto - 15, 8, 13, '#9a6232'); R(dx + 10, alto - 9, 1, 2, '#f0d060');
  }
  x.strokeStyle = tono(tc, 0.35); x.lineWidth = 1;
  x.strokeRect(0.5, 0.5, ancho - 1, techoH - 1);
  x.strokeStyle = '#7a6a5a';
  x.strokeRect(2.5, techoH - 0.5, ancho - 5, alto - techoH);
  return c;
}

