'use strict';
// =====================================================================================
// ===== PERSONAJES NUEVOS, ESTILO "CHIBI" CON VOLUMEN (pedido de Felipe, 05/12/2026) =====
// Felipe mandó capturas de Pokémon Negro 2: los personajes son chiquitos, cabezones, redondeados,
// con contorno oscuro y luz suave. Estos se dibujan con formas (no píxel por píxel), en alta
// resolución (64x88), con degradés de luz arriba-izquierda y sombra abajo-derecha.
// Se pintan ENCIMA de la imagen del juego, en la pantalla grande (`sc`), así se ven nítidos y no
// pixelados: en el mapa se juntan en `ui._capa` y `dibujar()` los pinta después del piso.
// Caminan en 3 cuadros (quieto, paso con un pie, paso con el otro): piernas que se adelantan,
// brazos al revés y el cuerpo que baja un poquito al pisar.
// Son originales: no copian a ningún personaje de otro juego.
// =====================================================================================
const PJ_W = 64, PJ_H = 88, PJ_PIES = 86;
const _cachePJ = {};

function spritePJ(pal, dir, frame) {
  const clave = pal.id + '_' + dir + '_' + frame;
  if (_cachePJ[clave]) return _cachePJ[clave];
  if (dir === 3) { // a la derecha: el de la izquierda espejado
    const o = spritePJ(pal, 2, frame), c = nuevoCanvas(PJ_W, PJ_H), x = c.getContext('2d');
    x.translate(PJ_W, 0); x.scale(-1, 1); x.drawImage(o, 0, 0);
    return (_cachePJ[clave] = c);
  }
  const c = nuevoCanvas(PJ_W, PJ_H), g = c.getContext('2d');
  g.lineJoin = 'round'; g.lineCap = 'round';
  const by = frame ? 2 : 0;                       // al pisar, el cuerpo baja un poquito
  const sw = frame === 1 ? 1 : frame === 2 ? -1 : 0; // para qué lado va el paso
  const zap = pal.zapas || '#5a3a2a';
  const OJO = '#2a2232';
  // pinta una forma con degradé (luz arriba-izquierda) y contorno oscuro del mismo color
  const forma = (camino, color, op = {}) => {
    g.beginPath(); camino();
    const [x0, y0, x1, y1] = op.caja || [0, 0, PJ_W, PJ_H];
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, tono(color, op.luz || 1.22)); gr.addColorStop(0.55, color); gr.addColorStop(1, tono(color, 0.72));
    g.fillStyle = gr; g.fill();
    if (op.sinBorde) return;
    g.strokeStyle = tono(color, 0.4); g.lineWidth = op.borde || 2.2; g.stroke();
  };
  const rr = (x, y, w, h, r) => () => g.roundRect(x, y, w, h, r);
  const elip = (x, y, rx, ry, a0 = 0, a1 = Math.PI * 2) => () => g.ellipse(x, y, rx, ry, 0, a0, a1);

  // ---------- piernas ----------
  const pierna = (cx, alto, color, czap, ang = 0, hx = cx, hy = 63 + by) => {
    g.save(); g.translate(hx, hy); g.rotate(ang); g.translate(-hx, -hy);
    forma(rr(cx - 5.5, hy - 1, 11, alto, 5), color, { caja: [cx - 6, hy, cx + 6, hy + alto] });
    forma(elip(cx - (dir === 2 ? 2 : 0), hy + alto - 1, dir === 2 ? 8 : 7, 4.5), czap, { caja: [cx - 8, hy + alto - 5, cx + 8, hy + alto + 4] });
    g.restore();
  };
  if (dir === 0 || dir === 1) {
    pierna(26, 21 - by - (sw === 1 ? 4 : 0), pal.pant, zap);
    pierna(38, 21 - by - (sw === -1 ? 4 : 0), pal.pant, zap);
  } else {
    if (!frame) { pierna(31, 21 - by, tono(pal.pant, 0.85), tono(zap, 0.85)); pierna(34, 21 - by, pal.pant, zap); }
    else {
      const a = 0.42;
      pierna(32, 21 - by, tono(pal.pant, 0.8), tono(zap, 0.8), sw === 1 ? a : -a);   // la de atrás
      pierna(32, 21 - by, pal.pant, zap, sw === 1 ? -a : a);                          // la de adelante
    }
  }
  // ---------- pelo largo, por detrás ----------
  if (pal.peloLargo) {
    if (dir === 2) forma(rr(29, 20 + by, 22, 38, 10), pal.pelo);
    else forma(rr(12, 20 + by, 40, dir === 1 ? 40 : 36, 12), pal.pelo);
  }
  // ---------- brazo de atrás (de costado) ----------
  const brazo = (sx, sy, ang, color) => {
    g.save(); g.translate(sx, sy); g.rotate(ang);
    forma(rr(-4.5, -2, 9, 17, 4.5), color, { caja: [-5, 0, 5, 16] });
    forma(elip(0, 17, 4.8, 4.8), tono(pal.piel, color === pal.remera ? 1 : 0.85), { caja: [-5, 13, 5, 22], borde: 1.8 });
    g.restore();
  };
  if (dir === 2) brazo(35, 47 + by, -sw * 0.55, tono(pal.remera, 0.8));
  // ---------- torso ----------
  const largo = pal.guardapolvo ? 9 : 0;
  if (dir === 0 || dir === 1) {
    forma(rr(18, 43 + by, 28, 24 + largo, 9), pal.remera, { caja: [18, 43, 46, 68] });
    if (pal.raya) { g.save(); g.beginPath(); g.roundRect(18, 43 + by, 28, 22, 9); g.clip(); g.fillStyle = pal.raya; g.fillRect(24, 43 + by, 3.5, 22); g.fillRect(36.5, 43 + by, 3.5, 22); g.restore(); }
    if (pal.guardapolvo && dir === 0) { g.strokeStyle = tono(pal.remera, 0.6); g.lineWidth = 1.5; g.beginPath(); g.moveTo(32, 47 + by); g.lineTo(32, 66 + largo + by); g.stroke(); }
    g.fillStyle = tono(pal.pant, 0.75); g.fillRect(19, 62 + by + largo, 26, 3.5);
    // brazos a los costados: uno adelante (más abajo) y otro atrás
    brazo(15, 46 + by, 0.12, pal.remera);
    brazo(49, 46 + by, -0.12, pal.remera);
    if (sw) { // el brazo que va adelante se ve un poco más largo
      const lado = sw === 1 ? 49 : 15;
      forma(elip(lado + (sw === 1 ? -1 : 1), 66 + by, 5, 5), pal.piel, { borde: 1.8 });
    }
  } else {
    forma(rr(21, 43 + by, 22, 24 + largo, 9), pal.remera, { caja: [21, 43, 43, 68] });
    if (pal.raya) { g.save(); g.beginPath(); g.roundRect(21, 43 + by, 22, 22, 9); g.clip(); g.fillStyle = pal.raya; g.fillRect(30, 43 + by, 3.5, 22); g.restore(); }
    g.fillStyle = tono(pal.pant, 0.75); g.fillRect(22, 62 + by + largo, 20, 3.5);
    brazo(30, 47 + by, sw * 0.55, pal.remera); // el de adelante
  }
  // ---------- cabeza (grande y redonda) ----------
  const hx = dir === 2 ? 31 : 32, hy = 25 + by, R = 19.5;
  if (dir !== 1) { // orejas
    if (dir === 0) { forma(elip(12.5, hy + 4, 3.5, 4.5), pal.piel, { borde: 1.6 }); forma(elip(51.5, hy + 4, 3.5, 4.5), pal.piel, { borde: 1.6 }); }
    else forma(elip(39, hy + 4, 3.8, 4.8), pal.piel, { borde: 1.6 });
  }
  g.beginPath(); g.arc(hx, hy, R, 0, Math.PI * 2);
  const gc = g.createRadialGradient(hx - 7, hy - 8, 3, hx, hy, R + 2);
  gc.addColorStop(0, tono(pal.piel, 1.18)); gc.addColorStop(0.7, pal.piel); gc.addColorStop(1, tono(pal.piel, 0.8));
  g.fillStyle = gc; g.fill(); g.strokeStyle = tono(pal.piel, 0.42); g.lineWidth = 2.2; g.stroke();
  if (dir === 2) forma(elip(hx - R + 0.5, hy + 5, 3, 2.6), pal.piel, { borde: 1.6 }); // nariz
  // ---------- pelo ----------
  const peloForma = () => {
    g.save(); g.beginPath(); g.arc(hx, hy, R + 0.6, 0, Math.PI * 2); g.clip();
    g.beginPath();
    if (dir === 1) g.rect(0, 0, PJ_W, hy + 13);
    else if (dir === 0) { g.rect(0, 0, PJ_W, hy - 6); for (let i = 0; i < 5; i++) { const x = hx - 16 + i * 8; g.moveTo(x - 5, hy - 7); g.lineTo(x, hy - 1 + (i % 2) * 2); g.lineTo(x + 5, hy - 7); } g.rect(hx - R - 1, hy - 7, 5, 14); g.rect(hx + R - 4, hy - 7, 5, 14); }
    else { g.rect(0, 0, PJ_W, hy - 6); g.rect(hx + 1, 0, PJ_W, hy + 11); for (let i = 0; i < 3; i++) { const x = hx - 12 + i * 8; g.moveTo(x - 5, hy - 7); g.lineTo(x, hy - 1); g.lineTo(x + 5, hy - 7); } }
    const gp = g.createLinearGradient(hx - R, hy - R, hx + R, hy + R);
    gp.addColorStop(0, tono(pal.pelo, 1.3)); gp.addColorStop(0.5, pal.pelo); gp.addColorStop(1, tono(pal.pelo, 0.7));
    g.fillStyle = gp; g.fill();
    g.restore();
    // brillito del pelo
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.beginPath(); g.arc(hx - 2, hy - 2, R - 5, Math.PI * 1.15, Math.PI * 1.45); g.stroke();
    g.beginPath(); g.arc(hx, hy, R, 0, Math.PI * 2); g.strokeStyle = tono(pal.piel, 0.42); g.lineWidth = 2.2; g.stroke();
  };
  if (!pal.gorra && !pal.boina && !pal.sombrero) peloForma();
  else {
    // con sombrero se ve el pelo a los costados y atrás
    g.save(); g.beginPath(); g.arc(hx, hy, R + 0.6, 0, Math.PI * 2); g.clip();
    g.fillStyle = pal.pelo;
    if (dir === 1) g.fillRect(0, 0, PJ_W, hy + 13);
    else if (dir === 0) { g.fillRect(hx - R - 1, hy - 8, 6, 14); g.fillRect(hx + R - 5, hy - 8, 6, 14); }
    else g.fillRect(hx + 2, hy - 8, R, 18);
    g.restore();
    g.beginPath(); g.arc(hx, hy, R, 0, Math.PI * 2); g.strokeStyle = tono(pal.piel, 0.42); g.lineWidth = 2.2; g.stroke();
  }
  // ---------- gorra / boina / sombrero ----------
  if (pal.gorra) {
    const gg = pal.gorra;
    forma(() => { g.ellipse(hx, hy - 6, R + 1.5, R - 3, 0, Math.PI, Math.PI * 2); g.closePath(); }, gg, { caja: [hx - R, hy - R - 4, hx + R, hy - 4] });
    if (pal.raya && dir !== 1) { g.fillStyle = pal.raya; g.fillRect(dir === 2 ? hx + 2 : hx - 2, hy - 22, 4, 15); }
    if (dir === 0) forma(elip(hx, hy - 5, R + 2, 5.5, 0, Math.PI), tono(gg, 0.75), { caja: [hx - R, hy - 6, hx + R, hy + 1] });
    else if (dir === 2) forma(() => { g.ellipse(hx - R + 1, hy - 5, 11, 4, 0, 0, Math.PI * 2); }, tono(gg, 0.75));
    else { g.fillStyle = tono(gg, 0.6); g.fillRect(hx - 6, hy - 7, 12, 3); }
  } else if (pal.boina) {
    forma(elip(hx, hy - 12, R + 3, 8), pal.boina);
    forma(elip(hx, hy - 20, 2.5, 2.5), tono(pal.boina, 0.8), { borde: 1.4 });
  } else if (pal.sombrero) {
    forma(elip(hx, hy - 8, R + 9, 6.5), tono(pal.sombrero, 0.85));
    forma(rr(hx - 13, hy - 27, 26, 19, 6), pal.sombrero);
    g.fillStyle = tono(pal.sombrero, 0.55); g.fillRect(hx - 13, hy - 13, 26, 4);
  }
  // ---------- cara ----------
  const ojo = (x, y) => {
    g.fillStyle = OJO; g.beginPath(); g.ellipse(x, y, 2.9, 4.4, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + 0.8, y - 1.6, 1.3, 0, Math.PI * 2); g.fill();
  };
  const cachete = (x, y) => { g.fillStyle = 'rgba(240,110,110,0.35)'; g.beginPath(); g.ellipse(x, y, 3.4, 1.8, 0, 0, Math.PI * 2); g.fill(); };
  if (dir === 0) {
    ojo(hx - 7, hy + 4); ojo(hx + 7, hy + 4);
    cachete(hx - 12, hy + 10); cachete(hx + 12, hy + 10);
    if (pal.barba) forma(elip(hx, hy + 13, 11, 6.5), pal.barba, { borde: 1.6 });
    else { g.strokeStyle = tono(pal.piel, 0.45); g.lineWidth = 1.5; g.beginPath(); g.arc(hx, hy + 11, 2.5, 0.2, Math.PI - 0.2); g.stroke(); }
  } else if (dir === 2) {
    ojo(hx - 11, hy + 4);
    cachete(hx - 8, hy + 10);
    if (pal.barba) forma(elip(hx - 9, hy + 13, 8, 5.5), pal.barba, { borde: 1.6 });
  }
  return (_cachePJ[clave] = c);
}

