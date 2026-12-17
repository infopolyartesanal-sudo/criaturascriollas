'use strict';
// =====================================================================================
// ===== REGISTRO DE CRIATURAS: fichas completas y premios (pedido de Felipe, 08/12/2026) =====
// =====================================================================================
// Lista: ARRIBA/ABAJO elige, IZQ/DER salta de a 10, A abre la ficha, B sale.
// Ficha (5 páginas): IZQ/DER cambia de página, ARRIBA/ABAJO baja la lista de la página, B vuelve.
//   DATOS        tipos, rareza, descripción e INSPIRACIÓN ARGENTINA (js/registro_insp.js)
//   HÁBITAT      dónde aparece, con qué chance y a qué nivel
//   EVOLUCIÓN    toda la familia y cómo evoluciona cada una
//   HABILIDADES  normales y oculta, con lo que hacen        (hay que ATRAPARLA)
//   MOVIMIENTOS  lo que aprende por nivel                   (hay que ATRAPARLA)
// PREMIOS: la Profe Ceibo regala cosas al llegar a 20, 50, 100 y 150 atrapadas, y al COMPLETAR el registro.
// Se cobran al abrir el REGISTRO (menú o la compu del laboratorio). Se guardan en S.flags.premiosReg.

const LEGENDARIAS = ['regiohm', 'nahuelito', 'regimento', 'regianima', 'regipulso', 'regifracto', 'regiorbita', 'regicrono'];
const PAGINAS_REG = ['DATOS', 'HÁBITAT', 'EVOLUCIÓN', 'HABILIDAD', 'MOVIMIENTOS'];

OBJETOS.amuletoBrillo = { nombre: 'AMULETO BRILLO', precio: 0, desc: 'Premio por COMPLETAR el registro. Con él aparecen criaturas SHINY salvajes (1 de cada 20).' };
OBJETOS.diploma = { nombre: 'DIPLOMA', precio: 0, desc: 'Diploma de la Profe Ceibo: "FELIPE completó el REGISTRO DE CRIATURAS CRIOLLAS". ¡Un verdadero maestro criollo!' };

const PREMIOS_REGISTRO = [
  { n: 20, dar: { superBoleadora: 10 }, txt: '10 SUPER BOLEADORAS' },
  { n: 50, dar: { megaBoleadora: 5, caramelo: 3 }, txt: '5 MEGA BOLEADORAS y 3 CARAMELOS RAROS' },
  { n: 100, dar: { boleadoraMaestra: 1, caramelo: 5 }, txt: 'una BOLEADORA MAESTRA y 5 CARAMELOS RAROS' },
  { n: 150, dar: { boleadoraMaestra: 2, dobleHab: 1 }, txt: '2 BOLEADORAS MAESTRAS y una ' + (OBJETOS.dobleHab ? OBJETOS.dobleHab.nombre : 'sorpresa') },
  { n: 0, todas: true, dar: { amuletoBrillo: 1, diploma: 1, boleadoraMaestra: 5 }, txt: 'el DIPLOMA, el AMULETO BRILLO y 5 BOLEADORAS MAESTRAS' },
];
function metaPremio(p) { return p.todas ? listaRegistro().length : p.n; }

