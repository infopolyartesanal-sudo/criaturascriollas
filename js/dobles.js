'use strict';
// =====================================================================================
// ===== COMBATES DE A VARIOS (pedido de Felipe, 04/12/2026) =====
// - COMBATE DOBLE: 2 contra 2. Cada criatura elige su ataque y a quién pegarle.
//   El Gimnasio 5 (SOMBRA) y sus entrenadores pelean así.
// - REGIOHM: una batalla normal por turnos, pero con las SEIS criaturas del equipo juntas en el campo.
// - COOPERATIVO: dos amigos (multijugador), una criatura cada uno, contra un CLAN. Ver js/multi.js.
// Usa las mismas funciones de la batalla normal (ejecutarMov, alEntrar, finDeTurno...): antes de cada
// ataque se ponen en bt.yo / bt.rival las dos criaturas que pelean en ese momento.
// =====================================================================================

// ¿Es de nuestro lado (Felipe o su amigo)?
function esLadoY(m) { return !!bt && (bt.L.y.includes(m) || S.equipo.includes(m) || (bt.aliados || []).includes(m)); }
function enCampo(m) { return !!m && !m._oculto && (bt.L.y.includes(m) || bt.L.r.includes(m)); }
function vivosDe(lado) { return bt.L[lado].filter(m => m && m.ps > 0 && !m._oculto); }
function parDe(a, b) { // pone en bt.yo la nuestra y en bt.rival la de enfrente
  if (esLadoY(a)) { bt.yo = a; if (b) bt.rival = b; } else { bt.rival = a; if (b) bt.yo = b; }
}

// Dónde se dibuja cada criatura (x, y, tamaño)
function posMulti(lado, i, n) {
  if (lado === 'r') {
    if (n === 1) return { x: 144, y: 2, s: 64 };
    return [{ x: 118, y: 12, s: 52 }, { x: 178, y: 4, s: 52 }][i];
  }
  if (n === 1) return { x: 30, y: 50, s: 64 };
  if (n === 2) return [{ x: 4, y: 52, s: 60 }, { x: 62, y: 56, s: 60 }][i];
  const c = i % 3, f = Math.floor(i / 3); // seis: dos filas de tres
  return { x: 4 + c * 38 + f * 14, y: 46 + f * 28, s: 40 };
}

function dibujarMulti() {
  for (const lado of ['r', 'y']) {
    const L = bt.L[lado], n = L.length;
    b.save(); b.beginPath(); b.rect(0, 0, W, lado === 'r' ? 66 : 112); b.clip();
    L.forEach((m, i) => {
      if (!m || m._oculto) return;
      if (m._parp > 0 && (m._parp-- >> 1) % 2) return;
      const p = posMulti(lado, i, n);
      const dx = (m === bt.yo ? bt.yDX : m === bt.rival ? bt.rDX : 0) + (m._dx || 0), dy = m._dy || 0;
      const r = respiro(i * 1.3 + (lado === 'y' ? 2.2 : 0)) * p.s / 64;
      const sp = spriteDe(m, lado === 'y');
      b.drawImage(m._blanco > 0 ? silueta(sp) : sp, p.x + dx - r / 2, p.y + dy - r, p.s + r, p.s + r);
    });
    b.restore();
  }
}

