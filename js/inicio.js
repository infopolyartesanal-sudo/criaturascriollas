'use strict';
// =====================================================================================
// ===== INICIO DE PARTIDA: chico o chica, personaje, nombre, dificultad y shiny =====
// ===== + VELOCIDAD del juego y 3 PARTIDAS para guardar (pedido de Felipe, 08/12/2026) =====
// =====================================================================================

// ---------- Personajes (skins) ----------
const FELI_ORIGINAL = { ...PAL.felipe };
const SKINS = {
  chico: [
    { id: 'feli', nombre: 'FELI', pal: { ...FELI_ORIGINAL } },
    // LUKAS: morocho, mismo tamaño, chaqueta azul con cierre negro, pantalón azul, sin gorra, pelo negro
    { id: 'lukas', nombre: 'LUKAS', pal: { piel: '#c08a5c', pelo: '#141414', remera: '#2a5ac0', cierre: '#101010', pant: '#22357a' } },
    // TOBI: morocho alto, remera blanca, pantalón negro
    { id: 'tobi', nombre: 'TOBI', pal: { piel: '#a8724a', pelo: '#1a1410', remera: '#f4f4f4', pant: '#1c1c1c', alto: true } },
  ],
  chica: [ // colores más claritos
    { id: 'sofi', nombre: 'SOFI', pal: { piel: '#f4cca8', pelo: '#a86838', peloLargo: true, remera: '#f8bcd8', pant: '#a8d0f8' } },
    { id: 'mili', nombre: 'MILI', pal: { piel: '#f2c8a0', pelo: '#f0d27a', peloLargo: true, gorra: '#b8ecd0', remera: '#fff2b0', pant: '#d8e8f8' } },
    { id: 'cata', nombre: 'CATA', pal: { piel: '#cc9670', pelo: '#2a1a10', peloLargo: true, remera: '#bce4f8', raya: '#ffffff', pant: '#dcc8f4' } },
  ],
};
function skinPorId(id) { return [...SKINS.chico, ...SKINS.chica].find(s => s.id === id) || SKINS.chico[0]; }
function ponerSkin(id) {
  const s = skinPorId(id);
  for (const k of Object.keys(PAL.felipe)) delete PAL.felipe[k];
  Object.assign(PAL.felipe, s.pal, { id: 'jugador_' + s.id });
}
function nombreJugador() { return (S.flags && S.flags.nombreJugador) || 'FELIPE'; }
// Todos los textos dicen "Felipe": se cambia por el nombre que eligió el jugador
function personalizarTexto(t) {
  const n = S.flags && S.flags.nombreJugador;
  if (!n || n === 'FELIPE' || typeof t !== 'string') return t;
  const nn = n.charAt(0) + n.slice(1).toLowerCase();
  return t.replace(/\bFELIPE\b/g, n).replace(/\bFelipe\b/g, nn);
}

// ---------- Dificultad ----------
const DIFICULTADES = {
  facil: { nombre: 'FÁCIL', salvaje: 0.8, ent: 0.9, exp: 1.6, azar: 0.7, desc: 'Las criaturas salvajes tienen nivel bajo y suben rápido. Los entrenadores son más débiles y no piensan tanto.' },
  normal: { nombre: 'NORMAL', salvaje: 1, ent: 1, exp: 1, azar: 0.3, desc: 'El juego como siempre.' },
  dificil: { nombre: 'DIFÍCIL', salvaje: 1.1, ent: 1.12, exp: 0.75, azar: 0.1, desc: 'Niveles más altos y cuesta más subirlos. Los entrenadores piensan más.' },
  extremo: { nombre: 'EXTREMO', salvaje: 1.2, ent: 1.25, exp: 0.6, azar: 0, desc: 'Niveles mucho más altos y los entrenadores son MUY inteligentes. ¡Solo para expertos!' },
};
function dificultad() { return DIFICULTADES[(S.flags && S.flags.dificultad) || 'normal'] || DIFICULTADES.normal; }
function nivelDif(l, tipo) {
  const d = dificultad(), f = tipo === 'salvaje' ? d.salvaje : d.ent;
  return f === 1 ? l : Math.max(2, Math.min(100, Math.round(l * f)));
}
// IA de los rivales en DIFÍCIL y EXTREMO: mira puntería, si lo puede noquear y cuándo conviene subir el ataque
function movInteligente(r, de, op) {
  const d = dificultad(), extremo = d === DIFICULTADES.extremo;
  let mejor = op[0], val = -1;
  for (const m of op) {
    const M = MOVS[m.id];
    let v;
    if (M.pot) {
      const est = calcularDanioEstimado(r, de, M);
      v = est * (M.prec / 100);
      if (extremo && est >= de.ps) v += 1000 * (M.prec / 100) + (M.prio ? 200 : 0); // si lo noquea, lo noquea
    } else if (M.ef === 'atk++' && (r.et.atk || 0) < 2 && r.ps > r.psMax * 0.7) v = extremo ? r.psMax * 0.35 : 15;
    else if (M.ef === 'cura' && r.ps < r.psMax * 0.4) v = extremo ? r.psMax * 0.5 : 20;
    else v = 5;
    if (v > val) { val = v; mejor = m; }
  }
  return mejor;
}
function calcularDanioEstimado(at, de, M) {
  const L = at.nivel, a = statBat(at, 'atk') * mult(at.et.atk || 0), dd = statBat(de, 'def') * mult((de.et && de.et.def) || 0);
  const base = Math.floor(Math.floor(Math.floor(2 * L / 5 + 2) * M.pot * a / dd) / 50) + 2;
  return base * (tiposDe(at).includes(M.tipo) ? 1.5 : 1) * eficacia(M.tipo, tiposVis(de)) * 0.92;
}