async function revisarPremiosRegistro() {
  const r = registro(), L = listaRegistro();
  const atrapadas = L.filter(id => r.a[id]).length;
  const cobrados = S.flags.premiosReg || (S.flags.premiosReg = []);
  for (const [i, p] of PREMIOS_REGISTRO.entries()) {
    if (cobrados.includes(i) || atrapadas < metaPremio(p)) continue;
    cobrados.push(i);
    for (const [k, c] of Object.entries(p.dar)) if (OBJETOS[k]) S.bolsa[k] = (S.bolsa[k] || 0) + c;
    if (p.todas) {
      await decir('¡RIIING! ¡Te llama la PROFE CEIBO por el registro!');
      await decir(`PROFE CEIBO: ¡¡FELIPE!! ¡Atrapaste las ${L.length} criaturas! ¡Completaste el REGISTRO DE CRIATURAS CRIOLLAS!`);
      await decir('PROFE CEIBO: Nadie lo había logrado nunca. ¡Sos un verdadero maestro criollo!');
      await decir(`Recibiste ${p.txt}.`);
      await decir('PROFE CEIBO: Con el AMULETO BRILLO vas a encontrar criaturas SHINY en el pasto. ¡Que las disfrutes!');
    } else {
      await decir(`¡RIIING! PROFE CEIBO: ¡Felipe! Ya atrapaste ${p.n} criaturas distintas. ¡Te mando un regalo para que sigas!`);
      await decir(`Recibiste ${p.txt}.`);
    }
  }
}
function proximoPremio() {
  const cobrados = S.flags.premiosReg || [];
  const i = PREMIOS_REGISTRO.findIndex((p, k) => !cobrados.includes(k));
  return i < 0 ? null : PREMIOS_REGISTRO[i];
}

// ---------- Datos que se calculan para la ficha ----------
// Hábitat: cada lugar con su chance (%) y niveles
function habitatDe(id) {
  const r = [];
  for (const m of Object.values(MAPAS)) {
    const enc = m.encuentros; if (!enc || !m.nombre) continue;
    const tot = enc.lista.reduce((t, [, w]) => t + w, 0);
    const e = enc.lista.find(([k]) => k === id); if (!e) continue;
    const nombre = m.nombre.replace(/^RUTA \d+ · /, '').replace(/^CALLE VICTORIA · /, 'C. VICTORIA ');
    const pct = Math.max(1, Math.round(e[1] * 100 / tot));
    const ya = r.find(x => x.nombre === nombre);
    if (ya) { ya.pct = Math.max(ya.pct, pct); continue; }
    r.push({ nombre, pct, min: enc.min, max: enc.max, cueva: !!m.cueva });
  }
  return r.sort((a, b) => b.pct - a.pct);
}
// Rareza: legendaria, o según la mejor chance en el pasto; si no sale en el pasto, según su familia
function rarezaDe(id) {
  if (LEGENDARIAS.includes(id)) return { txt: 'LEGENDARIA', est: 5, c: '#c08000' };
  const h = habitatDe(id);
  let pct = h.length ? h[0].pct : 0;
  if (!pct) { // se consigue evolucionando: rareza de la forma de la familia más fácil de encontrar
    for (const f of familiaDe(id)) { const hf = habitatDe(f.id); if (hf.length) pct = Math.max(pct, hf[0].pct / 2); }
  }
  if (pct >= 15) return { txt: 'COMÚN', est: 1, c: '#509050' };
  if (pct >= 8) return { txt: 'POCO COMÚN', est: 2, c: '#3080a0' };
  if (pct >= 4) return { txt: 'RARA', est: 3, c: '#8050c0' };
  return { txt: 'MUY RARA', est: 4, c: '#c04080' };
}
// Evoluciones: lista de [de, a, cómo]
function evolucionesDe(id) {
  const e = ESPECIES[id], r = [];
  const add = (a, como) => { const ya = r.find(x => x.a === a); if (ya) ya.como += ' o ' + como; else if (ESPECIES[a]) r.push({ a, como }); };
  if (e.evo && e.evo.a) {
    const nv = 'nivel ' + e.evo.nivel + (e.evo.nota ? ', ' + e.evo.nota : '');
    if (e.evo.alt) { add(e.evo.a, nv + ', si tiene más ATAQUE'); add(e.evo.alt, nv + ', si tiene más DEFENSA'); }
    else if (e.evo.hembra) { add(e.evo.a, nv + ' (macho)'); add(e.evo.hembra, nv + ' (hembra)'); }
    else add(e.evo.a, nv);
  }
  for (const [obj, a] of Object.entries(e.evoPiedra || {})) add(a, OBJETOS[obj] ? OBJETOS[obj].nombre : obj);
  return r;
}
let _previas = null;
function previaDe(id) {
  if (!_previas) { _previas = {}; for (const k of Object.keys(ESPECIES)) for (const x of evolucionesDe(k)) if (!_previas[x.a]) _previas[x.a] = { de: k, como: x.como }; }
  return _previas[id];
}
// Toda la familia en orden de árbol: [{ id, prof, como }]
function familiaDe(id) {
  let raiz = id, vueltas = 0;
  while (previaDe(raiz) && vueltas++ < 6) raiz = previaDe(raiz).de;
  const out = [];
  const rec = (k, prof, como) => { if (out.some(o => o.id === k)) return; out.push({ id: k, prof, como }); for (const x of evolucionesDe(k)) rec(x.a, prof + 1, x.como); };
  rec(raiz, 0, '');
  return out;
}