// Cajitas de vida
function cajaMini(m, x, y, w, mio, marcada) {
  const h = mio ? 26 : 23;
  caja(x, y, w, h, 'info');
  if (marcada) { sc.strokeStyle = '#f08030'; sc.lineWidth = 1.5; rectRed(sc, x + 1, y + 1, w - 2, h - 2, 4); sc.stroke(); }
  const nom = nombreDe(m), nv = 'Nv' + m.nivel;
  txt(nom, x + 6, y + 5, { t: nom.length > 10 ? 5 : 6 });
  txt(nv, x + w - 6, y + 5, { t: 6, al: 'right' });
  const ps = m._psv === undefined ? m.ps : m._psv, f = ps / m.psMax;
  txt('PS', x + 7, y + 13, { t: 5, c: '#e09000', sombra: null });
  barra(x + 20, y + 14, w - 28, f, colorPS(f));
  if (mio) txt(`${Math.ceil(ps)}/${m.psMax}`, x + w - 7, y + 19, { t: 5, al: 'right', sombra: null });
}
function cajasMulti() {
  const R = bt.L.r, Y = bt.L.y;
  if (R.length === 1) { // REGIOHM: la caja grande de siempre
    const m = R[0];
    if (m && !m._oculto) { bt.ps.r = m._psv === undefined ? m.ps : m._psv; cajaInfo(m, 8, 8, 108, 40, false); }
  } else R.forEach((m, i) => { if (m && !m._oculto) cajaMini(m, 4, 3 + i * 26, 108, false, bt.apuntar && bt.apuntar.lado === 'r' && bt.apuntar.i === i); });
  if (Y.length <= 2) Y.forEach((m, i) => { if (m && !m._oculto) cajaMini(m, 126, 58 + i * 27, 110, true, bt.eligiendo === m); });
  else {
    // seis criaturas: una barrita abajo de cada una y la caja grande de la que está eligiendo
    Y.forEach((m, i) => {
      if (!m || m._oculto) return;
      const p = posMulti('y', i, Y.length), ps = m._psv === undefined ? m.ps : m._psv;
      barra(p.x + 6, Math.min(p.y + p.s - 1, 108), p.s - 12, ps / m.psMax, colorPS(ps / m.psMax));
      if (bt.eligiendo === m) flechaAbajo(p.x + p.s / 2 - 3, p.y - 2, '#f08030');
    });
    const sel = bt.eligiendo && !bt.eligiendo._oculto ? bt.eligiendo : null;
    if (sel) cajaMini(sel, 126, 82, 110, true, true);
  }
  if (bt.apuntar && (tick >> 3) % 2 === 0) { // flecha que señala a quién le vas a pegar
    const n = bt.L[bt.apuntar.lado].length, p = posMulti(bt.apuntar.lado, bt.apuntar.i, n);
    flechaAbajo(p.x + p.s / 2 - 3, Math.max(1, p.y + 4), '#e03030');
  }
}

// ---------- Elegir qué hace cada criatura ----------
async function elegirBlanco(texto) {
  const vivos = bt.L.r.map((m, i) => (m && m.ps > 0 && !m._oculto ? i : -1)).filter(i => i >= 0);
  if (vivos.length <= 1) return vivos.length ? vivos[0] : -1;
  bt.menu = { texto, modo: 'blanco' };
  let k = 0;
  bt.apuntar = { lado: 'r', i: vivos[k] };
  while (true) {
    await esperar(1);
    if (pressed.left || pressed.up) k = (k + vivos.length - 1) % vivos.length;
    if (pressed.right || pressed.down) k = (k + 1) % vivos.length;
    bt.apuntar = { lado: 'r', i: vivos[k] };
    if (pressed.a) { bt.apuntar = null; bt.menu = null; return vivos[k]; }
    if (pressed.b) { bt.apuntar = null; bt.menu = null; return -1; }
  }
}
function necesitaBlanco(mv) {
  const M = MOVS[mv.id];
  if (!M || M.clima || M.campo || M.ef === 'cura') return false;
  if (!M.pot && M.ef && M.ef[3] === '+') return false;
  return true;
}
async function accionMulti(m, puedeVolver) {
  bt.yo = m; bt.eligiendo = m;
  while (true) {
    bt.menu = { texto: `¿Qué hará ${nombreDe(m)}?`, puedeVolver };
    bt.idxMov = m._idxMov || 0;
    const r = await menuBatalla();
    if (r === -1) { bt.menu = null; return { t: 'atras' }; }
    if (r === 0) {
      const mv = await menuMovs();
      if (!mv) continue;
      m._idxMov = bt.idxMov;
      if (mv.id !== 'forcejeo' && necesitaBlanco(mv)) {
        const blanco = await elegirBlanco(`¿A quién le pega ${nombreDe(m)} con ${MOVS[mv.id].nombre.toUpperCase()}?`);
        if (blanco < 0) continue;
        return { t: 'mov', mv, obj: blanco };
      }
      return { t: 'mov', mv, obj: 0 };
    } else if (r === 1 && bt.coop) {
      bt.menu = null; await decir('En el combate en equipo no se usan objetos.');
    } else if (r === 2 && bt.coop) {
      bt.menu = null; await decir('En el combate en equipo cada uno pelea con su criatura hasta que se canse.');
    } else if (r === 1) {
      bt.menu = null;
      const obj = await pantallaMochila(true);
      if (!obj) continue;
      if (obj === 'boleadora') { await usarObjetoBatalla(obj); continue; }
      return { t: 'obj', obj };
    } else if (r === 2) {
      bt.menu = null;
      if (bt.todos) { await decir('¡Todo tu equipo ya está peleando junto!'); continue; }
      const idx = await pantallaEquipo({ msg: `¿Quién entra en lugar de ${nombreDe(m)}?` });
      if (idx < 0) continue;
      const c = S.equipo[idx];
      if (bt.L.y.includes(c) || (bt.cambiosPedidos || []).includes(c)) { await decir(`¡${nombreDe(c)} ya está peleando!`); continue; }
      if (c.ps <= 0) { await decir('¡Esa criatura no tiene energía para pelear!'); continue; }
      (bt.cambiosPedidos = bt.cambiosPedidos || []).push(c);
      return { t: 'cambio', idx };
    } else if (r === 3) {
      bt.menu = null;
      return { t: 'huir' };
    }
  }
}