// ---------- Shiny ----------
const SHINY_OPCIONES = {
  dificil: { nombre: 'DIFÍCIL', prob: 1 / 400, desc: 'Muy raras: 1 de cada 400 criaturas salvajes.' },
  normal: { nombre: 'NORMAL', prob: 1 / 100, desc: '1 de cada 100 criaturas salvajes.' },
  facil: { nombre: 'FÁCIL', prob: 1 / 20, desc: '1 de cada 20 criaturas salvajes.' },
  siempre: { nombre: 'TODO EL TIEMPO', prob: 1, desc: '¡Todas las criaturas salvajes y de los huevos son SHINY!' },
};
function probShiny() { return (SHINY_OPCIONES[(S.flags && S.flags.shiny) || 'normal'] || SHINY_OPCIONES.normal).prob; }

// ---------- Pantalla para elegir personaje ----------
async function elegirSkin(genero) {
  const lista = SKINS[genero];
  ui.skins = { lista, idx: 0 };
  while (true) {
    await esperar(1);
    const u = ui.skins;
    if (pressed.left) u.idx = (u.idx + lista.length - 1) % lista.length;
    if (pressed.right) u.idx = (u.idx + 1) % lista.length;
    if (pressed.a) break;
  }
  const s = lista[ui.skins.idx];
  ui.skins = null;
  return s;
}
function dibujarSkins() {
  const u = ui.skins; if (!u) return;
  sc.fillStyle = '#304860'; sc.fillRect(0, 0, W, H);
  sc.fillStyle = '#3a5a78'; for (let i = 0; i < H; i += 8) sc.fillRect(0, i, W, 4);
  caja(4, 4, 232, 20, 'info');
  txt('¿CON QUIÉN VAS A JUGAR?', 120, 10, { t: 7, al: 'center' });
  u.lista.forEach((s, i) => {
    const x = 44 + i * 76, sel = i === u.idx;
    caja(x - 34, 32, 68, 96, sel ? 'menu' : 'normal');
    const pal = { ...s.pal, id: 'eleccion_' + s.id };
    const anda = sel ? ((tick >> 3) % 4) : 0, frame = sel ? [0, 1, 0, 2][anda] : 0;
    pintarPJ(sc, pal, 0, frame, x, 108, 48);
    txt(s.nombre, x, 114, { t: 7, al: 'center' });
  });
  txt('◄ ► elegir      A: ¡este!', 120, 140, { t: 6, al: 'center', c: '#ffffff', sombra: '#203048' });
}

