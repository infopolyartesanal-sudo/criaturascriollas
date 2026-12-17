'use strict';
// ================= MULTIJUGADOR =================
// Hasta 8 jugadores se juntan en una SALA: el dueño elige un SIGNO de 5 tipos y una CLAVE de 10 números.
// El otro pone el mismo signo y la misma clave, el dueño confirma y juegan juntos: se ven en el mapa
// y, si están cerca, pueden PELEAR desde el menú.
// La comunicación usa Supabase Realtime (canales "broadcast"): no se guarda nada en una base de datos.

const MP_URL = 'https://hxtpgqpejzxcqkvpdjkq.supabase.co';
const MP_CLAVE_PUBLICA = 'sb_publishable_UBUYjcmb_rwEslro5IgR_g_xHJsNefD';
const MP_SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js';
const TIPOS_LISTA = Object.keys(COLOR_TIPO);

const MAX_SALA = 8; // pedido de Felipe: salas de al menos 6 jugadores
const COLORES_MP = ['#e04040', '#3070e0', '#30a040', '#e0a020', '#a040c0', '#20b0b0', '#e060a0', '#806040'];

const MP = {
  id: Math.random().toString(36).slice(2, 10),
  cliente: null, canal: null, rol: null, // 'dueno' | 'invitado'
  signo: null, clave: null, duenoId: null,
  jugadores: {},     // los demás jugadores de la sala: id → { id, nombre, mapa, x, y, dir, ult, color, vx, vy }
  cola: [],          // mensajes recibidos (para las peleas)
  eventos: [],       // cosas para atender en el mundo (pedidos, retos, desconexiones)
  ultPos: '', ultEnvio: 0, ultLista: 0, reloj: null, duelo: null,
};
// Compatibilidad: "el amigo" es el jugador más cercano (para las peleas)
Object.defineProperty(MP, 'otro', { get() { return amigoMasCerca() || Object.values(MP.jugadores)[0] || null; } });
function mpActivo() { return !!MP.canal; }
function mpConAmigo() { return !!(MP.canal && Object.keys(MP.jugadores).length); }
function miNombre() { return S.flags.nombreJugador || 'FELIPE'; }
function cuantosEnSala() { return 1 + Object.keys(MP.jugadores).length; }