// La IA de los rivales: a quién pegarle y con qué
function accionRival(r) {
  const blancos = vivosDe('y');
  if (!blancos.length) return null;
  // Prefiere a quien le hace más daño (con un poco de azar)
  let mejor = null, val = -1;
  for (const de of blancos) {
    bt.yo = de; bt.rival = r;
    const mv = elegirMovRival(), M = MOVS[mv.id];
    const v = (M.pot ? M.pot * eficacia(M.tipo, tiposDe(de)) : 25) * (0.7 + azar() * 0.6);
    if (v > val) { val = v; mejor = { t: 'mov', m: r, lado: 'r', mv, obj: bt.L.y.indexOf(de) }; }
  }
  return mejor;
}

function ordenarAcciones(lista) {
  const peso = a => (a.t === 'cambio' ? 3 : a.t === 'obj' ? 2 : 0);
  // En cooperativo los empates se desempatan por lugar en el campo (igual en las dos pantallas)
  return lista.map((a, k) => ({ a, r: bt.coop ? (a.lado === 'y' ? 0 : 10) + bt.L[a.lado].indexOf(a.m) + k / 1000 : azar() })).sort((x, y) => {
    const A = x.a, B = y.a;
    if (peso(A) !== peso(B)) return peso(B) - peso(A);
    if (A.t !== 'mov') return 0;
    const pa = prioridad(A.m, A.mv), pb = prioridad(B.m, B.mv);
    if (pa !== pb) return pb - pa;
    const va = velocidad(A.m), vb = velocidad(B.m);
    return va !== vb ? vb - va : x.r - y.r;
  }).map(x => x.a);
}