// ---------- Pantalla ----------
async function pantallaRegistro() {
  anotarEquipo();
  await revisarPremiosRegistro();
  const L = listaRegistro();
  ui.registro = { idx: 0, top: 0, L, det: false, pag: 0, scroll: 0 };
  while (true) {
    await esperar(1);
    const u = ui.registro, n = L.length;
    if (u.det) {
      if (pressed.b) { u.det = false; continue; }
      if (pressed.right) { u.pag = (u.pag + 1) % PAGINAS_REG.length; u.scroll = 0; }
      if (pressed.left) { u.pag = (u.pag - 1 + PAGINAS_REG.length) % PAGINAS_REG.length; u.scroll = 0; }
      if (pressed.down) u.scroll = Math.min(u.scroll + 1, Math.max(0, (u.maxScroll || 0)));
      if (pressed.up) u.scroll = Math.max(0, u.scroll - 1);
      continue;
    }
    if (pressed.up) u.idx = (u.idx - 1 + n) % n;
    if (pressed.down) u.idx = (u.idx + 1) % n;
    if (pressed.right) u.idx = Math.min(n - 1, u.idx + 10);
    if (pressed.left) u.idx = Math.max(0, u.idx - 10);
    if (u.idx < u.top) u.top = u.idx;
    if (u.idx >= u.top + 10) u.top = u.idx - 9;
    if (pressed.b) break;
    if (pressed.a && registro().v[L[u.idx]]) { u.det = true; u.pag = 0; u.scroll = 0; }
  }
  ui.registro = null;
}
const _silReg = {};
function numReg(i) { return 'N°' + String(i + 1).padStart(3, '0'); }
function chipTipo(t, x, y, w = 40) {
  sc.fillStyle = COLOR_TIPO[t]; sc.fillRect(x, y, w, 9);
  txt(nombreTipo(t).slice(0, w > 36 ? 9 : 6), x + w / 2, y + 1, { t: 5, c: '#fff', sombra: null, al: 'center' });
}
function estrellas(n, x, y, c) { for (let i = 0; i < 5; i++) txt('★', x + i * 8, y - 2, { t: 8, sombra: null, c: i < n ? c : '#d0d0d0' }); }
// Lista con scroll dentro de la ficha: filas de alto h desde y0, entran 'caben'
function filasScroll(u, filas, y0, h, caben, dibujar) {
  u.maxScroll = Math.max(0, filas.length - caben);
  if (u.scroll > u.maxScroll) u.scroll = u.maxScroll;
  filas.slice(u.scroll, u.scroll + caben).forEach((f, k) => dibujar(f, y0 + k * h));
  if (u.scroll > 0) txt('▲', 230, y0 - 2, { t: 5, al: 'right', sombra: null, c: '#808080' });
  if (u.scroll < u.maxScroll) txt('▼', 230, y0 + caben * h - 8, { t: 5, al: 'right', sombra: null, c: '#808080' });
}