// ---------- Conexión ----------
// Si falla: o no hay internet (no carga ni la librería), o el servidor de las salas está dormido
// (Supabase pausa los proyectos gratis que no se usan por unos días) y hay que despertarlo.
function mensajeErrorSala(e, que) {
  if (!navigator.onLine || (e && e.message === 'sin internet')) return `No se pudo ${que}: parece que no hay internet. Revisá el wifi y probá de nuevo.`;
  return `No se pudo ${que}: el SERVIDOR de las salas no responde (puede estar "dormido"). Esperá un minuto y probá de nuevo. Si sigue igual, pedile a un grande que lo despierte.`;
}
// Cada vez que se abre el juego se le "toca la puerta" al servidor, así no se duerme mientras lo usan
function despertarServidor() {
  try { fetch(MP_URL + '/rest/v1/', { headers: { apikey: MP_CLAVE_PUBLICA } }).catch(() => {}); } catch (e) { /* nada */ }
}
setTimeout(despertarServidor, 3000);
function cargarSDK() {
  if (window.supabase && window.supabase.createClient) return Promise.resolve();
  return new Promise((ok, mal) => {
    const s = document.createElement('script');
    s.src = MP_SDK; s.onload = ok; s.onerror = () => mal(new Error('sin internet'));
    document.head.appendChild(s);
  });
}
async function mpConectar(signo, clave, rol) {
  await cargarSDK();
  if (!MP.cliente) MP.cliente = window.supabase.createClient(MP_URL, MP_CLAVE_PUBLICA, { realtime: { params: { eventsPerSecond: 25 } } });
  const nombreCanal = 'cc-' + signo.map(t => TIPOS_LISTA.indexOf(t)).join('.') + '-' + clave;
  const canal = MP.cliente.channel(nombreCanal, { config: { broadcast: { self: false, ack: false } } });
  canal.on('broadcast', { event: 'msg' }, ({ payload }) => mpRecibir(payload));
  const estado = await new Promise(res => {
    let listo = false;
    canal.subscribe(st => { if (!listo && (st === 'SUBSCRIBED' || st === 'CHANNEL_ERROR' || st === 'TIMED_OUT')) { listo = true; res(st); } });
    setTimeout(() => { if (!listo) { listo = true; res('TIMED_OUT'); } }, 12000);
  });
  if (estado !== 'SUBSCRIBED') { try { MP.cliente.removeChannel(canal); } catch (e) {} throw new Error('no se pudo conectar'); }
  Object.assign(MP, { canal, rol, signo, clave, jugadores: {}, cola: [], eventos: [], duenoId: rol === 'dueno' ? MP.id : null });
  if (!MP.reloj) MP.reloj = setInterval(mpLatido, 100);
}
function mpEnviar(datos) {
  if (!MP.canal) return;
  try { MP.canal.send({ type: 'broadcast', event: 'msg', payload: { ...datos, de: MP.id, nombre: miNombre() } }); } catch (e) { /* se reintenta solo */ }
}
function mpSalir(avisar = true) {
  if (avisar && MP.canal) mpEnviar({ tipo: 'chau' });
  if (MP.canal) { try { MP.cliente.removeChannel(MP.canal); } catch (e) {} }
  Object.assign(MP, { canal: null, rol: null, jugadores: {}, cola: [], eventos: [], signo: null, clave: null, duenoId: null });
}
function sumarJugador(id, nombre, color) {
  const j = MP.jugadores[id] || (MP.jugadores[id] = { id, nombre, ult: Date.now() });
  j.nombre = nombre || j.nombre; j.ult = Date.now();
  if (color !== undefined) j.color = color;
  if (j.color === undefined) j.color = Object.keys(MP.jugadores).length % COLORES_MP.length;
  return j;
}
function mandarLista() {
  if (MP.rol !== 'dueno') return;
  const miembros = [{ id: MP.id, nombre: miNombre(), color: 0 }, ...Object.values(MP.jugadores).map(j => ({ id: j.id, nombre: j.nombre, color: j.color }))];
  mpEnviar({ tipo: 'lista', miembros });
  MP.ultLista = Date.now();
}
// Mensajes que llegan
function mpRecibir(m) {
  if (!m || m.de === MP.id) return;
  if (m.para && m.para !== MP.id) return;
  const j = MP.jugadores[m.de];
  if (j) j.ult = Date.now();
  switch (m.tipo) {
    case 'pedido':
      if (MP.rol !== 'dueno') return;
      if (j) { mpEnviar({ tipo: 'respuesta', para: m.de, ok: true }); mandarLista(); return; }
      if (cuantosEnSala() >= MAX_SALA) { mpEnviar({ tipo: 'respuesta', para: m.de, ok: false, lleno: true }); return; }
      if (!MP.eventos.some(e => e.tipo === 'pedido' && e.de === m.de)) MP.eventos.push(m);
      return;
    case 'lista': // el dueño avisa quiénes están en la sala
      if (MP.rol !== 'invitado' || m.de !== MP.duenoId) return;
      const ids = new Set(m.miembros.map(x => x.id));
      for (const id of Object.keys(MP.jugadores)) if (!ids.has(id)) { const n = MP.jugadores[id].nombre; delete MP.jugadores[id]; MP.eventos.push({ tipo: 'seFue', nombre: n }); }
      for (const x of m.miembros) if (x.id !== MP.id) {
        const nuevo = !MP.jugadores[x.id];
        sumarJugador(x.id, x.nombre, x.color);
        if (nuevo && x.id !== MP.duenoId) MP.eventos.push({ tipo: 'llego', nombre: x.nombre });
      }
      return;
    case 'pos':
      if (!j && MP.rol === 'dueno') return; // todavía no lo dejaron entrar
      { const q = j || sumarJugador(m.de, m.nombre);
        if (q.mapa !== m.mapa) { q.vx = undefined; q.vy = undefined; }
        Object.assign(q, { mapa: m.mapa, x: m.x, y: m.y, dir: m.dir, vel: m.v || 2, bici: !!m.b, nombre: m.nombre, skin: m.s }); }
      return;
    case 'palanca': // misiones de a dos: se anota ENSEGUIDA cuándo tocó su estatua (js/multi2.js)
      if (j) { (MP.palancas = MP.palancas || {})[m.mision + ':' + m.cual] = { t: Date.now(), de: m.de }; MP.eventos.push(m); }
      return;
    case 'chat': // js/chat.js
      if (j) recibirChat(j, m);
      return;
    case 'evento': // EVENTO de un guardián gigante (js/multi2.js)
      if (j) { recibirEvento(m); MP.eventos.push(m); }
      return;
    case 'reto': case 'coopInvita': case 'cambioInvita': case 'torneo': case 'torneoRes':
      if (j) MP.eventos.push(m);
      return;
    case 'chau':
      if (j) { delete MP.jugadores[m.de]; MP.eventos.push({ tipo: 'seFue', nombre: m.nombre }); MP.cola.push(m); if (MP.rol === 'dueno') mandarLista(); }
      if (m.de === MP.duenoId) { MP.eventos.push({ tipo: 'cerro', nombre: m.nombre }); mpSalir(false); }
      return;
    default:
      MP.cola.push(m); // respuestas, aceptaciones y todo lo de las peleas
  }
}
// Cada 0,1 s: si Felipe empezó a caminar, avisar ENSEGUIDA adónde va (así los demás lo ven moverse
// al mismo tiempo, sin saltos). Cada 3 s se manda igual, para saber que seguimos conectados.
function mpLatido() {
  if (!MP.canal) return;
  const ahora = Date.now();
  if (MP.rol === 'dueno' && ahora - MP.ultLista > 5000 && cuantosEnSala() > 1) mandarLista();
  if (!cuantosEnSala() || cuantosEnSala() < 2) return;
  const tx = S.moviendo ? S.x + DX[S.dir] : S.x, ty = S.moviendo ? S.y + DY[S.dir] : S.y;
  const pos = `${S.mapa},${tx},${ty},${S.dir}`;
  if (pos !== MP.ultPos || ahora - MP.ultEnvio > 3000) {
    mpEnviar({ tipo: 'pos', mapa: S.mapa, x: tx, y: ty, dir: S.dir, v: S.bici ? 8 : held.b ? 4 : 2, b: S.bici ? 1 : 0, s: S.flags.skin || 'feli' });
    MP.ultPos = pos; MP.ultEnvio = ahora;
  }
  for (const j of Object.values(MP.jugadores)) {
    if (ahora - j.ult > 20000) {
      delete MP.jugadores[j.id];
      MP.eventos.push({ tipo: 'seFue', nombre: j.nombre, corte: true });
      if (MP.rol === 'dueno') mandarLista();
    }
  }
}
// Espera un mensaje que cumpla la condición (máx. `seg` segundos)
async function mpEsperar(cond, seg, deQuien) {
  const fin = Date.now() + seg * 1000;
  while (Date.now() < fin) {
    const i = MP.cola.findIndex(cond);
    if (i >= 0) return MP.cola.splice(i, 1)[0];
    if (MP.cola.some(m => m.tipo === 'chau' && (!deQuien || m.de === deQuien))) return null;
    if (deQuien && !MP.jugadores[deQuien]) return null;
    await new Promise(r => setTimeout(r, 30)); // reloj real: sigue andando aunque la pestaña esté de fondo
  }
  return null;
}