// ---------- Entrar, caer y reemplazar ----------
async function entrarMulti(lado, i, m, texto) {
  m.et = { atk: 0, def: 0, vel: 0 };
  m._psv = m.ps; m._oculto = false; m._dy = 0; m._caido = false;
  bt.L[lado][i] = m;
  if (lado === 'r') { m._blanco = 8; for (let k = 0; k < 8; k++) { m._blanco = 8 - k; await esperar(2); } m._blanco = 0; }
  else { m._dx = -80; for (let k = 0; k < 12; k++) { m._dx = -80 * (1 - (k + 1) / 12); await esperar(1); } m._dx = 0; }
  if (texto) await decir(texto, { auto: 45 });
}
async function alEntrarMulti(m) {
  const lado = esLadoY(m) ? 'y' : 'r', otros = vivosDe(lado === 'y' ? 'r' : 'y');
  parDe(m, otros[0]);
  await alEntrar(m);
}
async function revisarCaidos() {
  for (const lado of ['r', 'y']) {
    for (const m of bt.L[lado]) {
      if (!m || m._caido || m.ps > 0) continue;
      m._caido = true;
      for (let k = 0; k < 14; k++) { m._dy = (k + 1) * 4; await esperar(1); }
      m._oculto = true; m._dy = 0;
      await decir(`¡${nombreBatalla(m)} se debilitó!`);
      if (tieneEf(habDe(m), 'legado')) {
        bt.escudo = bt.escudo || {}; bt.escudo[lado] = true;
        await decir(`¡${habDe(m).nombre}! Dejó un escudo de hielo para el que entre después.`, { auto: 60 });
      }
      if (lado === 'r') { // experiencia para las nuestras que siguen en pie
        const ganadora = vivosDe('y').find(x => S.equipo.includes(x));
        if (ganadora) { bt.rival = m; bt.yo = ganadora; await darExp(); }
      }
    }
  }
}
function quedanRivales() { return bt.equipoRival.some(m => m.ps > 0); }
function quedanMios() { return S.equipo.some(m => m.ps > 0) || (bt.aliados || []).some(m => m.ps > 0 && bt.L.y.includes(m)); }
async function reemplazos() {
  // Rivales: sale la que sigue
  for (let i = 0; i < bt.L.r.length; i++) {
    const m = bt.L.r[i];
    if (m && !m._oculto) continue;
    const sig = bt.equipoRival.find(x => x.ps > 0 && !bt.L.r.includes(x));
    if (!sig) continue;
    await entrarMulti('r', i, sig, `¡${bt.ent ? bt.ent.nombre : 'El rival'} sacó a ${nombreDe(sig)}!`);
    await alEntrarMulti(sig);
  }
  // Las nuestras: Felipe elige quién entra (si le quedan)
  for (let i = 0; i < bt.L.y.length; i++) {
    const m = bt.L.y[i];
    if (m && !m._oculto) continue;
    if (bt.aliados && m && bt.aliados.includes(m)) continue; // las del amigo las cambia él
    if (bt.todos) continue;
    const banca = S.equipo.filter(x => x.ps > 0 && !bt.L.y.includes(x));
    if (!banca.length) continue;
    let idx = -1;
    if (banca.length === 1) idx = S.equipo.indexOf(banca[0]);
    else while (idx < 0 || S.equipo[idx].ps <= 0 || bt.L.y.includes(S.equipo[idx])) {
      idx = await pantallaEquipo({ forzado: true, msg: 'Elegí quién sigue peleando.' });
      if (S.equipo[idx].ps <= 0) { await decir('¡Esa criatura no tiene energía!'); idx = -1; }
      else if (bt.L.y.includes(S.equipo[idx])) { await decir('¡Esa ya está peleando!'); idx = -1; }
    }
    await entrarMulti('y', i, S.equipo[idx], `¡Adelante, ${nombreDe(S.equipo[idx])}!`);
    await alEntrarMulti(S.equipo[idx]);
    if (bt.coop) bt.coop.miRemp = idx;
  }
}

