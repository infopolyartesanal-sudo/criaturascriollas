'use strict';
// =====================================================================================
// ===== ZORROVELO y AMULÉTRON: reglas de batalla (diseños de Felipe, 17/12/2026) =====
// =====================================================================================
// Todo lo que dura una pelea se guarda en m.et (lo crea nuevoEt al entrar):
//   et.disfraz   REALIDAD ALTERNATIVA: de quién está disfrazado { id, apodo, shiny, movs }
//   et.postura   AMULÉTRON: 'descanso' o 'ataque'      et.escudoMoneda  MONEDA ESCUDO de este turno
//   et.anulados  MALEFICIO: { movimiento: turnos }     et.sustituto     PS que le quedan al muñeco
//   et.toxico    TÓXICO: turnos que lleva (cada turno duele más)
const POSTURAS = { // por cuánto se multiplica cada estadística
  descanso: { atk: 0.6, def: 1.7, vel: 0.8 },
  ataque: { atk: 1.6, def: 0.65, vel: 1.5 },
};
const TURNOS_ANULADO = 3, CHANCE_MUFA = 0.5, MULT_REALIDAD = 1.3;
const TIPOS_REALIDAD = ['FANTASMA', 'SINIESTRO', 'PSIQUICO', 'HADA'];
const LUZ_PURA = ['brillo', 'resplandor', 'destello_cuarzo']; // "Brillo Mágico o Destello": rompen la ilusión

const conEf = (m, e) => habDe(m).efs.includes(e); // como tieneEf pero sin preparar el anuncio
function statBat(m, k) { const p = m.et && POSTURAS[m.et.postura]; return m[k] * (p ? p[k] : 1); }

// ---------- Entrar a la pelea ----------
function nuevoEt(m) {
  const et = { atk: 0, def: 0, vel: 0 };
  if (esAmuletron(m)) { ponerModoAmuletron(m, 'd'); et.postura = 'descanso'; }
  const d = calcularDisfraz(m);
  if (d) et.disfraz = d;
  return et;
}
// La última criatura con energía del equipo. Las salvajes no tienen equipo: no se disfrazan. Si Zorrovelo es la última, tampoco.
function calcularDisfraz(m) {
  if (!bt || !conEf(m, 'realidadAlternativa')) return null;
  const eq = (bt.aliados || []).includes(m) ? bt.aliados : S.equipo.includes(m) ? S.equipo
    : bt.tipo !== 'salvaje' && bt.equipoRival.includes(m) ? bt.equipoRival : [];
  const c = [...eq].reverse().find(x => x.ps > 0);
  return c && c !== m ? { id: c.id, apodo: c.apodo || null, shiny: !!c.shiny, movs: c.movs.map(x => x.id) } : null;
}
// Nombre y tipos que se VEN en la pelea
function nombreVis(m) {
  const d = m.et ? m.et.disfraz : calcularDisfraz(m);
  return d ? d.apodo || ESPECIES[d.id].nombre.toUpperCase() : nombreDe(m);
}
function tiposVis(m) { return m.et && m.et.disfraz ? ESPECIES[m.et.disfraz.id].tipos : tiposDe(m); }
async function avisarIlusion(m) {
  if (!m.et.disfraz || m.et.avisoIlusion) return;
  m.et.avisoIlusion = true;
  await decir('¡El aire se dobla como un espejo roto! En esta realidad, FANTASMA, SINIESTRO, PSÍQUICO y HADA pegan más.', { auto: 70 });
}
function hayIlusion() { return !!bt && activos().some(m => m && m.ps > 0 && m.et && m.et.disfraz); }
async function romperIlusion(m) {
  if (!m || !m.et || !m.et.disfraz) return;
  const falso = nombreBatalla(m);
  an(m).blancoN = 16;
  m.et.disfraz = null;
  await esperar(14);
  await decir(`¡La neblina se deshizo! ¡${falso} era en realidad ${nombreDe(m)}!`, { auto: 70 });
}
// Cualquier clima o campo que se ACTIVA barre la ilusión (el que ya traía el lugar, no)
async function climaRompeIlusion() { if (bt && !bt.climaDelLugar) for (const m of activos()) await romperIlusion(m); }

// Movimiento falso que se ve en pantalla: uno de la criatura copiada, de ataque si es de ataque y de estado si es de estado
function movFalso(at, slot) {
  const d = at.et && at.et.disfraz;
  if (!d || slot.id === 'forcejeo') return null;
  const ataque = !!MOVS[slot.id].pot, L = d.movs.filter(k => MOVS[k] && !!MOVS[k].pot === ataque && !MOVS[k].clima && !MOVS[k].campo);
  if (!L.length) return null;
  const id = L[Math.max(0, at.movs.findIndex(x => x.id === slot.id)) % L.length];
  return { id, M: MOVS[id] };
}

