'use strict';
// =====================================================================================
// ===== MÁS MULTIJUGADOR (pedido de Felipe, 08/12/2026) =====
// =====================================================================================
// MENÚ → MULTIJUGADOR (con la sala abierta):
//  INTERCAMBIAR     cambiar una criatura con el amigo que está al lado (los dos tienen que aceptar)
//  IR CON UN AMIGO  aparecer al lado de un amigo de la sala, esté donde esté
//  TORNEO           el dueño de la sala arma un torneo de eliminación con todos; el campeón gana la COPA CRIOLLA
// En el mundo:
//  EXPLORAR JUNTOS  con un amigo a 8 baldosas o menos: +25% de EXP y 1 de cada 40 salvajes es SHINY
//  EVENTOS          con la sala llena, cada tanto aparece un GUARDIÁN gigante (solo en multijugador, de a DOS)
//  MISIONES DE A DOS  pares de estatuas que hay que tocar AL MISMO TIEMPO (cada uno una)

// ---------- Explorar juntos ----------
function bonoEquipo() { return typeof mpConAmigo === 'function' && mpConAmigo() && amigoMasCerca(8) ? 1.25 : 1; }

// ---------- INTERCAMBIO ----------
function copiaCriatura(m) { const c = JSON.parse(JSON.stringify(m)); delete c.et; for (const k of Object.keys(c)) if (k[0] === '_') delete c[k]; return c; }
function textoCriatura(m) { return `${nombreDe(m)} (nv ${m.nivel}${m.shiny ? ', SHINY' : ''})`; }
async function elegirParaCambiar() {
  if (S.equipo.length < 2) { await decir('Para cambiar necesitás tener al menos 2 criaturas en el equipo.'); return -1; }
  return await pantallaEquipo({ modo: 'usar', msg: '¿Qué criatura ofrecés para cambiar?' });
}
async function terminarCambio(idx, recibida, amigoId, nombreAmigo) {
  const mia = S.equipo[idx];
  const ok = await siNo(`${nombreAmigo} te da a ${textoCriatura(recibida)}. ¿Le das a ${textoCriatura(mia)}?`);
  mpEnviar({ tipo: 'cambioFin', para: amigoId, ok });
  await decir(`Esperando que ${nombreAmigo} confirme...`, { mantener: true });
  const r = await mpEsperar(m => m.tipo === 'cambioFin' && m.de === amigoId, 60, amigoId);
  ui.dialogo = null;
  if (!ok || !r || !r.ok) { await decir('El intercambio se canceló. Nadie cambió nada.'); return; }
  const nueva = limpiarCopia([recibida])[0];
  S.equipo[idx] = nueva;
  const reg = registro(); reg.v[nueva.id] = 1; reg.a[nueva.id] = 1;
  for (let i = 0; i < 3; i++) { ui.flash = 1; await esperar(2); ui.flash = 0; await esperar(2); }
  await decir(`¡Intercambio hecho! ${nombreDe(mia)} se fue con ${nombreAmigo} y ${nombreDe(nueva)} llegó a tu equipo.`);
  await decir(`¡Cuidá mucho a ${nombreDe(nueva)}!`);
  guardar();
}
async function intercambiar() {
  const j = amigoMasCerca();
  if (!j) { await decir('Tiene que haber un amigo al lado tuyo para cambiar criaturas.'); return; }
  const idx = await elegirParaCambiar(); if (idx < 0) return;
  mpEnviar({ tipo: 'cambioInvita', para: j.id, oferta: copiaCriatura(S.equipo[idx]) });
  await decir(`Le ofreciste ${textoCriatura(S.equipo[idx])} a ${j.nombre}. Esperando...`, { mantener: true });
  const r = await mpEsperar(m => m.tipo === 'cambioResp' && m.de === j.id, 90, j.id);
  ui.dialogo = null;
  if (!r || !r.ok) { await decir(r ? `${j.nombre} no quiso cambiar ahora.` : `${j.nombre} no respondió.`); return; }
  await terminarCambio(idx, r.oferta, j.id, j.nombre);
}
async function recibirCambio(ev) {
  const quiere = S.equipo.length >= 2 && await siNo(`${ev.nombre} te ofrece a ${textoCriatura(ev.oferta)} para cambiar. ¿Querés?`);
  if (!quiere) { mpEnviar({ tipo: 'cambioResp', para: ev.de, ok: false }); if (S.equipo.length < 2) await decir(`${ev.nombre} quería cambiar, pero necesitás al menos 2 criaturas.`); return; }
  const idx = await elegirParaCambiar();
  if (idx < 0) { mpEnviar({ tipo: 'cambioResp', para: ev.de, ok: false }); return; }
  mpEnviar({ tipo: 'cambioResp', para: ev.de, ok: true, oferta: copiaCriatura(S.equipo[idx]) });
  await terminarCambio(idx, ev.oferta, ev.de, ev.nombre);
}