function dibujarRegistro() {
  const u = ui.registro, r = registro(), L = u.L;
  sc.fillStyle = '#b83030'; sc.fillRect(0, 0, W, H);
  sc.fillStyle = '#c84040'; for (let i = 0; i < H; i += 8) sc.fillRect(0, i, W, 4);
  const vistas = L.filter(id => r.v[id]).length, atrapadas = L.filter(id => r.a[id]).length;
  caja(4, 2, 232, 16, 'info');
  txt('REGISTRO', 10, 6, { t: 7 });
  txt(`VISTAS ${vistas}  ATRAPADAS ${atrapadas}/${L.length}`, 230, 7, { t: 5, al: 'right', sombra: null, c: '#606060' });
  const id = L[u.idx], E = ESPECIES[id], visto = !!r.v[id];
  sc.imageSmoothingEnabled = false;
  if (u.det && visto) { dibujarFicha(u, id, E, !!r.a[id]); return; }

  // ----- Lista -----
  caja(4, 20, 132, 136, 'normal');
  L.slice(u.top, u.top + 10).forEach((k, j) => {
    const i = u.top + j, y = 26 + j * 13, v = r.v[k];
    if (i === u.idx) { sc.fillStyle = '#f8e0a0'; sc.fillRect(8, y - 2, 124, 12); }
    txt(numReg(i), 12, y, { t: 5, sombra: null, c: '#808080' });
    txt(v ? ESPECIES[k].nombre.toUpperCase() : '-----', 40, y, { t: 6, sombra: null, c: v ? '#383838' : '#a0a0a0' });
    if (r.a[k]) sc.drawImage(spriteBoleadora(), 122, y - 1, 9, 9);
  });
  if (u.top > 0) txt('▲', 130, 21, { t: 6, al: 'right', sombra: null, c: '#808080' });
  if (u.top + 10 < L.length) txt('▼', 130, 146, { t: 6, al: 'right', sombra: null, c: '#808080' });
  caja(140, 20, 96, 136, 'info');
  if (visto) {
    sc.drawImage(spriteCriatura(id), 160, 23, 56, 56);
    txt(E.nombre.toUpperCase(), 188, 90, { t: E.nombre.length > 10 ? 5 : 6, al: 'center' });
    E.tipos.forEach((t, j) => chipTipo(t, E.tipos.length > 1 ? 146 + j * 44 : 168, 101));
    txt(r.a[id] ? 'ATRAPADA' : 'VISTA', 188, 113, { t: 5, al: 'center', sombra: null, c: r.a[id] ? '#2a7a2a' : '#a05020' });
    const rz = rarezaDe(id); estrellas(rz.est, 169, 122, rz.c);
    txt('A: VER FICHA', 188, 132, { t: 5, al: 'center', sombra: null, c: '#606060' });
  } else {
    sc.drawImage(_silReg[id] || (_silReg[id] = silueta(spriteCriatura(id), '#584848')), 156, 24, 64, 64);
    txt('???', 188, 92, { t: 7, al: 'center' });
    txt('Todavía no la viste.', 188, 112, { t: 5, al: 'center', sombra: null, c: '#606060' });
  }
  const p = proximoPremio();
  txt(p ? `PREMIO: ${metaPremio(p)} atrapadas` : '¡REGISTRO COMPLETO!', 188, 143, { t: 5, al: 'center', sombra: null, c: p ? '#a05020' : '#c08000' });
}