// ---------- Posturas de AMULÉTRON ----------
async function cambiarPostura(m, M) {
  if (!esAmuletron(m) || !m.et) return;
  const p = M.pot ? 'ataque' : 'descanso';
  if (m.et.postura === p) return;
  m.et.postura = p;
  ponerModoAmuletron(m, p === 'ataque' ? 'a' : 'd');
  const C = centroDe(m);
  for (let i = 0; i < 12; i++) { const g = (i / 12) * Math.PI * 2; particula({ x: C.x, y: C.y, vx: Math.cos(g) * 2, vy: Math.sin(g) * 1.6, vida: 16, tam: 2.6, forma: 'brillo', color: elegirDe(['#ffffff', '#c0c8d8', '#ffe080']) }); }
  an(m).blancoN = 10;
  await esperar(10);
  await decir(p === 'ataque' ? `¡Ensamblaje Táctico! ${nombreBatalla(m)} se desarmó en MODO ATAQUE.` : `¡Ensamblaje Táctico! ${nombreBatalla(m)} se cerró en MODO DESCANSO.`, { auto: 50 });
}

// ---------- Movimientos anulados por MALEFICIO ----------
function movAnulado(m, id) { return !!(m.et && m.et.anulados && m.et.anulados[id] > 0); }
function movsUsables(m) { return m.movs.filter(x => x.pp > 0 && !movAnulado(m, x.id)); }

// ---------- Ganchos de ejecutarMov ----------
function inmuneEstado(m) { return tiposDe(m).some(t => t === 'VENENO' || t === 'ACERO') || ['toxicoAbsorbente', 'curaNatural', 'amuletoSuerte'].some(e => conEf(m, e)); }
// Antes de calcular el daño: true si el ataque no le hace nada
async function frenaAtaque(at, de, M) {
  if (de.et.escudoMoneda && eficacia(M.tipo, tiposDe(de)) <= 1) {
    particula({ x: centroDe(de).x, y: centroDe(de).y, vida: 16, tam: 12, crece: 1, forma: 'anillo', color: '#ffe080', grosor: 3 });
    await decir(`¡La MONEDA ESCUDO de ${nombreBatalla(de)} frenó el ataque!`, { auto: 50 });
    return true;
  }
  if (M.tipo === 'FANTASMA' && tieneEf(habDe(de), 'amuletoSuerte')) {
    await anunciarHab(de);
    await decir(`¡La buena suerte espanta a los fantasmas! No afecta a ${nombreBatalla(de)}.`, { auto: 50 });
    return true;
  }
  if (M.tipo === 'LUCHA' && tieneEf(habDe(de), 'maleficio')) {
    await anunciarHab(de);
    await decir(`¡Qué mufa! ${nombreBatalla(at)} se tropezó y no pudo tocar a ${nombreBatalla(de)}.`, { auto: 50 });
    return true;
  }
  return false;
}
// El muñeco del SUSTITUTO recibe el golpe: true si lo recibió
async function pegaAlSustituto(de, danio) {
  if (!(de.et.sustituto > 0)) return false;
  de.et.sustituto -= danio;
  if (de.et.sustituto > 0) await decir(`¡El SUSTITUTO recibió el golpe por ${nombreBatalla(de)}!`, { auto: 45 });
  else { de.et.sustituto = 0; await decir(`¡El SUSTITUTO de ${nombreBatalla(de)} se rompió!`, { auto: 45 }); }
  return true;
}
// Después de un golpe que hizo daño
async function trasElGolpe(at, de, slot) {
  if (LUZ_PURA.includes(slot.id)) await romperIlusion(de);
  if (de.ps > 0 && slot.id !== 'forcejeo' && !movAnulado(at, slot.id) && conEf(de, 'maleficio') && azar() < CHANCE_MUFA) {
    tieneEf(habDe(de), 'maleficio');
    await anunciarHab(de);
    at.et.anulados = Object.assign({}, at.et.anulados, { [slot.id]: TURNOS_ANULADO + 1 }); // +1: el final de este turno también descuenta
    await decir(`¡Mufa instantánea! ${nombreBatalla(at)} no puede usar ese ataque por ${TURNOS_ANULADO} turnos.`, { auto: 55 });
  }
}
// Movimientos de estado nuevos: true si ya está resuelto
async function movEstadoNuevo(at, de, M) {
  if (M.ef === 'escudoMoneda') {
    at.et.escudoMoneda = true;
    await decir(`¡${nombreBatalla(at)} se protege detrás de una moneda gigante!`, { auto: 45 });
    return true;
  }
  if (M.ef === 'sustituto') {
    const c = Math.floor(at.psMax / 4);
    if (at.et.sustituto > 0) await decir(`¡${nombreBatalla(at)} ya tiene un SUSTITUTO!`, { auto: 45 });
    else if (at.ps <= c) await decir('¡No le alcanza la energía para armar un SUSTITUTO!', { auto: 45 });
    else { at.ps -= c; at.et.sustituto = c; await animarPS(at); await decir(`¡${nombreBatalla(at)} armó un SUSTITUTO con su energía!`, { auto: 45 }); }
    return true;
  }
  if (M.ef === 'deseo') {
    const lado = esNuestra(at) ? 'y' : 'r';
    bt.deseos = bt.deseos || [];
    if (bt.deseos.some(d => d.lado === lado)) { await decir('¡Pero ya hay un DESEO pedido!', { auto: 45 }); return true; }
    bt.deseos.push({ lado, i: bt.multi ? bt.L[lado].indexOf(at) : 0, t: 2, cura: Math.ceil(at.psMax / 2) });
    await decir(`¡${nombreBatalla(at)} pidió un DESEO!`, { auto: 45 });
    return true;
  }
  if (M.ef === 'toxico') {
    if (de.et.veneno) await decir(`¡${nombreBatalla(de)} ya está envenenado!`, { auto: 45 });
    else if (de.et.sustituto > 0 || inmuneEstado(de)) await decir(`No afecta a ${nombreBatalla(de)}...`, { auto: 45 });
    else { de.et.veneno = true; de.et.toxico = 1; parpadeo(de, 10); await decir(`¡${nombreBatalla(de)} quedó GRAVEMENTE ENVENENADO!`, { auto: 50 }); }
    return true;
  }
  if (M.ef && M.ef[3] === '-' && de.et.sustituto > 0) { await decir(`¡El SUSTITUTO protegió a ${nombreBatalla(de)}!`, { auto: 45 }); return true; }
  return false;
}
function esNuestra(m) { return bt.multi ? esLadoY(m) : m === bt.yo; }
async function finDeTurnoNuevo() {
  for (const m of activos()) {
    if (!m || !m.et) continue;
    m.et.escudoMoneda = false;
    if (m.et.anulados) { const r = {}; for (const [k, t] of Object.entries(m.et.anulados)) if (t > 1) r[k] = t - 1; m.et.anulados = r; }
  }
  for (const d of bt.deseos || []) {
    if (--d.t > 0) continue;
    const m = bt.multi ? bt.L[d.lado][d.i] : d.lado === 'y' ? bt.yo : bt.rival;
    if (!m || m.ps <= 0 || m._oculto || m.ps >= m.psMax) continue;
    m.ps = Math.min(m.psMax, m.ps + d.cura);
    await animarPS(m);
    await decir(`¡El DESEO se cumplió! ${nombreBatalla(m)} recuperó energía.`, { auto: 50 });
  }
  if (bt.deseos) bt.deseos = bt.deseos.filter(d => d.t > 0);
}

