'use strict';
// =====================================================================================
// ===== FENÓMENOS NATURALES de la Argentina (pedido de Felipe, 08/12/2026) =====
// =====================================================================================
// Se suman a SOL, LLUVIA y NIEVE (uno a la vez). Se ponen de 3 maneras:
//  1) MOVIMIENTOS que enseña el TUTOR (5 turnos): Viento Zonda, Sudestada, Niebla, Viento Blanco,
//     Tormenta de Arena, Tormenta Eléctrica y Granizada.
//  2) El LUGAR: en el mapa se ve el fenómeno mientras caminás (nieva en la montaña, hay niebla en
//     los esteros...) y al pelear se activa en la batalla durante toda la pelea (CLIMA_LUGAR).
//  3) Habilidades que ya existían (Sequía, Llovizna, Mendicidad) siguen andando igual.
// Efectos (los números se pueden cambiar en FENOMENOS):
//  ZONDA (Cuyo)            Fuego y Volador x1,3 · Agua x0,7
//  SUDESTADA (Río de la Plata) Agua x1,3 y no falla · Fuego y Volador x0,7
//  NIEBLA (esteros)        Todos fallan más (80% de puntería) menos Fantasma y Psíquico · Fantasma x1,2
//  VIENTO BLANCO (cordillera) Hielo x1,3 · lastima 1/16 por turno a los que no son Hielo ni Acero · puntería 85%
//  TORMENTA DE ARENA (Puna y dunas) Roca y Tierra x1,2 · la Roca recibe 25% menos · lastima 1/16 a los que no son Roca, Tierra ni Acero
//  TORMENTA ELÉCTRICA (pampa) Eléctrico x1,3 y no falla · cada turno puede caer un RAYO (1/8) sobre alguien que no sea Eléctrico ni Tierra
//  GRANIZO (sierras de Córdoba) Hielo x1,2 · lastima 1/16 por turno a los que no son Hielo

const FENOMENOS = {
  zonda: { nombre: 'VIENTO ZONDA', corto: 'Trae VIENTO ZONDA por 5 turnos: Fuego y Volador pegan más, Agua menos.',
    inicio: '¡Sopla el VIENTO ZONDA, caliente y seco! Fuego y Volador pegan más, y el Agua, menos.', fin: 'El Zonda se calmó.',
    mult: { FUEGO: 1.3, VOLADOR: 1.3, AGUA: 0.7 }, cielo: ['#e8a860', '#f0d0a0'], tinte: 'rgba(210,130,50,0.24)' },
  sudestada: { nombre: 'SUDESTADA', corto: 'Trae una SUDESTADA por 5 turnos: el Agua pega más y no falla.',
    inicio: '¡Llegó la SUDESTADA! Viento y lluvia del río: el Agua pega más y no falla; Fuego y Volador, menos.', fin: 'Pasó la sudestada.',
    mult: { AGUA: 1.3, FUEGO: 0.7, VOLADOR: 0.7 }, seguro: ['AGUA'], cielo: ['#6a7888', '#9aa8b0'], tinte: 'rgba(60,80,110,0.2)' },
  niebla: { nombre: 'NIEBLA', corto: 'Trae NIEBLA por 5 turnos: casi todos fallan más, menos Fantasma y Psíquico.',
    inicio: '¡Bajó una NIEBLA espesa! Cuesta ver: los ataques fallan más (menos los de Fantasma y Psíquico).', fin: 'La niebla se levantó.',
    mult: { FANTASMA: 1.2 }, punteria: 0.8, ven: ['FANTASMA', 'PSIQUICO'], cielo: ['#c8d0d0', '#e8ecec'], tinte: 'rgba(235,240,240,0.35)' },
  vientoBlanco: { nombre: 'VIENTO BLANCO', corto: 'Trae VIENTO BLANCO por 5 turnos: el Hielo pega más y lastima a los demás.',
    inicio: '¡Se largó el VIENTO BLANCO de la cordillera! El Hielo pega más y el frío lastima a todos los que no son de Hielo ni Acero.', fin: 'El viento blanco paró.',
    mult: { HIELO: 1.3 }, punteria: 0.85, ven: ['HIELO'], lastima: 'el VIENTO BLANCO', salvo: ['HIELO', 'ACERO'], cielo: ['#e0e8f0', '#ffffff'], tinte: 'rgba(240,248,255,0.3)' },
  arena: { nombre: 'TORMENTA DE ARENA', corto: 'Trae TORMENTA DE ARENA por 5 turnos: Roca y Tierra pegan más y la arena lastima.',
    inicio: '¡Se levantó una TORMENTA DE ARENA! Roca y Tierra pegan más, y la arena lastima a los demás.', fin: 'La tormenta de arena se calmó.',
    mult: { ROCA: 1.2, TIERRA: 1.2 }, punteria: 0.9, ven: ['ROCA', 'TIERRA', 'ACERO'], defRoca: 0.75, lastima: 'la ARENA', salvo: ['ROCA', 'TIERRA', 'ACERO'], cielo: ['#d8b070', '#e8d0a0'], tinte: 'rgba(205,160,90,0.32)' },
  tormenta: { nombre: 'TORMENTA ELÉCTRICA', corto: 'Trae TORMENTA ELÉCTRICA por 5 turnos: el Eléctrico pega más, no falla y caen rayos.',
    inicio: '¡Se armó una TORMENTA ELÉCTRICA en la llanura! El Eléctrico pega más y no falla... ¡y pueden caer rayos!', fin: 'La tormenta eléctrica pasó.',
    mult: { ELECTRICO: 1.3 }, seguro: ['ELECTRICO'], rayos: true, cielo: ['#404858', '#707888'], tinte: 'rgba(30,30,60,0.25)' },
  granizo: { nombre: 'GRANIZO', corto: 'Trae GRANIZO por 5 turnos: el Hielo pega más y las piedras de hielo lastiman.',
    inicio: '¡Empezó a caer GRANIZO! El Hielo pega más y las piedritas lastiman a los que no son de Hielo.', fin: 'Paró el granizo.',
    mult: { HIELO: 1.2 }, lastima: 'el GRANIZO', salvo: ['HIELO'], cielo: ['#8898a8', '#c0ccd8'], tinte: 'rgba(120,140,170,0.15)' },
};
for (const [k, f] of Object.entries(FENOMENOS)) CLIMAS[k] = { nombre: f.nombre, inicio: f.inicio, corto: f.corto };