// ---------- IR CON UN AMIGO ----------
async function irConAmigo() {
  const lista = Object.values(MP.jugadores).filter(j => j.mapa && MAPAS[j.mapa]);
  if (!lista.length) { await decir('Todavía no se sabe dónde están tus amigos. Esperá un ratito.'); return; }
  await decir('¿Con quién querés ir?', { mantener: true });
  const i = await elegir([...lista.map(j => j.nombre), 'NADIE'], { x: 140, y: 4, w: 96 });
  ui.dialogo = null;
  if (i < 0 || i >= lista.length) return;
  const j = lista[i], m = MAPAS[j.mapa], g = m.grilla;
  const libre = (x, y) => g[y] && CAMINABLE.has(g[y][x]) && !edificioEn(m, x, y) && !(m.npcs || []).some(n => n.x === x && n.y === y && (!n.visible || n.visible()));
  const al = [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [0, 2], [2, 0]].map(([dx, dy]) => [j.x + dx, j.y + dy]).find(([x, y]) => libre(x, y));
  if (!al) { await decir(`No hay lugar al lado de ${j.nombre}. Probá en un ratito.`); return; }
  await decir(`¡Felipe corre a buscar a ${j.nombre} a ${m.nombre}!`);
  await viajar({ a: j.mapa, ax: al[0], ay: al[1], dir: S.dir });
}

// ---------- GUARDIANES (solo de a dos) ----------
const GUARDIANES = [
  { id: 'pampadon', mapa: 'pampa', nombre: 'GUARDIÁN DE LA PAMPA', especie: 'pampadon', nivel: 40, escolta: ['terito', 36], premio: 30,
    texto: 'Un PAMPADÓN gigante duerme en medio de la llanura. Cada vez que respira, tiembla la tierra.' },
  { id: 'yaguaraba', mapa: 'ruta3', nombre: 'GUARDIÁN DE LA SELVA', especie: 'yaguaraba', nivel: 52, escolta: ['carayarbore', 48], premio: 40,
    texto: 'Entre los árboles brillan dos ojos enormes... Es un YAGUARABÁ gigante, el guardián de la selva.' },
  { id: 'glaciorka', mapa: 'ruta18', nombre: 'GUARDIANA DEL ESTRECHO', especie: 'glaciorka', nivel: 66, escolta: ['glaciperador', 62], premio: 55,
    texto: 'Una GLACIORKA enorme salta entre los témpanos del Estrecho de Magallanes. ¡El agua se congela a su alrededor!' },
  { id: 'andidon', mapa: 'ruta24', nombre: 'GUARDIÁN DE LOS ANDES', especie: 'andidon', nivel: 80, escolta: ['condorito', 76], premio: 70,
    texto: 'Un ANDIDÓN del tamaño de un cerro bloquea el viento blanco. Es el guardián más viejo de la cordillera.' },
];
for (const g of GUARDIANES) {
  g.clave = 'g:' + g.id;
  g.rivales = () => {
    const jefe = crearCriatura(g.especie, g.nivel);
    jefe.habSlot = ESPECIES[g.especie].habOculta ? 'o' : jefe.habSlot;
    jefe.psMax *= 4; jefe.ps = jefe.psMax; jefe.apodo = 'GUARDIÁN';
    return [jefe, crearCriatura(g.escolta[0], g.escolta[1])];
  };
  g.alGanar = async (amigo) => {
    if (MP.evento && MP.evento.id === g.id) MP.evento.vencido = true;
    await decir(`¡${amigo} y Felipe le ganaron juntos al ${g.nombre}!`);
    if (S.flags['guard_' + g.id]) { await decir('El guardián los saluda con respeto. ¡Ya se conocían!'); return; }
    S.flags['guard_' + g.id] = true;
    await decir('El guardián se calma... y de atrás suyo sale una cría que brilla con otros colores. ¡Quiere ir con vos!');
    await darCriaturaEspecial(g.especie, g.premio, { shiny: true, oculta: true });
    await recibirObj('boleadoraMaestra');
  };
  // Solo aparece cuando hay un EVENTO de ese guardián en la sala (multijugador)
  ponerNPC(g.mapa, 'lejos', { id: 'guardian_' + g.id, criatura: g.especie, tam: 52, visible: () => eventoActivo() === g && !MP.evento.vencido, hablar: async () => {
    await decir(`¡EVENTO! ${g.texto}`);
    const j = mpConAmigo() ? amigoMasCerca(5) : null;
    if (!j) { await decir('Es DEMASIADO poderoso para enfrentarlo solo. Volvé con un AMIGO de tu sala (MENÚ → MULTIJUGADOR).'); return; }
    if (!S.equipo.some(m => m.ps > 0)) { await decir('Tus criaturas no tienen energía. ¡Curalas primero!'); return; }
    if (!await siNo(`¿Enfrentan JUNTOS al ${g.nombre} con ${j.nombre}?`)) return;
    await invitarCoop(j, g);
  } });
}