// ---------- Los otros jugadores en el mapa: se mueven suave, baldosa por baldosa ----------
function moverJugadoresMP() {
  for (const j of Object.values(MP.jugadores)) {
    if (j.mapa !== S.mapa || j.x === undefined) continue;
    const tx = j.x * T, ty = j.y * T;
    if (j.vx === undefined || Math.abs(tx - j.vx) + Math.abs(ty - j.vy) > T * 4) { j.vx = tx; j.vy = ty; continue; } // muy lejos: aparece
    const v = Math.max(j.vel || 2, (Math.abs(tx - j.vx) + Math.abs(ty - j.vy)) / 6);
    j.vx += Math.sign(tx - j.vx) * Math.min(v, Math.abs(tx - j.vx));
    j.vy += Math.sign(ty - j.vy) * Math.min(v, Math.abs(ty - j.vy));
    j.anda = j.vx !== tx || j.vy !== ty;
    if (j.anda) j.paso = (j.paso || 0) + 1;
  }
}
function entesMP() {
  if (!mpConAmigo()) return [];
  moverJugadoresMP();
  return Object.values(MP.jugadores).filter(j => j.mapa === S.mapa && j.vx !== undefined).map(j => ({
    y: j.vy, x: j.vx, pal: palJugador(j), dir: j.dir || 0, f: j.anda && !j.bici ? 1 + ((j.paso >> 3) % 2) : 0, tx: j.x, ty: j.y, mp: j,
  }));
}
const _palMP = {};
const FELI_PAL_BASE = { ...PAL.felipe };
function palJugador(j) {
  const c = COLORES_MP[j.color % COLORES_MP.length];
  // Cada amigo se ve con el personaje que eligió (js/inicio.js); el de FELI usa el color de la sala
  if (j.skin && j.skin !== 'feli' && typeof skinPorId === 'function') { const k = 'skin_' + j.skin; return _palMP[k] || (_palMP[k] = { ...skinPorId(j.skin).pal, id: 'amigo_' + j.skin }); }
  return _palMP[c] || (_palMP[c] = { ...FELI_PAL_BASE, id: 'amigo' + c.slice(1), gorra: c, remera: c, raya: '#ffffff' });
}
function hayJugadorEn(x, y) { return Object.values(MP.jugadores).some(j => j.mapa === S.mapa && j.x === x && j.y === y); }

// ---------- Lo que pasa en el mundo (se atiende cuando Felipe está quieto) ----------
async function atenderMP() {
  const ev = MP.eventos.shift();
  if (!ev) return;
  if (ev.tipo === 'pedido') {
    if (cuantosEnSala() >= MAX_SALA) { mpEnviar({ tipo: 'respuesta', para: ev.de, ok: false, lleno: true }); return; }
    const si = await siNo(`${ev.nombre} quiere entrar a tu sala (son ${cuantosEnSala()}). ¿Lo dejás entrar?`);
    mpEnviar({ tipo: 'respuesta', para: ev.de, ok: si });
    if (si) {
      sumarJugador(ev.de, ev.nombre, (Math.max(0, ...Object.values(MP.jugadores).map(j => j.color || 0)) + 1) % COLORES_MP.length);
      MP.ultPos = '';
      mandarLista();
      await decir(`¡${ev.nombre} entró a tu sala! Ya son ${cuantosEnSala()} jugadores.`);
    }
  } else if (ev.tipo === 'llego') {
    MP.ultPos = '';
    await decir(`¡${ev.nombre} entró a la sala!`);
  } else if (ev.tipo === 'reto') {
    if (!S.equipo.some(m => m.ps > 0)) { mpEnviar({ tipo: 'retoResp', para: ev.de, ok: false }); await decir(`${ev.nombre} te desafió, pero tus criaturas no tienen energía.`); return; }
    const si = ev.torneo ? true : await siNo(`¡${ev.nombre} te desafía a un duelo! ¿Aceptás?`);
    if (ev.torneo) await decir(`¡TORNEO! ${ev.nombre} te desafía. ¡A pelear!`);
    mpEnviar({ tipo: 'retoResp', para: ev.de, ok: si, equipo: copiaEquipo() });
    if (si) { const res = await batallaPvP(ev.equipo, ev.nombre, ev.semilla, ev.de); if (ev.torneo) torneoReportar(res, ev.de); }
  } else if (ev.tipo === 'coopInvita') {
    await aceptarCoop(ev);
  } else if (typeof atenderMP2 === 'function' && await atenderMP2(ev)) { // intercambios, torneos y misiones de a dos (js/multi2.js)
  } else if (ev.tipo === 'seFue') {
    await decir(ev.corte ? `Se cortó la conexión con ${ev.nombre}.` : `${ev.nombre} se fue de la sala.`);
  } else if (ev.tipo === 'cerro') {
    await decir(`${ev.nombre} cerró la sala. ¡Hasta la próxima!`);
  }
}
function copiaEquipo() { return S.equipo.map(m => { const c = JSON.parse(JSON.stringify(m)); delete c.et; for (const k of Object.keys(c)) if (k[0] === '_') delete c[k]; return c; }); }
function amigoMasCerca(dist = 3) {
  let mejor = null, d0 = 1e9;
  for (const j of Object.values(MP.jugadores)) {
    if (j.mapa !== S.mapa || j.x === undefined) continue;
    const d = Math.abs(j.x - S.x) + Math.abs(j.y - S.y);
    if (d <= dist && d < d0) { d0 = d; mejor = j; }
  }
  return mejor;
}
function amigoCerca() { return !!amigoMasCerca(); }