// ---------- La batalla ----------
async function batallaMulti(op) {
  const escenaPrevia = S.escena;
  await transicionBatalla();
  const ent = op.entrenador;
  const equipoRival = op.coop && op.coop.equipoRival ? op.coop.equipoRival : ent ? ent.equipo.map(([id, l, extra]) => { const c = crearCriatura(id, l); if (extra && extra.hab) c.habForzada = extra.hab; return c; }) : [crearCriatura(op.salvaje[0], op.salvaje[1])];
  if (op.todos) { const r = equipoRival[0]; r.psMax *= op.vidaJefe || 6; r.ps = r.psMax; }
  const nR = op.todos ? 1 : Math.min(2, equipoRival.length);
  bt = {
    tipo: ent ? 'entrenador' : 'salvaje', ent, equipoRival, multi: true, todos: !!op.todos, coop: op.coop || null,
    aliados: op.coop ? op.coop.aliados : null, rng: op.coop ? op.coop.rng : null,
    L: { y: [], r: [] }, rival: null, yo: null, rivalVis: true, yoVis: true, entVis: !!ent,
    rDX: 0, rDY: 0, yDX: 0, yDY: 0, parp: { r: 0, y: 0 }, ps: { r: 0, y: 0 },
    menu: null, idxMenu: 0, idxMov: 0, bola: null, blanco: { r: 0, y: 0 }, sinCaptura: true, turno: 0,
  };
  S.escena = 'batalla';
  for (const c of equipoRival) anotarVisto(c.id);
  let resultado = null;
  // --- Presentación ---
  bt.L.r = new Array(nR).fill(null);
  if (ent) {
    bt.entDX = 120;
    await fundido(0, 14);
    for (let i = 0; i < 20; i++) { bt.entDX = 120 * (1 - (i + 1) / 20); await esperar(1); }
    await decir(op.coop ? `¡${ent.nombre} los desafía a los dos juntos!` : `¡${ent.nombre} te desafía a un COMBATE DOBLE!`);
    for (let i = 0; i < 12; i++) { bt.entDX = i * 10; await esperar(1); }
    bt.entVis = false;
    for (let i = 0; i < nR; i++) await entrarMulti('r', i, equipoRival[i]);
    bt.rival = equipoRival[0];
    await decir(nR === 2 ? `¡${ent.nombre} sacó a ${nombreDe(equipoRival[0])} y a ${nombreDe(equipoRival[1])}!` : `¡${ent.nombre} sacó a ${nombreDe(equipoRival[0])}!`, { auto: 60 });
  } else {
    const jefe = equipoRival[0];
    jefe.et = { atk: 0, def: 0, vel: 0 }; jefe._psv = jefe.ps; bt.L.r[0] = jefe; bt.rival = jefe;
    jefe._dx = 140;
    await fundido(0, 14);
    for (let i = 0; i < 24; i++) { jefe._dx = 140 * (1 - (i + 1) / 24); await esperar(1); }
    jefe._dx = 0;
    await decir(`¡${nombreDe(jefe).toUpperCase()} los enfrenta!`);
  }
  await climaDelLugar();
  // Las nuestras
  if (op.coop) {
    const mia = S.equipo.find(m => m.ps > 0), suya = op.coop.aliados.find(m => m.ps > 0);
    bt.L.y = op.coop.soyDueno ? [mia, suya] : [suya, mia];
    bt.L.y.forEach(m => { m.et = { atk: 0, def: 0, vel: 0 }; m._psv = m.ps; m._oculto = false; m._caido = false; });
    for (const m of bt.L.y) { m._dx = -80; }
    for (let k = 0; k < 12; k++) { bt.L.y.forEach(m => { m._dx = -80 * (1 - (k + 1) / 12); }); await esperar(1); }
    await decir(`¡Adelante, ${nombreDe(mia)}! ¡Y ${op.coop.nombreAmigo} manda a ${nombreDe(suya)}!`);
  } else {
    const vivas = S.equipo.filter(m => m.ps > 0).slice(0, op.todos ? 6 : 2);
    bt.L.y = new Array(vivas.length).fill(null);
    for (let i = 0; i < vivas.length; i++) await entrarMulti('y', i, vivas[i]);
    if (op.todos) await decir('¡TODO EL EQUIPO sale a pelear junto!');
    else await decir(vivas.length === 2 ? `¡Adelante, ${nombreDe(vivas[0])} y ${nombreDe(vivas[1])}!` : `¡Adelante, ${nombreDe(vivas[0])}!`);
  }
  // Habilidades al entrar: primero las del rival, después las nuestras (las más rápidas primero)
  for (const m of [...bt.L.r, ...bt.L.y].filter(Boolean).sort((a, c) => velocidad(c) - velocidad(a))) await alEntrarMulti(m);

  turnos:
  while (true) {
    bt.turno++;
    bt.cambiosPedidos = [];
    // 1) Felipe elige lo que hace cada una de sus criaturas (B vuelve a la anterior)
    const misSlots = bt.L.y.map((m, i) => i).filter(i => { const m = bt.L.y[i]; return m && m.ps > 0 && !m._oculto && !(bt.aliados || []).includes(m); });
    const acciones = [];
    for (let k = 0; k < misSlots.length; k++) {
      const m = bt.L.y[misSlots[k]];
      const acc = await accionMulti(m, k > 0);
      if (acc.t === 'atras') { const prev = acciones.pop(); if (prev && prev.t === 'cambio') bt.cambiosPedidos.pop(); k -= 2; continue; }
      if (acc.t === 'huir') {
        if (bt.tipo === 'entrenador') { await decir('¡No podés escaparte de un duelo con un entrenador!'); k--; continue; }
        await decir('¡Felipe y su equipo se alejaron un poco para recuperar el aliento!');
        resultado = 'huir'; break turnos;
      }
      acciones.push({ ...acc, m, lado: 'y' });
    }
    bt.eligiendo = null; bt.menu = null;
    // 2) El amigo (cooperativo) y los rivales
    if (bt.coop) {
      const remotas = await bt.coop.intercambiar(acciones);
      if (remotas === 'corte') { await decir('¡Se cortó la conexión con tu amigo!'); resultado = 'huir'; break turnos; }
      acciones.push(...remotas);
    }
    for (const r of vivosDe('r')) {
      const veces = bt.todos ? 2 : 1; // REGIOHM ataca dos veces por turno
      for (let v = 0; v < veces; v++) { const a = accionRival(r); if (a) acciones.push(a); }
    }
    // 3) Se ejecutan en orden: cambios, objetos y después los ataques (prioridad y velocidad)
    for (const a of ordenarAcciones(acciones)) {
      if (!a.m || a.m.ps <= 0 || !enCampo(a.m)) continue;
      if (a.t === 'cambio') {
        const i = bt.L.y.indexOf(a.m), nueva = S.equipo[a.idx];
        await decir(`¡Volvé, ${nombreDe(a.m)}!`, { auto: 40 });
        for (let k = 0; k < 10; k++) { a.m._dx = -9 * (k + 1); await esperar(1); }
        a.m._dx = 0; delete a.m.et;
        await entrarMulti('y', i, nueva, `¡Adelante, ${nombreDe(nueva)}!`);
        await alEntrarMulti(nueva);
      } else if (a.t === 'obj') {
        bt.yo = a.m;
        await usarObjetoBatalla(a.obj);
      } else if (a.t === 'mov') {
        const lado = a.lado, frente = lado === 'y' ? 'r' : 'y';
        let de = bt.L[frente][a.obj];
        if (!de || de.ps <= 0 || de._oculto) de = vivosDe(frente)[0];
        if (!de) continue;
        parDe(a.m, de);
        const at = a.m;
        await ejecutarMov(at, de, a.mv, lado === 'y' ? 'yo' : 'rival');
        await revisarCaidos();
        if (!quedanRivales() && !vivosDe('r').length) break;
        if (!vivosDe('y').length && !quedanMios()) break;
      }
    }
    // REGIOHM, cada dos turnos, suelta un rugido que sacude a todo el equipo
    if (bt.todos && vivosDe('r').length && bt.turno % 2 === 0) {
      await decir(`¡${nombreBatalla(bt.L.r[0])} soltó un RUGIDO que sacude a todo tu equipo!`, { auto: 45 });
      for (const m of vivosDe('y')) { m.ps = Math.max(0, m.ps - Math.ceil(m.psMax * 0.12)); m._parp = 12; }
      await Promise.all(vivosDe('y').concat(bt.L.y.filter(m => m && m.ps <= 0 && !m._oculto)).map(m => animarPS(m)));
      await revisarCaidos();
    }
    if (vivosDe('r').length && vivosDe('y').length) { await finDeTurno(); await revisarCaidos(); }
    if (!quedanRivales()) { resultado = 'gana'; break; }
    if (!vivosDe('y').length && !S.equipo.some(m => m.ps > 0 && !bt.L.y.includes(m)) && !(bt.aliados || []).some(m => m.ps > 0)) { resultado = 'pierde'; break; }
    await reemplazos();
    if (bt.coop && bt.coop.sincronizar) await bt.coop.sincronizar();
    if (!vivosDe('y').length) { resultado = 'pierde'; break; }
  }
  for (const m of [...S.equipo, ...equipoRival, ...(bt.aliados || [])]) { delete m._psv; delete m._parp; delete m._dx; delete m._dy; delete m._oculto; delete m._caido; delete m._blanco; delete m._idxMov; }
  return await cierreBatalla(resultado, op, escenaPrevia);
}