// ---------- EVENTOS: los guardianes aparecen solo en multijugador (pedido de Felipe, 08/12/2026) ----------
// Con 2 o más jugadores en la sala, el DUEÑO "llama" un EVENTO: a los 2 minutos y después cada 6 minutos
// aparece un guardián al azar en su lugar y dura 10 minutos (o hasta que le ganes). Todos ven el aviso.
// El dueño lo vuelve a avisar cada 20 s, así se enteran también los que entran tarde a la sala.
const EVENTO = { primero: 2 * 60 * 1000, cada: 6 * 60 * 1000, dura: 10 * 60 * 1000 };
function eventoActivo() {
  const e = MP.evento;
  if (!e || !MP.canal || !mpConAmigo() || Date.now() > e.hasta) return null;
  return GUARDIANES.find(g => g.id === e.id) || null;
}
function recibirEvento(m) { // llega el aviso del dueño (o lo arma el dueño mismo)
  const nuevo = !MP.evento || MP.evento.n !== m.n;
  if (nuevo) MP.evento = { id: m.id, n: m.n, hasta: Date.now() + m.queda, avisar: true };
  else MP.evento.hasta = Date.now() + m.queda; // se corrige el tiempo que queda
}
setInterval(() => {
  if (!MP.canal || MP.rol !== 'dueno') return;
  const ahora = Date.now();
  if (cuantosEnSala() < 2) { MP.evDesde = null; return; }
  if (!MP.evDesde) MP.evDesde = ahora;
  const e = MP.evento, sigue = e && ahora < e.hasta;
  if (!sigue && ahora - MP.evDesde >= (MP.evN ? EVENTO.cada : EVENTO.primero) && ahora - (MP.evFin || 0) >= (MP.evN ? EVENTO.cada : 0)) {
    const opciones = GUARDIANES.filter(g => !e || g.id !== e.id);
    const g = opciones[Math.floor(Math.random() * opciones.length)];
    MP.evN = (MP.evN || 0) + 1; MP.evFin = ahora + EVENTO.dura;
    const m = { tipo: 'evento', id: g.id, n: MP.id + MP.evN, queda: EVENTO.dura };
    recibirEvento(m); MP.eventos.push(m); mpEnviar(m); MP.evAviso = ahora;
  } else if (sigue && ahora - (MP.evAviso || 0) > 20000) {
    mpEnviar({ tipo: 'evento', id: e.id, n: e.n, queda: e.hasta - ahora }); MP.evAviso = ahora;
  }
}, 2000);
async function avisarEvento() {
  const g = eventoActivo(); if (!g || !MP.evento.avisar) return false;
  MP.evento.avisar = false;
  for (let i = 0; i < 2; i++) { ui.flash = 1; await esperar(2); ui.flash = 0; await esperar(3); }
  await decir(`¡¡EVENTO!! ¡Apareció el ${g.nombre} en ${MAPAS[g.mapa].nombre}!`);
  await decir('Solo se puede enfrentar DE A DOS y se va en 10 minutos. ¡Vayan juntos! (MENÚ → MULTIJUGADOR → IR AL EVENTO)');
  return true;
}
async function irAlEvento() {
  const g = eventoActivo(); if (!g) { await decir('Ahora no hay ningún evento. ¡Atentos, que en cualquier momento aparece uno!'); return; }
  const n = MAPAS[g.mapa].npcs.find(x => x.id === 'guardian_' + g.id), m = MAPAS[g.mapa], gr = m.grilla;
  const libre = (x, y) => gr[y] && CAMINABLE.has(gr[y][x]) && !edificioEn(m, x, y) && !(m.npcs || []).some(q => q.x === x && q.y === y && (!q.visible || q.visible()));
  const al = [[0, 2], [0, 3], [2, 0], [-2, 0], [0, -2], [1, 2], [-1, 2], [3, 0], [-3, 0]].map(([dx, dy]) => [n.x + dx, n.y + dy]).find(([x, y]) => libre(x, y));
  if (!al) { await decir('No hay lugar cerca del guardián. ¡Andá caminando!'); return; }
  await decir(`¡Felipe sale corriendo para ${m.nombre}!`);
  await viajar({ a: g.mapa, ax: al[0], ay: al[1], dir: 1 });
}
function textoEvento() {
  const g = eventoActivo(); if (!g) return null;
  const min = Math.max(1, Math.ceil((MP.evento.hasta - Date.now()) / 60000));
  return `EVENTO: ${g.nombre} en ${MAPAS[g.mapa].nombre} (quedan ${min} min)${MP.evento.vencido ? ' · ¡YA LE GANASTE!' : ''}`;
}