// ---------- Menú MULTIJUGADOR ----------
async function menuMultijugador() {
  if (!mpActivo()) {
    const r = await elegir(['CREAR SALA', 'UNIRSE A SALA', 'VOLVER'], { x: 116, y: 30, w: 120 });
    if (r === 0) await crearSala();
    else if (r === 1) await unirseSala();
    return;
  }
  const otros = Object.values(MP.jugadores).map(j => j.nombre);
  const estado = otros.length ? `En la sala (${cuantosEnSala()}/${MAX_SALA}): ${otros.join(', ')}.` : 'Tu sala está abierta. Esperando amigos...';
  await decir(`${estado} SIGNO: ${MP.signo.map(nombreTipo).join(' ')} · CLAVE: ${MP.clave}`, { mantener: true });
  if (typeof textoEvento === 'function' && textoEvento()) await decir(textoEvento());
  const ops = [...(typeof eventoActivo === 'function' && eventoActivo() ? ['IR AL EVENTO'] : []), ...(amigoCerca() ? ['INTERCAMBIAR'] : []), ...(otros.length ? ['IR CON UN AMIGO'] : []), ...(otros.length ? ['TORNEO'] : []), 'SEGUIR', 'SALIR DE LA SALA'];
  const op = ops[await elegir(ops, { x: 116, y: 40, w: 120 })];
  ui.dialogo = null;
  if (op === 'SALIR DE LA SALA') { mpSalir(); await decir('Saliste de la sala.'); }
  else if (op === 'INTERCAMBIAR') await intercambiar();
  else if (op === 'IR AL EVENTO') await irAlEvento();
  else if (op === 'IR CON UN AMIGO') await irConAmigo();
  else if (op === 'TORNEO') await menuTorneo();
}
async function pedirNombre() {
  if (S.flags.nombreJugador) return true;
  const n = await escribirTexto('Tu nombre de jugador:', 'FELIPE', 10);
  if (n === null) return false;
  S.flags.nombreJugador = n || 'FELIPE';
  return true;
}
async function crearSala() {
  if (!(await pedirNombre())) return;
  await decir('Elegí el SIGNO de tu sala: 5 tipos, en el orden que quieras.');
  const signo = await elegirSigno();
  if (!signo) return;
  await decir('Ahora inventá una CLAVE de 10 números.');
  const clave = await escribirClave();
  if (!clave) return;
  await decir('Abriendo la sala...', { mantener: true });
  try { await mpConectar(signo, clave, 'dueno'); }
  catch (e) { ui.dialogo = null; await decir(mensajeErrorSala(e, 'abrir la sala')); return; }
  ui.dialogo = null;
  await decir(`¡Sala abierta! Pasales a tus amigos el SIGNO: ${signo.map(nombreTipo).join(' ')} y la CLAVE: ${clave}.`);
  await decir(`Pueden entrar hasta ${MAX_SALA} jugadores. Cuando alguien quiera entrar, te vamos a preguntar si lo dejás.`);
}
async function unirseSala() {
  if (!(await pedirNombre())) return;
  await decir('Poné el SIGNO de la sala de tu amigo (los 5 tipos, en orden).');
  const signo = await elegirSigno();
  if (!signo) return;
  await decir('Ahora la CLAVE de 10 números.');
  const clave = await escribirClave();
  if (!clave) return;
  await decir('Conectando...', { mantener: true });
  try { await mpConectar(signo, clave, 'invitado'); }
  catch (e) { ui.dialogo = null; await decir(mensajeErrorSala(e, 'conectar')); return; }
  await decir('Esperando que el dueño de la sala te deje entrar...', { mantener: true });
  let resp = null;
  for (let i = 0; i < 20 && !resp; i++) { // ~60 segundos, repitiendo el pedido
    mpEnviar({ tipo: 'pedido' });
    resp = await mpEsperar(m => m.tipo === 'respuesta', 3);
  }
  ui.dialogo = null;
  if (!resp) { mpSalir(false); await decir('Nadie respondió. Revisá el SIGNO y la CLAVE, y que tu amigo tenga la sala abierta.'); return; }
  if (!resp.ok) { mpSalir(false); await decir(resp.lleno ? `Esa sala ya está llena (${MAX_SALA} jugadores).` : `${resp.nombre} no te dejó entrar.`); return; }
  MP.duenoId = resp.de;
  sumarJugador(resp.de, resp.nombre, 0);
  MP.ultPos = '';
  await decir(`¡Entraste a la sala de ${resp.nombre}! Si están cerca, pueden PELEAR desde el MENÚ, o pelear JUNTOS contra los clanes.`);
}
async function retarAmigo() {
  const j = amigoMasCerca();
  if (!j) { await decir('No hay nadie cerca para pelear.'); return; }
  if (!S.equipo.some(m => m.ps > 0)) { await decir('Tus criaturas no tienen energía para pelear.'); return; }
  const semilla = Math.floor(Math.random() * 2 ** 31);
  mpEnviar({ tipo: 'reto', para: j.id, equipo: copiaEquipo(), semilla });
  await decir(`Desafiaste a ${j.nombre}. Esperando su respuesta...`, { mantener: true });
  const r = await mpEsperar(m => m.tipo === 'retoResp' && m.de === j.id, 40, j.id);
  ui.dialogo = null;
  if (!r) { await decir(`${j.nombre} no respondió.`); return; }
  if (!r.ok) { await decir(`${r.nombre} no quiso pelear ahora.`); return; }
  await batallaPvP(r.equipo, r.nombre, semilla, j.id);
}

