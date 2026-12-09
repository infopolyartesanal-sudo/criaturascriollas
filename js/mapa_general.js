'use strict';
// =====================================================================================
// ===== MAPA GENERAL DE LA ARGENTINA (pedido de Felipe, 08/12/2026) =====
// =====================================================================================
// Objeto MAPA (MOCHILA). Con las flechas se elige un lugar y a la derecha se ve todo sobre ese lugar:
// si lo visitaste, el gimnasio, qué criaturas viven ahí y cuáles te faltan, y las misiones.
// En el mapa: puntos claros = lugares visitados, grises = sin visitar, rombos = desvíos y lugares secretos,
// triángulos = templos de los clanes, círculos = gimnasios (dorado = ganado), estrella = la Liga,
// puntito verde = hay criaturas que todavía no atrapaste, "!" amarillo = misión en curso.
// A: volver adonde estás · B: cerrar.
// Los lugares visitados se guardan en S.flags.visitados (se anotan al llegar a cada lugar).

Object.assign(LUGAR_GEO, {
  pantano: [-61.1, -35.1], banado: [-59.4, -35.7], monte: [-64.3, -24.9], cima: [-70.05, -32.6],
  victoria1: [-69.1, -33.0], victoria2: [-68.4, -33.2], victoria3: [-66.8, -33.5], victoria4: [-62.5, -34.4], victoria5: [-59.6, -34.7],
  buenosaires: [-58.4, -34.6], canal_beagle: [-67.4, -54.95], malvinas: [-58.9, -51.7], turbera: [-59.7, -51.5],
});
const DESVIOS_MAPA = ['quebrada', 'quilmes', 'mocona', 'nahuel', 'glaciar', 'pomez', 'pantano', 'banado', 'monte', 'cueva_magica', 'rio_parana', 'golfo_nuevo', 'canal_beagle', 'turbera', 'jardin_mansion'];
const LIGA_MAPA = { cima: 'CUMBRE: donde despierta REGIOHM', buenosaires: 'LA LIGA CRIOLLA', malvinas: 'LA LIGA MAYOR' };
const MIS_MAPAS = { pirucha: ['serrana', 'quebrada'], luzmala: ['tafi', 'calchaqui'], lobizon: ['villa', 'ruta2'], amatistas: ['puerto', 'minas'],
  lente: ['bariloche', 'nahuel'], reloj: ['jacobacci', 'ruta14'], fosiles: ['vallefertil', 'talampaya', 'travesia'], vasija: ['quilmes'],
  extranas: ['bariloche'], pichon: ['madryn', 'ruta16'], carta: ['susques', 'tilcara'] };
const esTemplo = id => id.startsWith('camino_');
function tipoLugar(id) {
  if (esTemplo(id)) return 'TEMPLO DE UN CLAN';
  if (DESVIOS_MAPA.includes(id)) return 'DESVÍO / LUGAR SECRETO';
  if (LIGA_MAPA[id]) return LIGA_MAPA[id];
  if (id.startsWith('victoria')) return 'CALLE VICTORIA';
  const m = MAPAS[id];
  return m && m.encuentros ? 'RUTA' : 'PUEBLO (con CEMIC)';
}

// ---------- Lugares visitados ----------
function visitados() {
  if (!S.flags.visitados) { // partidas viejas: se deduce de los entrenadores que ya le ganaste y de dónde estás
    const v = {};
    for (const [id, m] of Object.entries(MAPAS)) {
      if ((m.npcs || []).some(n => S.flags['ent_' + n.id]) || (m.itemsSuelo || []).some(it => S.flags['item_' + it.id])) v[lugarExterior(id)] = 1;
    }
    GIMNASIOS_GEO.forEach(([id, n]) => { if (S.flags['insignia' + n]) v[id] = 1; });
    if (S.mapa) v[lugarExterior(S.mapa)] = 1;
    S.flags.visitados = v;
  }
  return S.flags.visitados;
}
function marcarVisitado() { if (S.mapa) visitados()[lugarExterior(S.mapa)] = 1; }

// ---------- Criaturas de cada lugar ----------
function criaturasDe(id) {
  const lista = [];
  for (const [k, m] of Object.entries(MAPAS)) {
    if (lugarExterior(k) !== id) continue;
    for (const [e] of [...((m.encuentros || {}).lista || []), ...((m.encuentrosAgua || {}).lista || [])]) if (ESPECIES[e] && !lista.includes(e)) lista.push(e);
  }
  return lista;
}
function faltanEn(id) { const r = registro(); return criaturasDe(id).filter(e => !r.a[e]); }
function misionesEn(id) {
  if (typeof MISIONES === 'undefined') return [];
  return MISIONES.filter(mi => { const e = misEstado(mi.id); return (e === 1 || e === 2) && (MIS_MAPAS[mi.id] || []).includes(id); });
}