// Movimientos de fenómeno (los enseña el TUTOR)
Object.assign(MOVS, {
  viento_zonda: { nombre: 'Viento Zonda', tipo: 'VOLADOR', pot: 0, prec: 100, pp: 5, clima: 'zonda' },
  sudestada: { nombre: 'Sudestada', tipo: 'AGUA', pot: 0, prec: 100, pp: 5, clima: 'sudestada' },
  niebla_espesa: { nombre: 'Niebla', tipo: 'FANTASMA', pot: 0, prec: 100, pp: 5, clima: 'niebla' },
  viento_blanco: { nombre: 'Viento Blanco', tipo: 'HIELO', pot: 0, prec: 100, pp: 5, clima: 'vientoBlanco' },
  tormenta_arena: { nombre: 'Tormenta de Arena', tipo: 'TIERRA', pot: 0, prec: 100, pp: 5, clima: 'arena' },
  tormenta_electrica: { nombre: 'Tormenta Eléctrica', tipo: 'ELECTRICO', pot: 0, prec: 100, pp: 5, clima: 'tormenta' },
  granizada: { nombre: 'Granizada', tipo: 'HIELO', pot: 0, prec: 100, pp: 5, clima: 'granizo' },
});
MOVS_CLIMA.push('viento_zonda', 'sudestada', 'niebla_espesa', 'viento_blanco', 'tormenta_arena', 'tormenta_electrica', 'granizada');

// Fenómeno de cada LUGAR (se ve al caminar y se activa al pelear). Se suma a los campos que ya había.
const FENOMENO_LUGAR = {
  // Cuyo y La Rioja: ZONDA
  travesia: 'zonda', victoria3: 'zonda', ruta22: 'zonda',
  // Buenos Aires y el Litoral: SUDESTADA
  victoria5: 'sudestada', rio_parana: 'sudestada', banado: 'sudestada',
  // Esteros, pantanos y bosques oscuros: NIEBLA
  ruta2: 'niebla', pantano: 'niebla', monte: 'niebla', jardin_mansion: 'niebla', turbera: 'niebla',
  // Cordillera alta y el sur: VIENTO BLANCO
  ruta24: 'vientoBlanco', victoria1: 'vientoBlanco', ruta18: 'vientoBlanco',
  // Montañas nevadas: NIEVE
  glaciar: 'nieve', nahuel: 'nieve', canal_beagle: 'nieve',
  // Puna y dunas: TORMENTA DE ARENA
  ruta20: 'arena', ruta21: 'arena', camino_realidad: 'arena',
  // Pampa y llanura: TORMENTA ELÉCTRICA
  pampa: 'tormenta', victoria4: 'tormenta', chaco: 'tormenta',
  // Sierras de Córdoba: GRANIZO
  sierras: 'granizo', quebrada: 'granizo', camino_mente: 'granizo',
};
for (const [id, c] of Object.entries(FENOMENO_LUGAR)) CLIMA_LUGAR[id] = Object.assign({}, CLIMA_LUGAR[id], { clima: c });