// ---------- Elegir SIGNO (5 tipos) y CLAVE (10 números) ----------
async function elegirSigno() {
  const st = { modo: 'signo', sel: [], idx: 0 };
  ui.selector = st;
  while (true) {
    await esperar(1);
    const n = TIPOS_LISTA.length + 2; // + BORRAR + LISTO
    if (pressed.right) st.idx = (st.idx + 1) % n;
    if (pressed.left) st.idx = (st.idx - 1 + n) % n;
    if (pressed.down) st.idx = Math.min(n - 1, st.idx + 3);
    if (pressed.up) st.idx = Math.max(0, st.idx - 3);
    if (pressed.b) { if (st.sel.length) st.sel.pop(); else { ui.selector = null; return null; } }
    if (pressed.a) {
      if (st.idx < TIPOS_LISTA.length) { if (st.sel.length < 5) st.sel.push(TIPOS_LISTA[st.idx]); if (st.sel.length === 5) st.idx = n - 1; }
      else if (st.idx === TIPOS_LISTA.length) st.sel.pop();
      else if (st.sel.length === 5) { ui.selector = null; return st.sel; }
    }
  }
}
async function escribirClave() {
  const st = { modo: 'clave', txt: '', idx: 0 };
  ui.selector = st;
  const teclas = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'BORRAR', 'LISTO'];
  while (true) {
    await esperar(1);
    if (pressed.right) st.idx = (st.idx + 1) % 12;
    if (pressed.left) st.idx = (st.idx + 11) % 12;
    if (pressed.down) st.idx = Math.min(11, st.idx + 4);
    if (pressed.up) st.idx = Math.max(0, st.idx - 4);
    if (pressed.b) { if (st.txt) st.txt = st.txt.slice(0, -1); else { ui.selector = null; return null; } }
    if (pressed.a) {
      const k = teclas[st.idx];
      if (k === 'BORRAR') st.txt = st.txt.slice(0, -1);
      else if (k === 'LISTO') { if (st.txt.length === 10) { ui.selector = null; return st.txt; } }
      else if (st.txt.length < 10) { st.txt += k; if (st.txt.length === 10) st.idx = 11; }
    }
  }
}
function dibujarSelector() {
  const st = ui.selector;
  sc.fillStyle = '#5a4a8a'; sc.fillRect(0, 0, W, H);
  sc.fillStyle = '#6a5a9a'; for (let i = 0; i < W; i += 16) sc.fillRect(i, 0, 8, H);
  if (st.modo === 'signo') {
    caja(4, 4, 232, 30, 'info');
    txt('SIGNO DE LA SALA (5 TIPOS)', 120, 8, { t: 6, al: 'center' });
    for (let i = 0; i < 5; i++) {
      const x = 10 + i * 45, t = st.sel[i];
      if (t) { sc.fillStyle = COLOR_TIPO[t]; rectRed(sc, x, 18, 42, 12, 2); sc.fill(); txt(nombreTipo(t).slice(0, 7), x + 21, 21, { t: 5, c: '#fff', sombra: tono(COLOR_TIPO[t], 0.6), al: 'center' }); }
      else { sc.strokeStyle = '#a0a0a0'; sc.strokeRect(x + 0.5, 18.5, 41, 11); }
    }
    caja(4, 38, 232, 118, 'normal');
    TIPOS_LISTA.forEach((t, i) => {
      const x = 14 + (i % 3) * 74, y = 44 + Math.floor(i / 3) * 14;
      insigniaTipo(t, x + 6, y);
      if (i === st.idx) flecha(x - 2, y + 2, '#383838');
    });
    const ex = [['BORRAR', 18], ['LISTO', 18 + 74 * 2]];
    ex.forEach(([k, x], j) => {
      const i = TIPOS_LISTA.length + j, y = 44 + 6 * 14 + 2;
      sc.fillStyle = i === st.idx ? '#f8d030' : '#e8e8f0'; sc.fillRect(x, y, 56, 12);
      txt(k, x + 28, y + 3, { t: 5, al: 'center', sombra: null, c: k === 'LISTO' && st.sel.length < 5 ? '#a0a0a0' : '#383838' });
    });
    txt('A: elegir  B: borrar', 120, 146, { t: 5, al: 'center', sombra: null, c: '#606060' });
  } else {
    caja(4, 4, 232, 40, 'info');
    txt('CLAVE DE LA SALA (10 NÚMEROS)', 120, 9, { t: 6, al: 'center' });
    for (let i = 0; i < 10; i++) {
      const x = 22 + i * 20;
      sc.fillStyle = '#ffffff'; sc.fillRect(x, 22, 16, 16);
      txt(st.txt[i] || '', x + 8, 26, { t: 8, al: 'center' });
    }
    caja(4, 48, 232, 108, 'normal');
    const teclas = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'BORRAR', 'LISTO'];
    teclas.forEach((k, i) => {
      const x = 22 + (i % 4) * 52, y = 58 + Math.floor(i / 4) * 26;
      sc.fillStyle = i === st.idx ? '#f8d030' : '#e8e8f0'; sc.fillRect(x, y, 44, 20);
      txt(k, x + 22, y + (k.length > 1 ? 7 : 5), { t: k.length > 1 ? 5 : 8, al: 'center', sombra: null, c: k === 'LISTO' && st.txt.length < 10 ? '#a0a0a0' : '#383838' });
    });
    txt('A: escribir  B: borrar', 120, 142, { t: 5, al: 'center', sombra: null, c: '#606060' });
  }
}
// Cartelito arriba a la derecha cuando hay una sala
function dibujarEstadoMP() {
  if (!mpActivo() || S.escena !== 'mundo') return;
  const n = cuantosEnSala();
  const t = n > 1 ? `SALA: ${n} JUGADORES` : 'SALA ABIERTA';
  // nombres arriba de los otros jugadores
  if (ui._cam || ui._proy) for (const j of Object.values(MP.jugadores)) {
    if (j.mapa !== S.mapa || j.vx === undefined) continue;
    let x, y;
    if (ui._proy) { const q = ui._proy(j.vx + 8, j.vy + 14); if (!q) continue; x = Math.round(q.x); y = Math.round(q.y - 30 * q.s); }
    else { x = Math.round(j.vx - ui._cam.x + 8); y = Math.round(j.vy - ui._cam.y - 18); }
    if (x < -20 || x > W + 20 || y < -8 || y > H) continue;
    const w = j.nombre.length * 5 + 6;
    sc.fillStyle = 'rgba(20,20,40,0.65)'; sc.fillRect(x - w / 2, y, w, 8);
    txt(j.nombre, x, y + 1, { t: 5, al: 'center', c: COLORES_MP[j.color % COLORES_MP.length] === '#806040' ? '#f8d8a0' : '#ffffff', sombra: null });
    dibujarGloboChat(j, x, y);
  }
  const w = t.length * 5 + 10;
  sc.fillStyle = 'rgba(30,20,60,0.7)'; sc.fillRect(W - w - 2, 2, w, 10);
  txt(t, W - 7, 4, { t: 5, al: 'right', c: '#f8d030', sombra: null });
}