// Dibuja un personaje con los pies (centro) en (x, y), en el contexto que sea. ancho = 16 por defecto.
function pintarPJsuave(g, pal, dir, frame, x, y, ancho = 16) {
  const s = ancho / PJ_W, img = spritePJ(pal, dir, frame);
  const suave = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(img, x - ancho / 2, y - PJ_PIES * s, ancho, PJ_H * s);
  g.imageSmoothingEnabled = suave;
}
// Para el mapa: se anota y se pinta encima del piso, en la pantalla grande
function capa(fn) { (ui._capa = ui._capa || []).push(fn); }
function pintarCapa() {
  if (!ui._capa) return;
  for (const f of ui._capa) { sc.save(); f(sc); sc.restore(); }
}

// ===== Versión PIXEL-ART (pedido de Felipe, 05/12/2026: "mejor como antes en pixel-art pero más grandes") =====
// El mismo personaje chibi pasado a píxeles de verdad: 32x44 píxeles (el doble que los primeros),
// colores planos por zonas, sin bordes borrosos, y un contorno oscuro de 1 píxel.
// Se pinta con píxeles enteros (2, 3 o 4 puntos de pantalla por píxel), así se ve nítido.
const PX_W = 32, PX_H = 44, PX_PIES = 43;
const _cachePX = {};
function spritePX(pal, dir, frame) {
  const clave = pal.id + '_' + dir + '_' + frame;
  if (_cachePX[clave]) return _cachePX[clave];
  const c = nuevoCanvas(PX_W, PX_H), g = c.getContext('2d');
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(spritePJ(pal, dir, frame), 0, 0, PX_W, PX_H);
  const img = g.getImageData(0, 0, PX_W, PX_H), d = img.data;
  const llen = new Uint8Array(PX_W * PX_H);
  // 1) sin semitransparencias: o está o no está; colores en escalones (se ven "pintados a mano")
  const esc = v => Math.min(255, Math.round(v / 24) * 24);
  for (let i = 0; i < PX_W * PX_H; i++) {
    const k = i * 4;
    if (d[k + 3] >= 120) {
      const a = d[k + 3] / 255;
      d[k] = esc(d[k] / a); d[k + 1] = esc(d[k + 1] / a); d[k + 2] = esc(d[k + 2] / a); d[k + 3] = 255; llen[i] = 1;
    } else d[k + 3] = 0;
  }
  // 2) contorno de 1 píxel: el color de al lado, bien oscuro
  const sal = new Uint8ClampedArray(d);
  for (let y = 0; y < PX_H; y++) for (let x = 0; x < PX_W; x++) {
    const i = y * PX_W + x;
    if (llen[i]) continue;
    let v = -1;
    for (const [a, b2] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + a, yy = y + b2;
      if (xx >= 0 && yy >= 0 && xx < PX_W && yy < PX_H && llen[yy * PX_W + xx]) { v = (yy * PX_W + xx) * 4; break; }
    }
    if (v >= 0) { const k = i * 4; sal[k] = d[v] * 0.32; sal[k + 1] = d[v + 1] * 0.32; sal[k + 2] = d[v + 2] * 0.36; sal[k + 3] = 255; }
  }
  img.data.set(sal);
  g.putImageData(img, 0, 0);
  return (_cachePX[clave] = c);
}
// Píxeles de pantalla por píxel del dibujo: número entero para que todos los píxeles midan igual
function escalaPX(ancho) { return Math.max(1, Math.round((ESC * ancho) / PX_W)) / ESC; }
// Reemplaza a pintarPJ: ahora todos los personajes son de pixel-art
function pintarPJgrande(g, pal, dir, frame, x, y, ancho = 22) {
  const img = spritePX(pal, dir, frame);
  const s = g === sc ? escalaPX(ancho) : ancho / PX_W;
  const w = PX_W * s, h = PX_H * s;
  const suave = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = false;
  const r = v => (g === sc ? Math.round(v * ESC) / ESC : Math.round(v));
  g.drawImage(img, r(x - w / 2), r(y - PX_PIES * s), w, h);
  g.imageSmoothingEnabled = suave;
}