// El final de cualquier batalla (premio, perder, volver al mapa)
async function cierreBatalla(resultado, op, escenaPrevia) {
  const sinDerrota = op.sinDerrota || (op.entrenador && op.entrenador.sinDerrota) || !!op.coop;
  if (resultado === 'gana' && bt.ent) {
    bt.entVis = true; bt.entDX = 0; bt.rivalVis = false;
    if (bt.multi) bt.L.r.forEach(m => { if (m) m._oculto = true; });
    await decir(`¡Le ${op.coop ? 'ganaron' : 'ganaste'} a ${bt.ent.nombre}!`);
    const nivelMax = Math.max(...bt.equipoRival.map(m => m.nivel));
    const premio = nivelMax * (bt.ent.nombre.startsWith('LÍDER') ? 200 : /^(ALTO MANDO|CAMPEÓN)/.test(bt.ent.nombre) ? 250 : bt.ent.nombre === 'TOMI' ? 120 : 60);
    S.plata = (S.plata || 0) + premio;
    await decir(`¡Felipe ganó ${plataTxt(premio)} de premio!`);
  }
  if (resultado === 'pierde') {
    if (sinDerrota) await decir('¡Tus criaturas no pueden seguir!');
    else { await decir('¡A Felipe no le quedan criaturas con energía!'); await decir('Felipe volvió corriendo a casa...'); }
  }
  await fundido(1, 14);
  for (const m of S.equipo) delete m.et;
  bt = null;
  ui.dialogo = null;
  if (resultado === 'pierde' && !sinDerrota) {
    const c = S.flags.centro;
    if (c && MAPAS[c.mapa]) { S.mapa = c.mapa; S.x = c.x; S.y = c.y; S.dir = c.dir; }
    else { S.mapa = 'casa'; S.x = 4; S.y = 4; S.dir = 1; }
    curarEquipo();
    S.escena = 'mundo';
    await fundido(0, 14);
    if (S.mapa.startsWith('centro')) await decir('ENFERMERA ROSA: ¡Ay, Felipe! En el CEMIC las curamos y ya están como nuevas.');
    else await decir('MAMÁ: ¡Ay, Felipe! Descansen un poquito. Ya están como nuevas.');
    guardar();
    return resultado;
  }
  S.escena = escenaPrevia === 'batalla' ? 'mundo' : escenaPrevia;
  await fundido(0, 14);
  await revisarEvoluciones();
  anotarEquipo();
  return resultado;
}