// ---------- PELEA ENTRE JUGADORES ----------
// Los dos juegan la misma pelea a la vez: cada uno elige su acción, se la manda al otro y los dos
// resuelven el turno con la misma "semilla" de azar. Al final de cada turno el dueño de la sala manda
// cómo quedó todo y el invitado lo copia, así nunca se desincronizan.
function semillaAzar(a) {
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
async function batallaPvP(equipoRival, nombreRival, semilla, rivalId) {
  MP.duelo = rivalId;
  const original = S.equipo;
  S.equipo = copiaEquipo().map(m => { curarCriatura(m); return m; });
  const rivales = equipoRival.map(m => { curarCriatura(m); delete m.et; return m; });
  const soyDueno = MP.id < rivalId; // de los dos, el de id menor es el que manda el estado (igual en las dos pantallas)
  const pal = MP.jugadores[rivalId] ? palJugador(MP.jugadores[rivalId]) : { ...PAL.felipe, id: 'amigo', gorra: '#e04040', remera: '#e04040' };
  const escenaPrevia = S.escena;
  MP.cola = MP.cola.filter(m => m.tipo === 'chau');
  await transicionBatalla();
  bt = {
    tipo: 'entrenador', pvp: true, ent: { nombre: nombreRival, pal }, equipoRival: rivales,
    rival: null, yo: null, rivalVis: false, yoVis: false, entVis: true,
    rDX: 0, rDY: 0, yDX: 0, yDY: 0, parp: { r: 0, y: 0 }, ps: { r: 0, y: 0 },
    menu: null, idxMenu: 0, idxMov: 0, bola: null, blanco: { r: 0, y: 0 }, rng: semillaAzar(semilla),
  };
  S.escena = 'batalla';
  // Primero siempre actúa el lado del dueño de la sala (en las dos pantallas igual)
  const enOrden = lista => lista.sort((a, c) => ((a[0] === 'yo') === soyDueno ? -1 : 1) - ((c[0] === 'yo') === soyDueno ? -1 : 1));
  const sacar = async ([lado, i]) => lado === 'yo' ? sacarPropio(S.equipo[i]) : sacarRival(rivales[i]);
  bt.entDX = 120;
  await fundido(0, 14);
  for (let i = 0; i < 20; i++) { bt.entDX = 120 * (1 - (i + 1) / 20); await esperar(1); }
  await decir(`¡Duelo contra ${nombreRival}!`);
  for (let i = 0; i < 12; i++) { bt.entDX = i * 10; await esperar(1); }
  bt.entVis = false;
  for (const e of enOrden([['yo', S.equipo.findIndex(m => m.ps > 0)], ['rival', rivales.findIndex(m => m.ps > 0)]])) await sacar(e);
  for (const m of enOrden([['yo', bt.yo], ['rival', bt.rival]]).map(e => e[1])) if (!m.et.entro) await alEntrar(m);

  let resultado = null, turno = 0;
  const corte = async () => { ui.dialogo = null; await decir(`Se cortó la conexión con ${nombreRival}.`); return 'corte'; };
  turnos:
  while (true) {
    turno++;
    let acc;
    while (true) {
      acc = await accionJugador();
      if (acc.t === 'obj') { await decir('En los duelos entre amigos no se usan objetos.'); continue; }
      if (acc.t === 'huir') { if (await siNo('¿Te rendís?')) { acc = { t: 'rendir' }; break; } continue; }
      break;
    }
    const mia = acc.t === 'mov' ? { t: 'mov', i: bt.yo.movs.indexOf(acc.mv) } : acc.t === 'cambio' ? { t: 'cambio', i: acc.idx } : { t: 'rendir' };
    mpEnviar({ tipo: 'accion', para: rivalId, turno, ...mia });
    await decir(`Esperando a ${nombreRival}...`, { mantener: true });
    const suya = await mpEsperar(m => m.tipo === 'accion' && m.turno === turno && m.de === rivalId, 180, rivalId);
    ui.dialogo = null;
    if (!suya) { resultado = await corte(); break; }
    if (mia.t === 'rendir') { await decir('Te rendiste.'); resultado = 'pierde'; break; }
    if (suya.t === 'rendir') { await decir(`¡${nombreRival} se rindió!`); resultado = 'gana'; break; }
    // Cambios de criatura (antes que los ataques)
    const cambios = [];
    if (mia.t === 'cambio') cambios.push(['yo', mia.i]);
    if (suya.t === 'cambio') cambios.push(['rival', suya.i]);
    for (const [lado, i] of enOrden(cambios)) {
      if (lado === 'yo') { await decir(`¡Volvé, ${nombreDe(bt.yo)}!`, { auto: 40 }); await retirarPropio(); await sacarPropio(S.equipo[i]); }
      else { await decir(`¡${nombreRival} hace volver a ${nombreVis(bt.rival)}!`, { auto: 40 }); bt.rivalVis = false; await sacarRival(rivales[i]); }
    }
    // Ataques
    const orden = [];
    if (mia.t === 'mov') orden.push({ q: 'yo', mv: acc.mv });
    if (suya.t === 'mov') orden.push({ q: 'rival', mv: suya.i >= 0 ? bt.rival.movs[suya.i] : { id: 'forcejeo', pp: 1 } });
    if (orden.length === 2) {
      const pm = prioridad(bt.yo, orden[0].mv), pr = prioridad(bt.rival, orden[1].mv);
      const vy = velocidad(bt.yo), vr = velocidad(bt.rival);
      let primeroYo;
      if (pm !== pr) primeroYo = pm > pr;
      else if (vy !== vr) primeroYo = vy > vr;
      else { const primeroDueno = azar() < 0.5; primeroYo = soyDueno ? primeroDueno : !primeroDueno; }
      if (!primeroYo) orden.reverse();
    }
    for (const o of orden) {
      const at = o.q === 'yo' ? bt.yo : bt.rival, de = o.q === 'yo' ? bt.rival : bt.yo;
      if (at.ps <= 0 || de.ps <= 0) continue;
      await ejecutarMov(at, de, o.mv, o.q);
      if (de.ps <= 0) break;
    }
    await finDeTurno();
    if (!(await sincronizarPvP(turno, rivales, soyDueno, rivalId))) { resultado = await corte(); break; }
    // Criaturas debilitadas
    const caeRival = bt.rival.ps <= 0, caeYo = bt.yo.ps <= 0;
    if (caeRival) await debilitar('r');
    if (caeYo) await debilitar('y');
    const meQuedan = S.equipo.some(m => m.ps > 0), leQuedan = rivales.some(m => m.ps > 0);
    if (!meQuedan || !leQuedan) { resultado = meQuedan ? 'gana' : leQuedan ? 'pierde' : 'empate'; break; }
    const entradas = [];
    if (caeYo) {
      await decir('¿Qué criatura vas a mandar?', { auto: 30 });
      let idx = -1;
      while (idx < 0 || S.equipo[idx].ps <= 0) {
        idx = await pantallaEquipo({ forzado: true, msg: 'Elegí quién sigue peleando.' });
        if (S.equipo[idx].ps <= 0) { await decir('¡Esa criatura no tiene energía!'); idx = -1; }
      }
      mpEnviar({ tipo: 'reemplazo', para: rivalId, turno, i: idx });
      entradas.push(['yo', idx]);
    }
    if (caeRival) {
      await decir(`${nombreRival} está eligiendo quién sigue...`, { mantener: true });
      const r = await mpEsperar(m => m.tipo === 'reemplazo' && m.turno === turno && m.de === rivalId, 120, rivalId);
      ui.dialogo = null;
      if (!r) { resultado = await corte(); break turnos; }
      entradas.push(['rival', r.i]);
    }
    for (const e of enOrden(entradas)) await sacar(e);
  }

  if (resultado === 'gana') { bt.entVis = true; bt.entDX = 0; bt.rivalVis = false; await decir(`¡Le ganaste a ${nombreRival}!`); }
  else if (resultado === 'pierde') await decir(`¡${nombreRival} ganó el duelo! La próxima va a ser tuya.`);
  else if (resultado === 'empate') await decir('¡Empate! Las dos criaturas cayeron al mismo tiempo.');
  await fundido(1, 14);
  S.equipo = original; // las peleas entre amigos no gastan energía ni dan experiencia
  MP.duelo = null;
  bt = null;
  ui.dialogo = null;
  S.escena = escenaPrevia === 'batalla' ? 'mundo' : escenaPrevia;
  await fundido(0, 14);
  return resultado;
}
// El dueño manda cómo quedó el turno y el invitado lo copia
async function sincronizarPvP(turno, rivales, soyDueno, rivalId) {
  const foto = (eq, act) => ({ ps: eq.map(m => m.ps), act: eq.indexOf(act), et: { ...act.et } });
  if (soyDueno) {
    mpEnviar({ tipo: 'estado', para: rivalId, turno, d: foto(S.equipo, bt.yo), i: foto(rivales, bt.rival), cl: estadoClimas() });
    return true;
  }
  const e = await mpEsperar(m => m.tipo === 'estado' && m.turno === turno && m.de === rivalId, 60, rivalId);
  if (!e) return false;
  const aplicar = (eq, f, lado) => {
    f.ps.forEach((ps, i) => { if (eq[i]) eq[i].ps = ps; });
    const act = eq[f.act];
    if (act) { if (lado === 'y') bt.yo = act; else bt.rival = act; act.et = { ...f.et }; bt.ps[lado] = act.ps; }
  };
  aplicar(S.equipo, e.i, 'y');
  aplicar(rivales, e.d, 'r');
  if (e.cl) Object.assign(bt, e.cl);
  return true;
}

// =====================================================================================
// ===== COMBATE EN EQUIPO CONTRA LOS CLANES (pedido de Felipe, 04/12/2026) =====
// Si un amigo de la sala está cerca cuando un clan te corta el paso, pueden pelear JUNTOS:
// un COMBATE DOBLE, una criatura de cada uno, contra el RECLUTA y el JEFE a la vez.
// Los dos juegan la misma pelea: cada uno elige el ataque de SU criatura y se lo manda al otro.
// El que invitó manda cómo quedó todo al final de cada turno (así nunca se desincronizan).
// =====================================================================================
function equipoClan(o) { return [...o.recluta, ...o.jefe].map(([id, l]) => crearCriatura(id, l)); }
function limpiarCopia(eq) { return eq.map(m => { delete m.et; for (const k of Object.keys(m)) if (k[0] === '_') delete m[k]; return m; }); }

async function invitarCoop(j, o) {
  const c = o.clan ? CLANES[o.clan] : { nombre: o.nombre };
  const semilla = Math.floor(Math.random() * 2 ** 31);
  const rivales = o.rivales ? o.rivales() : equipoClan(o);
  mpEnviar({ tipo: 'coopInvita', para: j.id, clave: o.clave || o.clan + o.vez, equipo: copiaEquipo(), rivales: JSON.parse(JSON.stringify(rivales)), semilla });
  await decir(`Le pediste ayuda a ${j.nombre} contra el ${c.nombre}. Esperando...`, { mantener: true });
  const r = await mpEsperar(m => m.tipo === 'coopResp' && m.de === j.id, 40, j.id);
  ui.dialogo = null;
  if (!r || !r.ok) { await decir(r ? `${j.nombre} no puede ayudarte ahora.` : `${j.nombre} no respondió.`); return null; }
  return await batallaCoop(o, j.id, r.equipo, j.nombre, semilla, true, rivales);
}
async function aceptarCoop(ev) {
  const o = (typeof GUARDIANES !== 'undefined' && GUARDIANES.find(g => g.clave === ev.clave)) || ENCUENTROS_CLANES.find(e => e.clan + e.vez === ev.clave);
  if (!o) return;
  const c = o.clan ? CLANES[o.clan] : { nombre: o.nombre };
  if (!S.equipo.some(m => m.ps > 0)) { mpEnviar({ tipo: 'coopResp', para: ev.de, ok: false }); await decir(`${ev.nombre} te pidió ayuda contra el ${c.nombre}, pero tus criaturas no tienen energía.`); return; }
  const si = await siNo(`¡${ev.nombre} te pide ayuda contra el ${c.nombre}! ¿Pelean juntos?`);
  mpEnviar({ tipo: 'coopResp', para: ev.de, ok: si, equipo: copiaEquipo() });
  if (si) await batallaCoop(o, ev.de, ev.equipo, ev.nombre, ev.semilla, false, limpiarCopia(ev.rivales));
}

async function batallaCoop(o, amigoId, equipoAmigo, nombreAmigo, semilla, soyDueno, rivales) {
  const c = o.clan ? CLANES[o.clan] : { nombre: o.nombre, palJefe: null };
  const aliados = limpiarCopia(equipoAmigo);
  const coop = {
    aliados, soyDueno, nombreAmigo, rng: semillaAzar(semilla), equipoRival: rivales, miRemp: -1,
    // Cada turno: mando lo que hace mi criatura y espero lo que hace la de mi amigo
    async intercambiar(acciones) {
      const t = bt.turno, a = acciones[0];
      const mia = a && a.t === 'mov' ? { t: 'mov', i: a.m.movs.indexOf(a.mv), obj: a.obj } : { t: 'nada' };
      mpEnviar({ tipo: 'coopAcc', para: amigoId, turno: t, acc: mia });
      await decir(`Esperando a ${nombreAmigo}...`, { mantener: true });
      const r = await mpEsperar(m => m.tipo === 'coopAcc' && m.turno === t && m.de === amigoId, 180, amigoId);
      ui.dialogo = null;
      if (!r) return 'corte';
      if (r.acc.t !== 'mov') return [];
      const m = bt.L.y.find(x => x && aliados.includes(x) && x.ps > 0 && !x._oculto);
      if (!m) return [];
      return [{ t: 'mov', m, lado: 'y', mv: r.acc.i >= 0 && m.movs[r.acc.i] ? m.movs[r.acc.i] : { id: 'forcejeo', pp: 1 }, obj: r.acc.obj || 0 }];
    },
    // Al final del turno: cada uno avisa a quién mandó si se le cayó la criatura, y el que invitó manda cómo quedó todo
    async sincronizar() {
      const t = bt.turno;
      mpEnviar({ tipo: 'coopRemp', para: amigoId, turno: t, idx: coop.miRemp });
      coop.miRemp = -1;
      const r = await mpEsperar(m => m.tipo === 'coopRemp' && m.turno === t && m.de === amigoId, 120, amigoId);
      if (r && r.idx >= 0 && aliados[r.idx]) {
        const i = bt.L.y.findIndex(x => x && aliados.includes(x));
        if (i >= 0 && (bt.L.y[i]._oculto || bt.L.y[i].ps <= 0)) {
          await entrarMulti('y', i, aliados[r.idx], `¡${nombreAmigo} manda a ${nombreVis(aliados[r.idx])}!`);
          await alEntrarMulti(aliados[r.idx]);
        }
      }
      const foto = eq => eq.map(m => m.ps);
      if (soyDueno) {
        mpEnviar({ tipo: 'coopEst', para: amigoId, turno: t, rivales: foto(bt.equipoRival), mios: foto(S.equipo), suyos: foto(aliados),
          cl: estadoClimas() });
      } else {
        const e = await mpEsperar(m => m.tipo === 'coopEst' && m.turno === t && m.de === amigoId, 60, amigoId);
        if (e) {
          const poner = (eq, ps) => ps.forEach((v, i) => { if (eq[i]) { eq[i].ps = v; eq[i]._psv = v; } });
          poner(bt.equipoRival, e.rivales); poner(aliados, e.mios); poner(S.equipo, e.suyos);
          if (e.cl) Object.assign(bt, e.cl);
          await revisarCaidos();
        }
      }
    },
  };
  MP.duelo = amigoId;
  const nombre = `${c.nombre}`;
  const r = await batalla({ entrenador: { nombre, pal: o.clan ? PAL[c.palJefe] : (o.pal || PAL.guarda), equipo: [] }, coop });
  MP.duelo = null;
  if (r === 'gana' && o.alGanar) { await o.alGanar(nombreAmigo); guardar(); }
  else if (r === 'pierde' && o.alGanar) await decir(`¡${o.nombre} fue demasiado fuerte! Curen a sus criaturas y vuelvan a intentarlo.`);
  else if (r === 'gana') {
    S.flags['ent_' + o.idR] = true; S.flags['ent_' + o.idJ] = true;
    const jefe = MAPAS[o.mapa].npcs.find(n => n.id === o.idJ);
    if (jefe && jefe._gana) await decir(jefe._gana);
    if (jefe && jefe._alGanar) await jefe._alGanar();
    await decir(`¡${nombreAmigo} y Felipe le ganaron juntos al ${c.nombre}!`);
    guardar();
  } else if (r === 'pierde') {
    await decir(`El ${c.nombre} fue demasiado fuerte esta vez... ¡Curen a sus criaturas y vuelvan a intentarlo!`);
  }
  return r;
}

// Cuando un clan corta el paso y hay un amigo de la sala cerca, se puede pelear en equipo
for (const o of ENCUENTROS_CLANES) {
  const d = o.disparador;
  if (!d) continue;
  const viejo = d.accion;
  d.accion = async () => {
    const j = mpConAmigo() ? amigoMasCerca(5) : null;
    if (j && !S.flags['ent_' + o.idR] && S.equipo.some(m => m.ps > 0)) {
      await decir(`¡Alto! ¡El ${CLANES[o.clan].nombre} les corta el paso!`);
      if (await siNo(`¿Pelean JUNTOS con ${j.nombre}? (combate doble: una criatura cada uno)`)) {
        const r = await invitarCoop(j, o);
        if (r) return;
      }
    }
    await viejo();
  };
}