// ---------- Pantalla ----------
async function pantallaMapa() {
  marcarVisitado();
  const lugares = Object.keys(LUGAR_GEO).filter(id => MAPAS[id]);
  const aca = lugarExterior(S.mapa);
  ui.mapaArg = { lugar: aca, sel: aca, lugares, scroll: 0 };
  while (true) {
    await esperar(1);
    const u = ui.mapaArg;
    if (pressed.b) break;
    if (pressed.a) { u.sel = u.lugar; continue; }
    const d = pressed.up ? [0, -1] : pressed.down ? [0, 1] : pressed.left ? [-1, 0] : pressed.right ? [1, 0] : null;
    if (!d) continue;
    // El lugar más cercano en esa dirección
    const [x0, y0] = geoAPantalla(LUGAR_GEO[u.sel]);
    let mejor = null, best = 1e9;
    for (const id of lugares) {
      if (id === u.sel) continue;
      const [x, y] = geoAPantalla(LUGAR_GEO[id]);
      const dx = x - x0, dy = y - y0, avance = dx * d[0] + dy * d[1];
      if (avance <= 0.5) continue;
      const costado = Math.abs(dx * d[1]) + Math.abs(dy * d[0]);
      const pts = avance + costado * 2.2;
      if (pts < best) { best = pts; mejor = id; }
    }
    if (mejor) u.sel = mejor;
  }
  ui.mapaArg = null;
}