function dibujarFicha(u, id, E, atrapada) {
  caja(4, 20, 232, 136, 'normal');
  // Pestañas
  PAGINAS_REG.forEach((p, k) => {
    const x = 8 + k * 45, sel = k === u.pag;
    sc.fillStyle = sel ? '#d04848' : '#d8d8d0'; sc.fillRect(x, 24, 43, 10);
    txt(p, x + 21.5, 25.5, { t: 5, al: 'center', sombra: null, c: sel ? '#ffffff' : '#606060' });
  });
  const pie = (s) => txt(s, 230, 147, { t: 5, al: 'right', sombra: null, c: '#808080' });
  const pag = PAGINAS_REG[u.pag];
  // Cabecera chica (todas menos DATOS)
  if (pag !== 'DATOS') {
    sc.drawImage(spriteCriatura(id), 8, 36, 24, 24);
    txt(numReg(u.idx) + ' ' + E.nombre.toUpperCase(), 36, 38, { t: 6, sombra: null });
    E.tipos.forEach((t, j) => chipTipo(t, 36 + j * 42, 49));
  }
  const bloqueada = (pag === 'HABILIDAD' || pag === 'MOVIMIENTOS') && !atrapada;
  if (bloqueada) {
    envolver('Todavía no la atrapaste. ¡Atrapala para conocer sus ' + (pag === 'HABILIDAD' ? 'habilidades' : 'movimientos') + '!', 200, 6)
      .forEach((l, k) => txt(l, 120, 90 + k * 11, { t: 6, al: 'center', sombra: null, c: '#806060' }));
    pie('◄ ► PÁGINA   B: VOLVER');
    return;
  }

  if (pag === 'DATOS') {
    sc.drawImage(spriteCriatura(id), 8, 36, 48, 48);
    txt(numReg(u.idx) + '  ' + E.nombre.toUpperCase(), 60, 38, { t: 7 });
    E.tipos.forEach((t, j) => chipTipo(t, 60 + j * 44, 50));
    txt(atrapada ? 'ATRAPADA' : 'SOLO VISTA', 152, 51, { t: 5, sombra: null, c: atrapada ? '#2a7a2a' : '#a05020' });
    const rz = rarezaDe(id);
    txt('RAREZA:', 60, 63, { t: 5, sombra: null, c: '#606060' });
    estrellas(rz.est, 92, 63, rz.c);
    txt(rz.txt, 136, 63, { t: 5, sombra: null, c: rz.c });
    const desc = E.desc ? E.desc.charAt(0).toUpperCase() + E.desc.slice(1) + '.' : '';
    const ld = envolver(desc, 218, 5).slice(0, 3);
    ld.forEach((l, k) => txt(l, 10, 86 + k * 8, { t: 5, sombra: null }));
    const y0 = 88 + ld.length * 8;
    txt('INSPIRACIÓN ARGENTINA', 10, y0, { t: 5, sombra: null, c: '#2a5a8a' });
    envolver(INSPIRACION[id] || 'Una criatura original de Felipe.', 218, 5).slice(0, 5 - ld.length + 2)
      .forEach((l, k) => txt(l, 10, y0 + 9 + k * 8, { t: 5, sombra: null, c: '#304860' }));
    pie('◄ ► PÁGINA');
    return;
  }

  if (pag === 'HÁBITAT') {
    const h = habitatDe(id);
    if (!h.length) {
      const pre = previaDe(id);
      const s = LEGENDARIAS.includes(id) ? 'Es LEGENDARIA: no vive en el pasto. Aparece una sola vez, en un lugar especial de la historia.'
        : pre ? `No aparece en el pasto. Se consigue evolucionando a ${ESPECIES[pre.de].nombre.toUpperCase()} (${pre.como}).`
        : 'No aparece en el pasto. Se consigue de una forma especial (un regalo, un huevo o un evento).';
      envolver(s, 216, 6).forEach((l, k) => txt(l, 12, 70 + k * 11, { t: 6, sombra: null }));
    } else {
      txt('LUGAR', 12, 62, { t: 5, sombra: null, c: '#808080' }); txt('CHANCE', 168, 62, { t: 5, sombra: null, c: '#808080', al: 'center' }); txt('NIVEL', 210, 62, { t: 5, sombra: null, c: '#808080', al: 'center' });
      filasScroll(u, h, 72, 10, 7, (f, y) => {
        txt(f.nombre.length > 26 ? f.nombre.slice(0, 25) + '.' : f.nombre, 12, y, { t: 5, sombra: null });
        txt(f.pct + '%', 168, y, { t: 5, sombra: null, al: 'center', c: f.pct >= 15 ? '#2a7a2a' : f.pct >= 5 ? '#383838' : '#c04080' });
        txt(f.min + '-' + f.max, 210, y, { t: 5, sombra: null, al: 'center' });
      });
    }
    pie('◄ ► PÁGINA   ▲▼ BAJAR');
    return;
  }

  if (pag === 'EVOLUCIÓN') {
    const fam = familiaDe(id), reg = registro();
    if (fam.length === 1) {
      envolver(LEGENDARIAS.includes(id) ? 'Es legendaria: no evoluciona.' : 'No evoluciona: ya es así de fuerte.', 216, 6).forEach((l, k) => txt(l, 12, 80 + k * 11, { t: 6, sombra: null }));
    } else {
      filasScroll(u, fam, 62, 16, 5, (f, y) => {
        const x = 12 + Math.min(f.prof, 3) * 14, v = reg.v[f.id];
        if (f.id === id) { sc.fillStyle = '#f8e0a0'; sc.fillRect(x - 2, y - 2, 226 - x, 16); }
        if (f.prof) txt('↳', x - 11, y + 2, { t: 6, sombra: null, c: '#808080' });
        sc.drawImage(v ? spriteCriatura(f.id) : (_silReg[f.id] || (_silReg[f.id] = silueta(spriteCriatura(f.id), '#584848'))), x, y - 1, 14, 14);
        txt(v ? ESPECIES[f.id].nombre.toUpperCase() : '?????', x + 17, y, { t: 6, sombra: null });
        if (f.como) txt(f.como, x + 17, y + 8, { t: 4, sombra: null, c: '#2a5a8a' });
      });
    }
    pie('◄ ► PÁGINA   ▲▼ BAJAR');
    return;
  }

  if (pag === 'HABILIDAD') {
    const hs = [...E.habs.map(k => ({ k, oc: false })), ...(E.habFija ? [{ k: E.habFija, oc: false }] : []), ...(E.habOculta ? [{ k: E.habOculta, oc: true }] : [])].filter(h => HABILIDADES[h.k]);
    let y = 62;
    for (const h of hs) {
      if (y > 136) break;
      const H = HABILIDADES[h.k];
      txt(H.nombre.toUpperCase() + (h.oc ? '  (OCULTA)' : ''), 12, y, { t: 6, sombra: null, c: h.oc ? '#8050c0' : '#2a5a8a' });
      y += 10;
      for (const l of envolver(H.desc || '', 212, 5).slice(0, 3)) { if (y > 140) break; txt(l, 16, y, { t: 5, sombra: null }); y += 8; }
      y += 3;
    }
    pie('◄ ► PÁGINA');
    return;
  }

  if (pag === 'MOVIMIENTOS') {
    const movs = E.movs.filter(([, m]) => MOVS[m]);
    filasScroll(u, movs, 62, 10, 8, ([nv, m], y) => {
      const M = MOVS[m];
      txt('NV ' + nv, 12, y, { t: 5, sombra: null, c: '#808080' });
      txt(M.nombre.toUpperCase(), 40, y, { t: 5, sombra: null });
      sc.fillStyle = COLOR_TIPO[M.tipo]; sc.fillRect(150, y - 1, 38, 8);
      txt(nombreTipo(M.tipo).slice(0, 8), 169, y - 0.5, { t: 4, c: '#fff', sombra: null, al: 'center' });
      txt(M.pot ? 'POT ' + M.pot : 'ESTADO', 226, y, { t: 5, sombra: null, al: 'right', c: '#606060' });
    });
    pie('◄ ► PÁGINA   ▲▼ BAJAR');
  }
}