// ---------- Reglas en batalla ----------
function limpiarClimas() { if (bt) for (const k of Object.keys(CLIMAS)) bt[k] = 0; }
function climaActivo() { if (!bt) return null; for (const k of Object.keys(CLIMAS)) if (bt[k] > 0) return k; return null; }
function estadoClimas() { const o = {}; for (const k of Object.keys(CLIMAS)) o[k] = (bt && bt[k]) || 0; return o; }
function multClima(tipo, de) {
  const k = climaActivo(), f = k && FENOMENOS[k]; if (!f) return 1;
  let m = f.mult[tipo] || 1;
  if (f.defRoca && tiposDe(de).includes('ROCA')) m *= f.defRoca;
  return m;
}
function precClima(M, at) {
  const k = climaActivo(), f = k && FENOMENOS[k]; if (!f) return M.prec;
  if (f.seguro && f.seguro.includes(M.tipo)) return 1000;
  if (f.punteria && !tiposDe(at).some(t => (f.ven || []).includes(t))) return M.prec * f.punteria;
  return M.prec;
}
async function finTurnoClima() {
  const k = climaActivo(), f = k && FENOMENOS[k]; if (!f) return;
  if (f.lastima) {
    for (const m of activos()) {
      if (!m || m.ps <= 0 || tiposDe(m).some(t => f.salvo.includes(t))) continue;
      m.ps = Math.max(0, m.ps - Math.max(1, Math.floor(m.psMax / 16)));
      await animarPS(m);
      await decir(`¡${f.lastima.charAt(0).toUpperCase() + f.lastima.slice(1)} lastima a ${nombreBatalla(m)}!`, { auto: 38 });
    }
  }
  if (f.rayos && azar() < 0.3) {
    const blancos = activos().filter(m => m && m.ps > 0 && !tiposDe(m).some(t => t === 'ELECTRICO' || t === 'TIERRA'));
    if (blancos.length) {
      const m = blancos[Math.floor(azar() * blancos.length)];
      bt.rayoFX = 14;
      m.ps = Math.max(0, m.ps - Math.max(1, Math.floor(m.psMax / 8)));
      parpadeo(m, 12);
      await animarPS(m);
      await decir(`¡¡CRAC!! ¡Cayó un RAYO sobre ${nombreBatalla(m)}!`, { auto: 42 });
    }
  }
  if (--bt[k] === 0) await decir(f.fin, { auto: 45 });
}