// ---------- MISIONES DE A DOS: dos estatuas que hay que tocar a la vez ----------
const MISIONES_DOS = [
  { id: 'mansion', mapa: 'jardin_mansion', estatua: 'garkol', nombre: 'LAS GÁRGOLAS GEMELAS',
    exito: ['¡Las dos gárgolas del jardín brillan a la vez! Se abre una puerta secreta en el muro de la mansión...', 'Adentro duerme un GARKOL con colores que nunca viste.'],
    premio: async () => { await darCriaturaEspecial('garkol', 38, { shiny: true, oculta: true }); } },
  { id: 'glaciar', mapa: 'glaciar', estatua: 'glaciolito', nombre: 'LOS BLOQUES DEL GLACIAR',
    exito: ['¡Los dos bloques de hielo se encienden de azul! ¡CRAAAC! El glaciar se abre y deja ver una cueva brillante.', 'Adentro hay un NEVUKI que brilla con otros colores...'],
    premio: async () => { await darCriaturaEspecial('nevuki', 40, { shiny: true, oculta: true }); await recibirObj('caramelo', 2); } },
  { id: 'quilmes', mapa: 'quilmes', estatua: 'pilarok', nombre: 'LAS COLUMNAS DE QUILMES',
    exito: ['¡Las dos columnas se mueven solas y abren un pasadizo escondido!', 'Adentro hay un cofre lleno de cosas viejas... y algo que se mueve.'],
    premio: async () => { await recibirObj('boleadoraMaestra', 2); await darCriaturaEspecial('rocapiedra', 30, { shiny: true, oculta: true }); } },
];
const VENTANA_DOS = 10000; // 10 segundos para tocar las dos
async function exitoDos(md) {
  if (S.flags['dos_' + md.id]) return;
  S.flags['dos_' + md.id] = true;
  for (let i = 0; i < 3; i++) { ui.flash = 1; await esperar(2); ui.flash = 0; await esperar(3); }
  await decir(`¡MISIÓN DE A DOS: ${md.nombre}!`);
  for (const t of md.exito) await decir(t);
  await md.premio();
  guardar();
}
for (const md of MISIONES_DOS) {
  for (const cual of ['A', 'B']) {
    ponerNPC(md.mapa, cual === 'A' ? 'lejos' : 'medio', { id: `dos_${md.id}_${cual}`, criatura: md.estatua, tam: 30, hablar: async () => {
      if (S.flags['dos_' + md.id]) { await decir('La estatua ya no brilla. El secreto ya se descubrió.'); return; }
      if (!mpConAmigo()) { await decir(`Una estatua de ${ESPECIES[md.estatua].nombre.toUpperCase()}... Al tocarla brilla un segundo y se apaga.`); await decir('Hay OTRA igual en este lugar. Parece que hay que tocar las DOS AL MISMO TIEMPO. (Necesitás un amigo en tu sala.)'); return; }
      const otro = cual === 'A' ? 'B' : 'A', ahora = Date.now();
      (MP.misToques = MP.misToques || {})[md.id + ':' + cual] = ahora;
      mpEnviar({ tipo: 'palanca', mision: md.id, cual });
      const p = (MP.palancas || {})[md.id + ':' + otro];
      if (p && ahora - p.t < VENTANA_DOS) { await exitoDos(md); return; }
      await decir('¡La estatua brilla! ¡Rápido! Tu amigo tiene que tocar la OTRA estatua en menos de 10 segundos.');
    } });
  }
}