function dibujarMapaArg() {
  const u = ui.mapaArg, vis = visitados(), reg = registro();
  sc.fillStyle = '#4a8ac8'; sc.fillRect(0, 0, W, H);
  sc.fillStyle = '#5a9ad8'; for (let i = 0; i < H; i += 10) sc.fillRect(0, i, W, 3);
  const pintar = (pts, color) => {
    sc.beginPath();
    pts.forEach((p, i) => { const [x, y] = geoAPantalla(p); i ? sc.lineTo(x, y) : sc.moveTo(x, y); });
    sc.closePath(); sc.fillStyle = color; sc.fill();
    sc.strokeStyle = '#3a5a2a'; sc.lineWidth = 1; sc.stroke();
  };
  pintar(ARG_CONTORNO, '#a8d878');
  pintar(ARG_FUEGO, '#a8d878');
  const [mx, my] = geoAPantalla([-59.3, -51.7]);
  sc.fillStyle = '#a8d878'; sc.beginPath(); sc.ellipse(mx, my, 5, 2, 0, 0, Math.PI * 2); sc.fill(); sc.stroke();
  const parpadeo = (tick >> 4) % 2 === 0;
  for (const id of u.lugares) {
    const [x, y] = geoAPantalla(LUGAR_GEO[id]).map(Math.round), v = !!vis[id];
    if (esTemplo(id)) { // triángulo violeta
      sc.fillStyle = v ? '#c060f0' : '#6a4a7a';
      sc.beginPath(); sc.moveTo(x, y - 3); sc.lineTo(x + 3, y + 2); sc.lineTo(x - 3, y + 2); sc.closePath(); sc.fill();
    } else if (DESVIOS_MAPA.includes(id)) { // rombo
      sc.beginPath(); sc.moveTo(x, y - 3); sc.lineTo(x + 3, y); sc.lineTo(x, y + 3); sc.lineTo(x - 3, y); sc.closePath();
      if (v) { sc.fillStyle = '#a050e0'; sc.fill(); } else { sc.strokeStyle = '#6a4a8a'; sc.lineWidth = 1; sc.stroke(); }
    } else if (LIGA_MAPA[id]) {
      txt('★', x, y - 4, { t: 7, al: 'center', sombra: null, c: v ? '#ffffff' : '#8090a0' });
    } else {
      const pueblo = !MAPAS[id].encuentros;
      sc.fillStyle = v ? (pueblo ? '#f8f0d0' : '#4a7a2a') : '#8a9a80';
      sc.fillRect(x - 1, y - 1, pueblo ? 3 : 2, pueblo ? 3 : 2);
    }
    if (v && faltanEn(id).length && parpadeo) { sc.fillStyle = '#20e060'; sc.fillRect(x + 2, y - 3, 2, 2); } // criaturas sin atrapar
    if (misionesEn(id).length) txt('!', x, y - 9, { t: 6, al: 'center', sombra: '#000', c: '#f8e040' });
    if (typeof eventoActivo === 'function' && eventoActivo() && eventoActivo().mapa === id) txt('★', x, y - 10, { t: 7, al: 'center', sombra: '#000', c: parpadeo ? '#ff4040' : '#ffd040' }); // EVENTO
  }
  for (const [id, n] of GIMNASIOS_GEO) {
    const [x, y] = geoAPantalla(LUGAR_GEO[id]);
    sc.fillStyle = S.flags['insignia' + n] ? '#f8d030' : '#c03030';
    sc.beginPath(); sc.arc(x, y, 2.5, 0, Math.PI * 2); sc.fill();
  }
  // Vos estás acá
  const [fx, fy] = geoAPantalla(LUGAR_GEO[u.lugar]);
  sc.fillStyle = '#f03030'; sc.fillRect(Math.round(fx) - 2, Math.round(fy) - 2, 4, 4);
  // Lugar elegido
  const [sx, sy] = geoAPantalla(LUGAR_GEO[u.sel]);
  if (parpadeo) { sc.strokeStyle = '#ffffff'; sc.lineWidth = 1.5; sc.strokeRect(Math.round(sx) - 5, Math.round(sy) - 5, 10, 10); }

  // ----- Panel del lugar elegido -----
  const id = u.sel, m = MAPAS[id], v = !!vis[id];
  caja(100, 2, 138, 86, 'info');
  let y = 7;
  const linea = (s, op = {}) => { for (const l of envolver(s, 126, op.t || 5).slice(0, op.max || 2)) { txt(l, 106, y, { t: op.t || 5, sombra: null, c: op.c || '#383838' }); y += (op.t || 5) + 3; } };
  linea(m.nombre, { t: 6, max: 2 });
  linea(tipoLugar(id), { c: '#2a5a8a', max: 1 });
  linea(v ? '✓ VISITADO' : 'TODAVÍA NO FUISTE', { c: v ? '#2a7a2a' : '#a05020', max: 1 });
  const gym = GIMNASIOS_GEO.find(g => g[0] === id);
  if (gym) linea(`GIMNASIO ${gym[1]}: ${S.flags['insignia' + gym[1]] ? '¡GANADO! ★' : 'sin ganar'}`, { c: S.flags['insignia' + gym[1]] ? '#a07000' : '#c03030', max: 1 });
  if (typeof GUARDIANES !== 'undefined') for (const g of GUARDIANES) if (g.mapa === id) linea(`${eventoActivo() === g ? '¡EVENTO AHORA!' : 'EVENTO (multijugador)'}: ${ESPECIES[g.especie].nombre.toUpperCase()}${S.flags['guard_' + g.id] ? ' ✓' : ''}`, { c: eventoActivo() === g ? '#c02020' : '#8040a0', max: 1 });
  if (typeof MISIONES_DOS !== 'undefined') for (const md of MISIONES_DOS) if (md.mapa === id) linea(`DE A DOS: ${md.nombre}${S.flags['dos_' + md.id] ? ' ✓' : ''}`, { c: '#8040a0', max: 1 });
  for (const mi of misionesEn(id)) linea('! ' + mi.nombre, { c: '#a06000', max: 1 });

  caja(100, 90, 138, 46, 'normal');
  const cr = criaturasDe(id), falta = cr.filter(e => !reg.a[e]);
  y = 95;
  if (!cr.length) linea('Acá no viven criaturas salvajes.', { c: '#606060' });
  else if (!v) linea(`Viven ${cr.length} criaturas. ¡Andá a descubrirlas!`, { c: '#606060' });
  else {
    linea(`CRIATURAS: atrapaste ${cr.length - falta.length} de ${cr.length}`, { c: falta.length ? '#383838' : '#2a7a2a', max: 1 });
    if (falta.length) linea('Faltan: ' + falta.map(e => reg.v[e] ? ESPECIES[e].nombre.toUpperCase() : '???').join(', '), { c: '#207a40', max: 3 });
    else linea('¡Las tenés todas! ✓', { c: '#2a7a2a', max: 1 });
  }

  caja(100, 138, 138, 20, 'info');
  const lugares = u.lugares.filter(k => !esTemplo(k)), nv = lugares.filter(k => vis[k]).length;
  const des = DESVIOS_MAPA.filter(k => LUGAR_GEO[k] && MAPAS[k]), dv = des.filter(k => vis[k]).length;
  const ins = [1, 2, 3, 4, 5, 6, 7, 8].filter(n => S.flags['insignia' + n]).length;
  txt(`LUGARES ${nv}/${lugares.length} · SECRETOS ${dv}/${des.length} · INSIG. ${ins}/8`, 169, 141, { t: 4, al: 'center', sombra: null });
  txt('◄▲▼►: elegir   A: vos   B: cerrar', 169, 149, { t: 4, al: 'center', sombra: null, c: '#606060' });
}