// ===== El Gimnasio 5 (SOMBRA) es de COMBATE DOBLE =====
{
  const g = MAPAS.gimnasio5;
  for (const n of g.npcs) {
    if (n.id === 'gim5_a' || n.id === 'gim5_b') {
      const viejo = n.hablar;
      n.hablar = async () => {
        const antes = batalla;
        batalla = op => antes({ ...op, doble: true });
        try { await viejo(); } finally { batalla = antes; }
      };
    }
  }
  const sombra = g.npcs.find(n => n.id === 'sombra');
  const hablarSombra = sombra.hablar;
  sombra.hablar = async () => {
    if (!S.flags.insignia5 && S.flags.insignia4 && !S.flags.sombraDoble) {
      await decir('SOMBRA: En mi gimnasio las sombras andan de a dos. Acá se pelea en COMBATE DOBLE: dos criaturas tuyas contra dos mías.');
      S.flags.sombraDoble = true;
    }
    const antes = batalla;
    batalla = op => antes({ ...op, doble: true });
    try { await hablarSombra(); } finally { batalla = antes; }
  };
}

// ===== REGIOHM: batalla normal por turnos, con las SEIS criaturas del equipo en el campo =====
async function peleaRegiohmPorTurnos() {
  const r = await batalla({ salvaje: ['regiohm', 90], todos: true, sinCaptura: true, sinDerrota: true, vidaJefe: 6 });
  if (r === 'pierde') {
    await decir('¡A tus criaturas no les queda energía! REGIOHM es demasiado poderoso...');
    await decir('Felipe y su equipo bajaron un poco a descansar. ¡Probá de nuevo cuando quieras!');
    curarEquipo();
  }
  return r;
}