// ---------- Lo que pregunta la Profe al empezar ----------
async function configurarPartida() {
  await decir('PROFE CEIBO: Pero primero contame un poco de vos...');
  await decir('PROFE CEIBO: ¿Sos chico o chica?', { mantener: true });
  const g = await elegir(['CHICO', 'CHICA'], { x: 160, y: 60, w: 76, cancelar: false });
  ui.dialogo = null;
  const genero = g === 1 ? 'chica' : 'chico';
  S.flags.genero = genero;
  const s = await elegirSkin(genero);
  S.flags.skin = s.id; ponerSkin(s.id);
  await decir(`PROFE CEIBO: ¡Qué ${genero === 'chica' ? 'linda' : 'lindo'}! ¿Y cómo te llamás?`);
  let nombre = await escribirTexto('¿Cómo te llamás?', s.id === 'feli' ? 'FELIPE' : s.nombre, 10, null, true);
  nombre = (nombre || '').trim().toUpperCase() || (s.id === 'feli' ? 'FELIPE' : s.nombre);
  S.flags.nombreJugador = nombre;
  await decir(`PROFE CEIBO: ¡${nombre}! ¡Qué buen nombre para ${genero === 'chica' ? 'una entrenadora' : 'un entrenador'}!`);
  // Dificultad
  await decir('PROFE CEIBO: ¿Qué tan difícil querés que sea tu aventura?', { mantener: true });
  const dks = Object.keys(DIFICULTADES);
  const di = await elegir(dks.map(k => DIFICULTADES[k].nombre), { x: 140, y: 4, w: 96, cancelar: false, inicial: 1 });
  ui.dialogo = null;
  S.flags.dificultad = dks[di];
  await decir(`MODO ${DIFICULTADES[dks[di]].nombre}: ${DIFICULTADES[dks[di]].desc}`);
  // Shiny
  await decir('PROFE CEIBO: Algunas criaturas nacen con colores distintos: son las SHINY. ¿Qué tan seguido querés encontrarlas?', { mantener: true });
  const sks = Object.keys(SHINY_OPCIONES);
  const si = await elegir(sks.map(k => SHINY_OPCIONES[k].nombre), { x: 124, y: 4, w: 112, cancelar: false, inicial: 1 });
  ui.dialogo = null;
  S.flags.shiny = sks[si];
  await decir(`SHINY ${SHINY_OPCIONES[sks[si]].nombre}: ${SHINY_OPCIONES[sks[si]].desc}`);
  await decir('(La VELOCIDAD del juego la podés cambiar cuando quieras en MENÚ → OPCIONES.)');
}

// ---------- VELOCIDAD del juego ----------
const VELOCIDADES = [0.5, 1, 1.5, 2, 2.5, 3];
function velocidadJuego() { try { const v = parseFloat(localStorage.getItem('criaturas_velocidad')); return VELOCIDADES.includes(v) ? v : 1; } catch (e) { return 1; } }
function cambiarVelocidad() {
  const i = VELOCIDADES.indexOf(velocidadJuego());
  const v = VELOCIDADES[(i + 1) % VELOCIDADES.length];
  try { localStorage.setItem('criaturas_velocidad', String(v)); } catch (e) { /* nada */ }
  VEL_JUEGO.v = v;
}
function textoVelocidad() { return 'VELOCIDAD: x' + VEL_JUEGO.v.toFixed(1).replace('.', ','); }
const VEL_JUEGO = { v: velocidadJuego() };

// ---------- 3 PARTIDAS ----------
function datosRanura(n) {
  try { const d = JSON.parse(localStorage.getItem(claveGuardado(n))); return d || null; } catch (e) { return null; }
}
function resumenRanura(n) {
  const d = datosRanura(n);
  if (!d) return { txt: `PARTIDA ${n}: VACÍA`, der: 'NUEVA', sub: 'Empezá una aventura nueva acá.', vacia: true };
  const f = d.flags || {}, ins = [1, 2, 3, 4, 5, 6, 7, 8].filter(i => f['insignia' + i]).length;
  const m = MAPAS[d.mapa], nivel = Math.max(0, ...(d.equipo || []).map(c => c.nivel || 0));
  return { txt: `PARTIDA ${n}: ${f.nombreJugador || 'FELIPE'}`, der: `${ins} ★`, sub: `${m ? m.nombre : '?'} · NIVEL ${nivel} · ${(DIFICULTADES[f.dificultad] || DIFICULTADES.normal).nombre}` };
}
async function elegirRanura() {
  while (true) {
    const filas = [1, 2, 3].map(n => { const r = resumenRanura(n); return { ...r, desc: r.vacia ? 'Apretá A para empezar una partida nueva en este lugar.' : 'A: jugar esta partida (podés continuarla o borrarla).' }; });
    const i = await listaScroll('ELEGÍ UNA PARTIDA', filas);
    if (i < 0) continue;
    const n = i + 1, r = resumenRanura(n);
    if (r.vacia) return { n, nueva: true };
    await decir(`${r.txt}. ¿Qué querés hacer?`, { mantener: true });
    const op = await elegir(['CONTINUAR', 'NUEVA (BORRA)', 'VOLVER'], { x: 120, y: 60, w: 116, cancelar: false });
    ui.dialogo = null;
    if (op === 0) return { n, nueva: false };
    if (op === 1 && await siNo(`Se va a BORRAR la PARTIDA ${n}. ¿Seguro?`)) return { n, nueva: true };
  }
}