// ---------- Evolución de ZORRÁNIMA ----------
// De noche (de 19 a 6, con la hora del aparato) o en un lugar oscuro, y con OTRA criatura en el último puesto del equipo
function esDeNoche() { const h = new Date().getHours(); return h >= 19 || h < 6 || !!(mapa() && mapa().oscuro); }
async function puedeEvolucionarZorro(m) {
  const noche = esDeNoche(), ultima = S.equipo[S.equipo.length - 1] !== m;
  if (noche && ultima) return true;
  if (!S.flags.pistaZorro) {
    S.flags.pistaZorro = true;
    await decir(`${nombreDe(m)} mira la oscuridad, como si esperara algo...`);
    await decir('Parece que quiere evolucionar DE NOCHE, y copiando a OTRA criatura que esté ÚLTIMA en el equipo.');
  }
  return false;
}

// ---------- Elegir los movimientos 3 y 4 de cada postura (EQUIPO → MOVIMIENTOS) ----------
async function menuAmuletron(m) {
  while (true) {
    const r = await elegir(['DESCANSO', 'ATAQUE', 'SALIR'], { x: 140, y: 76, w: 96 });
    if (r !== 0 && r !== 1) return;
    const k = r === 0 ? 'd' : 'a', L = SETS_AMULETRON[m.id][k].filter(([nv]) => nv <= m.nivel).map(x => x[1]);
    while (true) {
      const set = () => m.modo === k ? m.movs.slice(2, 4) : m.otroSet;
      const cual = await elegir([...set().map(x => MOVS[x.id].nombre.toUpperCase()), 'VOLVER'], { x: 70, y: 76, w: 166 });
      if (cual !== 0 && cual !== 1) break;
      const eq = ui.equipo; ui.equipo = null;
      const i = await listaScroll(`MODO ${r === 0 ? 'DESCANSO' : 'ATAQUE'}: MOVIMIENTO ${cual + 3}`, L.map(id => ({
        txt: MOVS[id].nombre.toUpperCase(), sub: nombreTipo(MOVS[id].tipo), der: set().some(x => x.id === id) ? 'LO USA' : 'GRATIS', desc: descMov(MOVS[id]).join('. ') })));
      ui.equipo = eq;
      if (i < 0) continue;
      const s = set().slice(), ya = s.findIndex(x => x.id === L[i]);
      if (ya >= 0) { if (ya !== cual) [s[0], s[1]] = [s[1], s[0]]; }
      else s[cual] = { id: L[i], pp: MOVS[L[i]].pp };
      if (m.modo === k) m.movs = [m.movs[0], m.movs[1], ...s]; else m.otroSet = s;
    }
  }
}