// ===== Otra vez los personajes de SIEMPRE (pedido de Felipe, 05/12/2026: "así poné los personajes",
// con una captura del juego como era al principio). Son los de 16x16 originales; lo único que cambia
// es que ahora los pies quedan apoyados justo sobre la sombra (antes quedaban 3 píxeles arriba y
// parecía que flotaban).
function spriteChar16(pal, dir, frame) {
  const clave = pal.id + '_' + dir + '_' + frame + '_16';
  if (_cacheChar[clave]) return _cacheChar[clave];
  if (dir === 3) {
    const c = espejar(spriteChar16(pal, 2, frame));
    _cacheChar[clave] = c;
    return c;
  }
  const P = [];
  const OJO = '#202020';
  if (dir === 0 || dir === 1) {
    if (pal.peloLargo) P.push(['r', 3.5, 4, 9, dir === 1 ? 7 : 6, pal.pelo]);
    P.push(['r', 4, 9, 8, pal.guardapolvo ? 5 : 4, pal.remera]);
    if (pal.raya) P.push(['r', 6, 9, 1, 4, pal.raya, 'c'], ['r', 9, 9, 1, 4, pal.raya, 'c']);
    if (pal.cierre && dir === 0) P.push(['r', 7.5, 9, 1, 4, pal.cierre]); // chaqueta con cierre (LUKAS)
    P.push(['r', 3, 9, 1, 3, pal.piel], ['r', 12, 9, 1, 3, pal.piel]);
    if (frame === 0) P.push(['r', 5, 13, 2, 2, pal.pant], ['r', 9, 13, 2, 2, pal.pant]);
    else if (frame === 1) P.push(['r', 5, 13, 2, 2, pal.pant], ['r', 9, 13, 2, 1, pal.pant]);
    else P.push(['r', 5, 13, 2, 1, pal.pant], ['r', 9, 13, 2, 2, pal.pant]);
    P.push(['e', 8, 5.5, 4, 4, pal.piel]);
    if (dir === 1) P.push(['e', 8, 5, 4.3, 4.2, pal.pelo]);
    if (pal.gorra) {
      P.push(['e', 8, 3.2, 4.5, 2.6, pal.gorra]);
      if (dir === 0) P.push(['r', 4, 4.5, 8, 1, tono(pal.gorra, 0.72)], ['r', 4, 5.5, 1, 1.5, pal.pelo], ['r', 11, 5.5, 1, 1.5, pal.pelo]);
    } else if (pal.boina) {
      P.push(['e', 8, 2.8, 4.7, 2.2, pal.boina]);
      if (dir === 0) P.push(['r', 4, 4, 1, 2, pal.pelo], ['r', 11, 4, 1, 2, pal.pelo]);
    } else if (pal.sombrero) {
      P.push(['r', 2, 3.5, 12, 1.2, pal.sombrero], ['e', 8, 2.6, 3.6, 2, pal.sombrero]);
    } else if (dir === 0) {
      P.push(['e', 8, 3.5, 4.4, 2.6, pal.pelo]);
    }
    if (dir === 0) {
      P.push(['r', 6, 6, 1, 2, OJO], ['r', 9, 6, 1, 2, OJO]);
      if (pal.barba) P.push(['r', 5, 8, 6, 1.5, pal.barba]);
    }
  } else {
    if (pal.peloLargo) P.push(['r', 8, 4, 4.5, 6, pal.pelo]);
    P.push(['r', 5, 9, 6, pal.guardapolvo ? 5 : 4, pal.remera]);
    if (pal.raya) P.push(['r', 8, 9, 1, 4, pal.raya, 'c']);
    if (frame === 0) P.push(['r', 6, 13, 2, 2, pal.pant], ['r', 8, 13, 2, 2, pal.pant]);
    else if (frame === 1) P.push(['r', 5, 13, 2, 2, pal.pant], ['r', 9, 13, 2, 2, pal.pant]);
    else P.push(['r', 6, 13, 2, 2, pal.pant], ['r', 9, 13, 2, 1, pal.pant]);
    P.push(['r', 7.5, 9.5, 2, 3, pal.piel]);
    P.push(['e', 8, 5.5, 4, 4, pal.piel]);
    if (pal.gorra) {
      P.push(['e', 8.5, 3.2, 4.4, 2.6, pal.gorra], ['r', 3, 4.5, 5, 1, tono(pal.gorra, 0.72)], ['r', 10, 4.5, 2.5, 4, pal.pelo]);
    } else if (pal.boina) {
      P.push(['e', 8.5, 2.8, 4.6, 2.2, pal.boina], ['r', 10, 4, 2.5, 3, pal.pelo]);
    } else if (pal.sombrero) {
      P.push(['r', 2, 3.5, 12, 1.2, pal.sombrero], ['e', 8, 2.6, 3.6, 2, pal.sombrero], ['r', 10, 4.5, 2.5, 3, pal.pelo]);
    } else {
      P.push(['e', 9, 3.5, 4.2, 2.6, pal.pelo], ['r', 10, 4, 2.5, 4, pal.pelo]);
    }
    P.push(['r', 5, 6, 1, 2, OJO]);
    if (pal.barba) P.push(['r', 4, 8, 4, 1.5, pal.barba]);
  }
  const c = rasterizar(16, P, { sombra: false });
  _cacheChar[clave] = c;
  return c;
}


function pintarPJ(g, pal, dir, frame, x, y, ancho = 16) {
  const img = spriteChar16(pal, dir, frame), s = ancho / 16;
  const suave = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = false;
  const r = v => (g === sc ? Math.round(v * ESC) / ESC : Math.round(v));
  const alto = pal.alto ? 18 : 16; // TOBI es más alto
  g.drawImage(img, r(x - 8 * s), r(y - (alto - 1) * s), 16 * s, alto * s);
  g.imageSmoothingEnabled = suave;
}