// ---------- TORNEO (el dueño de la sala lo maneja) ----------
function mezclar(a) { for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; }
function nombreDeId(id) { return id === MP.id ? miNombre() : (MP.jugadores[id] ? MP.jugadores[id].nombre : (MP.torneoNombres || {})[id] || '???'); }
async function menuTorneo() {
  if (MP.rol !== 'dueno') {
    await decir(MP.torneoInfo || 'Los torneos los arma el DUEÑO de la sala. ¡Pedile que arme uno!');
    return;
  }
  if (MP.torneo && !MP.torneo.fin) { await decir(`Hay un torneo en marcha (ronda ${MP.torneo.ronda}). ¡Esperá que termine!`); return; }
  if (cuantosEnSala() < 2) { await decir('Para un torneo hacen falta al menos 2 jugadores.'); return; }
  if (!await siNo(`¿Armás un TORNEO con los ${cuantosEnSala()} jugadores de la sala? El campeón se lleva la COPA CRIOLLA.`)) return;
  const ids = mezclar([MP.id, ...Object.keys(MP.jugadores)]);
  MP.torneo = { ronda: 0, vivos: ids, nombres: Object.fromEntries(ids.map(id => [id, nombreDeId(id)])) };
  await rondaTorneo();
}
async function rondaTorneo() {
  const t = MP.torneo;
  t.vivos = t.vivos.filter(id => id === MP.id || MP.jugadores[id]); // los que se fueron de la sala quedan afuera
  if (t.vivos.length === 1) {
    t.fin = true;
    const msg = { tipo: 'torneo', campeon: t.vivos[0], nombres: t.nombres };
    mpEnviar(msg); await procesarTorneo(msg);
    return;
  }
  t.ronda++;
  const cruces = [], libres = [];
  const v = [...t.vivos];
  while (v.length >= 2) cruces.push([v.shift(), v.shift()]);
  if (v.length) libres.push(v[0]);
  t.cruces = cruces; t.libres = libres; t.ganadores = [];
  const msg = { tipo: 'torneo', ronda: t.ronda, cruces, libres, nombres: t.nombres };
  mpEnviar(msg);
  await procesarTorneo(msg);
}
// Cada jugador ve su cruce; el de id menor desafía al otro
async function procesarTorneo(ev) {
  MP.torneoNombres = ev.nombres;
  const n = id => ev.nombres[id] || nombreDeId(id);
  if (ev.campeon) {
    MP.torneoInfo = `El último TORNEO lo ganó ${n(ev.campeon)}.`;
    await decir(`🏆 ¡TERMINÓ EL TORNEO! ¡El campeón es ${n(ev.campeon)}!`);
    if (ev.campeon === MP.id) {
      await decir('¡¡FELIPE ES EL CAMPEÓN DEL TORNEO!! ¡Recibe la COPA CRIOLLA!');
      S.flags.copas = (S.flags.copas || 0) + 1;
      darObj('copaCriolla'); S.plata = (S.plata || 0) + 5000;
      await recibirObj('boleadoraMaestra');
      await decir(`¡Y ${plataTxt(5000)} de premio! Ya ganaste ${S.flags.copas} ${S.flags.copas > 1 ? 'torneos' : 'torneo'}.`);
      guardar();
    }
    return;
  }
  const cruces = ev.cruces.map(([a, b]) => `${n(a)} vs ${n(b)}`).join(' · ');
  MP.torneoInfo = `TORNEO, ronda ${ev.ronda}: ${cruces}${ev.libres.length ? ` · pasa directo: ${n(ev.libres[0])}` : ''}`;
  await decir(`¡TORNEO! RONDA ${ev.ronda}: ${cruces}.`);
  if (ev.libres.includes(MP.id)) { await decir('¡Te toca pasar directo a la siguiente ronda! Esperá a los demás.'); return; }
  const mio = ev.cruces.find(c => c.includes(MP.id));
  if (!mio) { await decir('Quedaste afuera del torneo. ¡Hacé fuerza por tus amigos!'); return; }
  const rival = mio[0] === MP.id ? mio[1] : mio[0];
  if (MP.id < rival) await torneoRetar(rival, n(rival));
  else await decir(`Tu rival es ${n(rival)}. ¡Prepará a tu equipo, ya te desafía!`);
}
async function torneoRetar(rivalId, nombre) {
  if (!S.equipo.some(m => m.ps > 0)) { await decir('¡Tus criaturas no tienen energía! Perdés este cruce...'); torneoReportar('pierde', rivalId); return; }
  const semilla = Math.floor(Math.random() * 2 ** 31);
  mpEnviar({ tipo: 'reto', para: rivalId, equipo: copiaEquipo(), semilla, torneo: true });
  await decir(`¡TORNEO! Desafiaste a ${nombre}. Esperando...`, { mantener: true });
  const r = await mpEsperar(m => m.tipo === 'retoResp' && m.de === rivalId, 90, rivalId);
  ui.dialogo = null;
  if (!r || !r.ok) { await decir(`${nombre} no respondió. ¡Ganás el cruce!`); torneoReportar('gana', rivalId); return; }
  const res = await batallaPvP(r.equipo, nombre, semilla, rivalId);
  torneoReportar(res, rivalId);
}
// Cada uno avisa al dueño quién ganó su cruce (el dueño se anota solo)
function torneoReportar(res, rivalId) {
  const ganador = res === 'gana' ? MP.id : res === 'pierde' ? rivalId : (res === 'corte' ? MP.id : (Math.random() < 0.5 ? MP.id : rivalId));
  const msg = { tipo: 'torneoRes', ganador, cruce: [MP.id, rivalId].sort().join('|') };
  if (MP.rol === 'dueno') anotarTorneo(msg); else mpEnviar({ ...msg, para: MP.duenoId });
}
async function anotarTorneo(m) {
  const t = MP.torneo; if (!t || t.fin || !t.cruces) return;
  const cruce = t.cruces.find(c => [...c].sort().join('|') === m.cruce);
  if (!cruce || cruce.hecho) return; // el primer aviso vale
  cruce.hecho = true;
  t.ganadores.push(m.ganador);
  if (t.cruces.every(c => c.hecho)) { t.vivos = [...t.ganadores, ...t.libres]; await rondaTorneo(); }
}
OBJETOS.copaCriolla = { nombre: 'COPA CRIOLLA', precio: 0, desc: '¡La copa del campeón del TORNEO entre amigos! Brilla como el sol de la bandera.' };

// ---------- Eventos que llegan de los demás (se atienden con Felipe quieto) ----------
async function atenderMP2(ev) {
  if (ev.tipo === 'evento') { await avisarEvento(); return true; }
  if (ev.tipo === 'cambioInvita') { await recibirCambio(ev); return true; }
  if (ev.tipo === 'torneo') { await procesarTorneo(ev); return true; }
  if (ev.tipo === 'torneoRes') { if (MP.rol === 'dueno') await anotarTorneo(ev); return true; }
  if (ev.tipo === 'palanca') {
    const md = MISIONES_DOS.find(x => x.id === ev.mision); if (!md || S.flags['dos_' + md.id]) return true;
    const otro = ev.cual === 'A' ? 'B' : 'A', mio = (MP.misToques || {})[md.id + ':' + otro];
    if (mio && Date.now() - mio < VENTANA_DOS) await exitoDos(md);
    else if (S.mapa === md.mapa) await decir(`¡${ev.nombre} tocó una estatua y brilla! ¡Rápido, tocá la OTRA!`);
    return true;
  }
  return false;
}