// ---------- Dibujo ----------
// Partículas de cada fenómeno sobre un contexto (en la batalla 'alto' = 112, en el mapa = 160)
function pintarFenomeno(g, k, alto, enMundo) {
  const t = tick;
  if (k === 'nieve') { g.fillStyle = '#ffffff'; for (let i = 0; i < 38; i++) { const x = (i * 41 + Math.round(Math.sin((t + i * 20) / 18) * 5)) % W, y = (i * 23 + t * 0.8) % alto; g.fillRect(x, y, 2, 2); } return; }
  if (k === 'lluvia') { g.fillStyle = 'rgba(70,100,170,0.5)'; for (let i = 0; i < 40; i++) { const x = (i * 53 + t * 3) % W, y = (i * 29 + t * 6) % alto; g.fillRect(x, y, 1, 5); } return; }
  if (k === 'sol') { g.globalAlpha = 0.15 + 0.05 * Math.sin(t / 20); g.fillStyle = '#fff0a0'; g.beginPath(); g.moveTo(0, 0); g.lineTo(70, 0); g.lineTo(0, 90); g.fill(); g.globalAlpha = 1; return; }
  const f = FENOMENOS[k]; if (!f) return;
  if (enMundo && f.tinte) { g.fillStyle = f.tinte; g.fillRect(0, 0, W, alto); }
  if (k === 'zonda') { // polvo caliente que vuela de costado
    g.fillStyle = 'rgba(150,90,30,0.7)';
    for (let i = 0; i < 50; i++) { const x = (i * 67 + t * 5) % (W + 20) - 10, y = (i * 37 + Math.sin((t + i * 9) / 10) * 3) % alto; g.fillRect(x, y, 8, 1.5); }
    g.fillStyle = 'rgba(230,180,110,0.6)'; for (let i = 0; i < 16; i++) { const x = (i * 97 + t * 7) % W, y = (i * 53) % alto; g.fillRect(x, y, 2, 1); }
  } else if (k === 'sudestada') { // lluvia en diagonal y viento
    g.strokeStyle = 'rgba(80,110,160,0.6)'; g.lineWidth = 1; g.beginPath();
    for (let i = 0; i < 55; i++) { const x = (i * 47 + t * 5) % (W + 40) - 20, y = (i * 31 + t * 7) % alto; g.moveTo(x, y); g.lineTo(x - 5, y + 7); }
    g.stroke();
  } else if (k === 'niebla') { // bancos de niebla que se mueven despacio
    g.fillStyle = 'rgba(255,255,255,0.22)';
    for (let i = 0; i < 7; i++) { const x = ((i * 71 + t * (0.15 + i * 0.04)) % (W + 120)) - 60, y = (i * 37) % alto + 6; g.beginPath(); g.ellipse(x, y, 46, 12, 0, 0, Math.PI * 2); g.fill(); }
  } else if (k === 'vientoBlanco') { // nieve que vuela de costado
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 60; i++) { const x = (i * 43 + t * 6) % (W + 20) - 10, y = (i * 19 + t * 0.6 + Math.sin((t + i) / 6) * 2) % alto; g.fillRect(x, y, 3, 1); }
  } else if (k === 'arena') {
    g.fillStyle = 'rgba(150,100,45,0.75)';
    for (let i = 0; i < 110; i++) { const x = (i * 59 + t * 6) % (W + 20) - 10, y = (i * 17 + Math.sin((t + i * 3) / 8) * 2) % alto; g.fillRect(x, y, 3, 1.5); }
  } else if (k === 'tormenta') {
    g.fillStyle = 'rgba(90,110,170,0.55)'; for (let i = 0; i < 46; i++) { const x = (i * 53 + t * 3) % W, y = (i * 29 + t * 7) % alto; g.fillRect(x, y, 1, 6); }
    const fx = enMundo ? (t % 200 < 4) : (bt && bt.rayoFX > 0);
    if (fx) { // relámpago
      g.fillStyle = 'rgba(255,255,230,0.55)'; g.fillRect(0, 0, W, alto);
      const x0 = enMundo ? 60 + (Math.floor(t / 200) * 73) % 120 : 170;
      g.strokeStyle = '#fff8a0'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 - 8, alto * 0.3); g.lineTo(x0 + 4, alto * 0.35); g.lineTo(x0 - 6, alto * 0.7); g.stroke();
    }
    if (!enMundo && bt && bt.rayoFX > 0) bt.rayoFX--;
  } else if (k === 'granizo') {
    for (let i = 0; i < 40; i++) { const x = (i * 61 + t * 1.5) % W, y = (i * 27 + t * 5) % alto; g.fillStyle = i % 3 ? '#ffffff' : '#c8e0f8'; g.fillRect(x, y, 2, 2); }
  }
}
// Cielo de la batalla con el color del fenómeno
function cieloClima() {
  const k = climaActivo(), f = k && FENOMENOS[k]; if (!f) return;
  const g = b.createLinearGradient(0, 0, 0, 112); g.addColorStop(0, f.cielo[0]); g.addColorStop(1, f.cielo[1]);
  b.fillStyle = g; b.fillRect(0, 0, W, H);
}
function particulasClimaBatalla(g, alto) {
  const k = climaActivo(); if (!k || !FENOMENOS[k]) return; // sol, lluvia y nieve ya los dibuja animacion.js
  pintarFenomeno(g, k, alto, false);
  const f = FENOMENOS[k]; if (f.tinte && k !== 'tormenta') { g.fillStyle = f.tinte; g.fillRect(0, 0, W, alto); }
}
// En el mapa: se ve el fenómeno del lugar mientras caminás (afuera)
function fenomenoDelMapa() {
  const L = CLIMA_LUGAR[S.mapa];
  if (!L || !L.clima) return null;
  const m = MAPAS[S.mapa]; if (!m || m.cueva) return null;
  return L.clima;
}
function dibujarClimaMundo() {
  const k = fenomenoDelMapa(); if (!k) return;
  sc.save(); pintarFenomeno(sc, k, H, true); sc.restore();
}
