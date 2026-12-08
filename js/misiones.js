'use strict';
// =====================================================================================
// ===== MISIONES SECUNDARIAS por la Argentina (pedido de Felipe, 08/12/2026) =====
// =====================================================================================
// Menú → MISIONES: la libreta con todas las misiones (las que no empezaste dicen dónde ir).
// Estado de cada una en S.flags.mis[id]: sin empezar (undefined) → 1 en curso → 2 objetivo cumplido → 'fin'.
// Las personas y las cosas se ubican solas en cada mapa (lugarLibre): sin tapar caminos ni puertas.
// Objetos exclusivos: DETECTOR (encuentra cosas enterradas: pita cuando estás cerca), AMULETO DE LA SUERTE
// (+50% de plata de los entrenadores), TERMO DE LA ABUELA (cura a todo el equipo; se vuelve a llenar caminando)
// y la MEDALLA DE EXPLORADOR por terminar todas.

OBJETOS.detector = { nombre: 'DETECTOR', precio: 0, desc: 'Un detector de la Dra. Ischi. Cuando hay algo enterrado cerca, pita. ¡Caminá encima para desenterrarlo!',
  usarMision: async () => { const p = puntoCercano(); await decir(p ? (p.d <= 1 ? '¡BIIIIP! ¡Está justo al lado!' : p.d <= 3 ? '¡BIP BIP! Hay algo muy cerca.' : 'bip... Hay algo enterrado en esta zona.') : 'El DETECTOR no suena. Acá no hay nada enterrado.'); } };
OBJETOS.fosilCraneo = { nombre: 'FÓSIL CRÁNEO', precio: 0, desc: 'Un cráneo de dragón de la estepa. Llevaselo a la Dra. Ischi en Valle Fértil.' };
OBJETOS.fosilCaparazon = { nombre: 'FÓSIL CAPARAZÓN', precio: 0, desc: 'Un pedazo de caparazón de gliptodonte. Llevaselo a la Dra. Ischi en Valle Fértil.' };
OBJETOS.fosilAmbar = { nombre: 'ÁMBAR ANTIGUO', precio: 0, desc: 'Una piedra de ámbar con un dragoncito dormido adentro. Llevásela a la Dra. Ischi.' };
OBJETOS.vasija = { nombre: 'VASIJA ANTIGUA', precio: 0, desc: 'La vasija que se le perdió al arqueólogo de las Ruinas de Quilmes. ¡Hay que devolverla!' };
OBJETOS.carta = { nombre: 'CARTA', precio: 0, desc: 'La carta de la abuela de Susques para su nieta, que vive en Tilcara.' };
OBJETOS.amatista = { nombre: 'AMATISTA GIGANTE', precio: 0, desc: 'Una amatista enorme de las Minas de Wanda. Llevásela al minero de Puerto Wanda.' };
OBJETOS.amuletoSuerte = { nombre: 'AMULETO DE LA SUERTE', precio: 0, desc: 'Una cinta roja con un dije de la Pachamama. Los entrenadores te pagan 50% más.' };
OBJETOS.termo = { nombre: 'TERMO DE LA ABUELA', precio: 0, desc: 'Un termo con mate cocido calentito. Cura a TODO el equipo. Se vuelve a llenar después de caminar un rato.',
  usarMision: async () => {
    if ((S.flags.termoPasos || 0) > 0) { await decir(`El TERMO está vacío. Se llena de nuevo en ${S.flags.termoPasos} pasos.`); return; }
    if (!S.equipo.length) { await decir('No tenés criaturas.'); return; }
    for (const m of S.equipo) curarCriatura(m);
    S.flags.termoPasos = 300;
    await decir('¡Felipe sirvió mate cocido del TERMO DE LA ABUELA! ¡Todo el equipo recuperó la energía!');
    guardar();
  } };
OBJETOS.medallaExplorador = { nombre: 'MEDALLA EXPLORADOR', precio: 0, desc: 'Por completar TODAS las misiones de la Argentina. ¡Felipe, el gran explorador criollo!' };

// ---------- Estado ----------
function misEstado(id) { return (S.flags.mis || {})[id]; }
function misPoner(id, v) { (S.flags.mis = S.flags.mis || {})[id] = v; }
function tieneObj(k) { return (S.bolsa[k] || 0) > 0; }
function darObj(k, n = 1) { S.bolsa[k] = (S.bolsa[k] || 0) + n; }
function sacarObj(k) { delete S.bolsa[k]; }
async function recibirObj(k, n = 1) { darObj(k, n); await decir(`¡Felipe recibió ${n > 1 ? n + ' ' : ''}${OBJETOS[k].nombre}!`); }
// Una criatura de regalo (puede ser shiny y/o traer su habilidad oculta)
async function darCriaturaEspecial(id, nivel, op = {}) {
  const m = crearCriatura(id, nivel);
  if (op.oculta && ESPECIES[id].habOculta) m.habSlot = 'o';
  if (op.shiny) m.shiny = true;
  const r = registro(); r.v[id] = 1; r.a[id] = 1;
  await decir(`¡Felipe recibió a ${nombreDe(m)} (nivel ${nivel})!${op.shiny ? ' ¡Y es SHINY! ★' : ''}${op.oculta && ESPECIES[id].habOculta ? ` Tiene su habilidad oculta: ${HABILIDADES[ESPECIES[id].habOculta].nombre.toUpperCase()}.` : ''}`);
  if (S.equipo.length < 6) S.equipo.push(m);
  else { S.caja.push(m); await decir(`Tu equipo está lleno: ${nombreDe(m)} fue a la compu de la Profe Ceibo.`); }
}

// ---------- Ubicar personas y cosas en un mapa ----------
const _ocupadoMis = {};
function lugarLibre(mapaId, modo = 'medio') {
  const m = MAPAS[mapaId]; if (!m || !m.salidas || !m.salidas.length) return null;
  const g = m.grilla, Hh = g.length, Ww = g[0].length;
  const ocup = _ocupadoMis[mapaId] = _ocupadoMis[mapaId] || new Set();
  const ocupado = new Set([...ocup, ...(m.npcs || []).map(n => n.x + ',' + n.y), ...(m.salidas || []).map(s => s.x + ',' + s.y),
    ...Object.keys(m.carteles || {}), ...(m.itemsSuelo || []).filter(o => o.x !== undefined).map(o => o.x + ',' + o.y)]);
  const pisable = (x, y, tapado) => x >= 0 && y >= 0 && x < Ww && y < Hh && CAMINABLE.has(g[y][x]) && !edificioEn(m, x, y) &&
    !(m.npcs || []).some(n => n.x === x && n.y === y) && !ocup.has(x + ',' + y) && tapado !== x + ',' + y;
  const bfs = (tapado) => {
    const s0 = m.salidas[0], ini = [s0.x, s0.y], dist = new Map([[ini.join(','), 0]]), q = [ini];
    while (q.length) { const [x, y] = q.shift(); for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d], k = nx + ',' + ny; if (!dist.has(k) && pisable(nx, ny, tapado)) { dist.set(k, dist.get(x + ',' + y) + 1); q.push([nx, ny]); } } }
    return dist;
  };
  const base = bfs(null), total = base.size;
  const PISOS = modo === 'enterrado' ? new Set(['.', ',', '-', ':', 'w', 'u', 'F', 'q', '=']) : PISO_ITEM;
  const cand = [...base.entries()].filter(([k]) => { const [x, y] = k.split(',').map(Number); return PISOS.has(g[y][x]) && !ocupado.has(k) && !m.salidas.some(s => Math.abs(s.x - x) + Math.abs(s.y - y) < 3); })
    .sort((a, b) => b[1] - a[1]);
  if (!cand.length) return null;
  // 'lejos': lo más lejos de la entrada · 'medio': por el medio del pueblo · 'enterrado': cualquier lugar lejano (no tapa nada)
  const desde = modo === 'medio' ? Math.floor(cand.length * 0.45) : modo === 'enterrado' ? Math.floor(cand.length * 0.15) : 0;
  const orden = [...cand.slice(desde), ...cand.slice(0, desde)];
  for (const [k] of orden.slice(0, 60)) {
    if (modo === 'enterrado' || bfs(k).size === total - 1) { ocup.add(k); return k.split(',').map(Number); }
  }
  return null;
}
function ponerNPC(mapaId, modo, npc) {
  const p = lugarLibre(mapaId, modo); if (!p) { console.warn('MISIONES: no hay lugar en', mapaId); return; }
  [npc.x, npc.y] = p; if (npc.dir === undefined) npc.dir = 0;
  (MAPAS[mapaId].npcs = MAPAS[mapaId].npcs || []).push(npc);
}
// Cosas enterradas (se encuentran caminando encima; el DETECTOR pita cerca)
const PUNTOS_MIS = [];
function enterrar(mapaId, o) {
  const p = lugarLibre(mapaId, 'enterrado'); if (!p) { console.warn('MISIONES: no hay lugar para enterrar en', mapaId); return; }
  PUNTOS_MIS.push(Object.assign({ mapa: mapaId, x: p[0], y: p[1] }, o));
}
function puntosActivos() { return PUNTOS_MIS.filter(p => p.mapa === S.mapa && !S.flags['punto_' + p.id] && p.activo()); }
function puntoCercano() {
  let mejor = null;
  for (const p of puntosActivos()) { const d = Math.abs(p.x - S.x) + Math.abs(p.y - S.y); if (!mejor || d < mejor.d) mejor = { p, d }; }
  return mejor && mejor.d <= 12 ? mejor : null;
}
let _bip = { mapa: null, d: 99 };
function misionPaso() {
  if (S.flags.termoPasos > 0) S.flags.termoPasos--;
  const aca = puntosActivos().find(p => p.x === S.x && p.y === S.y);
  if (aca) return async () => {
    S.flags['punto_' + aca.id] = true;
    await decir(tieneObj('detector') ? '¡BIIIIIIP! ¡El DETECTOR suena sin parar! Felipe escarba en el piso...' : 'Felipe ve algo que brilla entre la tierra y escarba...');
    await aca.encontrar();
    guardar();
  };
  if (!tieneObj('detector')) return null;
  const c = puntoCercano();
  if (!c || c.d > 3) { if (_bip.mapa === S.mapa) _bip.d = 99; return null; }
  if (_bip.mapa === S.mapa && c.d >= _bip.d) { _bip.d = c.d; return null; }
  _bip = { mapa: S.mapa, d: c.d };
  return async () => { await decir(c.d <= 1 ? '¡BIIIP! ¡El DETECTOR suena fuertísimo! Está acá al lado.' : '¡BIP... BIP! El DETECTOR suena. Hay algo enterrado cerca.', { auto: 60 }); };
}

// =====================================================================================
// ===== Las misiones =====
// =====================================================================================
const MISIONES = [
  { id: 'pirucha', nombre: 'LA VIZCACHA PERDIDA', lugar: 'VILLA SERRANA (Córdoba)',
    pista: ['Don Ramón, el criador de Villa Serrana, necesita ayuda.', 'Buscá a PIRUCHA, la vizcachita de Don Ramón. Se escapó hacia la QUEBRADA DEL CONDORITO.', '¡Encontraste a Pirucha! Volvé a Villa Serrana con Don Ramón.'] },
  { id: 'luzmala', nombre: 'LA LEYENDA DE LA LUZ MALA', lugar: 'TAFÍ DEL VALLE (Tucumán)',
    pista: ['Doña Rosa, la coplera de Tafí del Valle, conoce una leyenda.', 'De noche se ven tres LUCES en los VALLES CALCHAQUÍES. Andá a mirarlas de cerca.', '¡Viste la verdad de la Luz Mala! Contale a Doña Rosa en Tafí del Valle.'] },
  { id: 'fosiles', nombre: 'FÓSILES DEL DESIERTO', lugar: 'VALLE FÉRTIL (San Juan)',
    pista: ['La Dra. Ischi, paleontóloga de Valle Fértil, busca ayudantes.', 'Usá el DETECTOR para encontrar 3 fósiles: dos en TALAMPAYA y uno en la TRAVESÍA SANJUANINA.', '¡Tenés los 3 fósiles! Llevalos a la Dra. Ischi en Valle Fértil.'] },
  { id: 'vasija', nombre: 'EL TESORO DE QUILMES', lugar: 'RUINAS DE QUILMES (Tucumán)',
    pista: ['Un arqueólogo en las RUINAS DE QUILMES perdió algo muy valioso.', 'Encontrá la VASIJA ANTIGUA enterrada en las Ruinas de Quilmes. Con el DETECTOR es más fácil.', '¡Encontraste la vasija! Devolvésela al arqueólogo de las Ruinas de Quilmes.'] },
  { id: 'lobizon', nombre: 'EL LOBIZÓN DEL ESTERO', lugar: 'VILLA CAMALOTE (Litoral)',
    pista: ['Don Cirilo, el pescador de Villa Camalote, escuchó aullidos raros.', 'Algo aúlla entre la niebla de los ESTEROS DEL IBERÁ. Buscá qué es.', '¡Resolviste el misterio del lobizón! Contale a Don Cirilo en Villa Camalote.'] },
  { id: 'amatistas', nombre: 'LAS AMATISTAS GIGANTES', lugar: 'PUERTO WANDA (Misiones)',
    pista: ['El minero Beto, de Puerto Wanda, perdió su mejor hallazgo.', 'Encontrá 3 AMATISTAS GIGANTES enterradas en las MINAS DE WANDA. Necesitás el DETECTOR.', '¡Tenés las 3 amatistas! Llevaselas al minero de Puerto Wanda.'] },
  { id: 'extranas', nombre: 'CRIATURAS EXTRAÑAS', lugar: 'BARILOCHE (Río Negro)',
    pista: ['El Dr. Moreno, investigador de Bariloche, estudia criaturas raras.', 'Atrapá 5 criaturas de tipo FANTASMA distintas y mostráselo al Dr. Moreno en Bariloche.', '¡Ya tenés 5 criaturas FANTASMA! Volvé con el Dr. Moreno en Bariloche.'] },
  { id: 'pichon', nombre: 'EL PICHÓN PERDIDO', lugar: 'PUERTO MADRYN (Chubut)',
    pista: ['La guardafauna de Puerto Madryn está preocupada.', 'Un pichón de PINGUINOIDE se perdió en la PENÍNSULA VALDÉS. ¡Encontralo!', '¡Encontraste al pichón! Volvé con la guardafauna de Puerto Madryn.'] },
  { id: 'carta', nombre: 'UNA CARTA PARA TILCARA', lugar: 'SUSQUES (Jujuy)',
    pista: ['Una abuela de Susques necesita un favor.', 'Llevale la CARTA de la abuela a su nieta, que vive en TILCARA.', ''] },
];

// ---------- 1. LA VIZCACHA PERDIDA (Córdoba) ----------
ponerNPC('serrana', 'medio', { id: 'mis_ramon', pal: PAL.abuelo, hablar: async () => {
  const e = misEstado('pirucha');
  if (e === 'fin') { await decir('DON RAMÓN: ¡Pirucha está feliz de nuevo en casa! ¿Cómo anda el PUMITA? Cuidámelo, eh.'); return; }
  if (e === 2) {
    await decir('DON RAMÓN: ¡PIRUCHA! ¡Mi vizcachita! ¡La encontraste! ¡Gracias, gracias, Felipe!');
    await decir('DON RAMÓN: Te quiero dar algo especial. En el criadero nació este cachorro de puma. Es tranquilito pero valiente... y tiene algo que muy pocos tienen.');
    await darCriaturaEspecial('pumita', 15, { oculta: true });
    misPoner('pirucha', 'fin'); guardar(); return;
  }
  if (e === 1) { await decir('DON RAMÓN: Pirucha tiene un collarcito rojo. Se escapó para el lado de la QUEBRADA DEL CONDORITO, al sur de las Sierras...'); return; }
  await decir('DON RAMÓN: Ay, Felipe... Soy criador de vizcachas. Mi preferida, PIRUCHA, se escapó anoche.');
  await decir('DON RAMÓN: Las vizcachas juntan cosas brillantes, y seguro se fue detrás de algo que brillaba en la QUEBRADA DEL CONDORITO.');
  if (await siNo('¿Ayudás a Don Ramón a encontrar a Pirucha?')) { misPoner('pirucha', 1); await decir('DON RAMÓN: ¡Gracias! La quebrada está al SUR de las Sierras de Córdoba. Anotalo en tus MISIONES.'); guardar(); }
} });
ponerNPC('quebrada', 'lejos', { id: 'mis_pirucha', criatura: 'vizcachita', tam: 26, visible: () => misEstado('pirucha') === 1, hablar: async () => {
  await decir('Una VIZCACHITA con un collarcito rojo... ¡Es PIRUCHA! Está escondiendo una piedrita brillante.');
  await decir('Pirucha te mira, suelta la piedrita y se sube a la mochila de Felipe. ¡Quiere volver a casa!');
  misPoner('pirucha', 2); guardar();
} });

// ---------- 2. LA LEYENDA DE LA LUZ MALA (Tucumán) ----------
ponerNPC('tafi', 'medio', { id: 'mis_rosa', pal: PAL.coplera, hablar: async () => {
  const e = misEstado('luzmala');
  if (e === 'fin') { await decir('DOÑA ROSA: Ahora la Luz Mala ya no asusta a nadie: es tu amiga. ¡Esa sí que es una copla nueva!'); return; }
  if (e === 2) {
    await decir('DOÑA ROSA: ¿Una ÁNIMAURA que brillaba distinto? ¡Entonces la Luz Mala era una criatura que se había perdido!');
    await decir('DOÑA ROSA: Gracias por animarte, Felipe. Tomá: esta vela era de mi abuela, y dicen que ilumina el camino de las ánimas.');
    await recibirObj('velaAnima'); S.plata = (S.plata || 0) + 2000; await decir(`¡Y ${plataTxt(2000)} para el viaje!`);
    misPoner('luzmala', 'fin'); guardar(); return;
  }
  if (e === 1) { await decir('DOÑA ROSA: Las tres luces aparecen en los VALLES CALCHAQUÍES. Dicen que la tercera es la más grande...'); return; }
  await decir('DOÑA ROSA: ♪ Cuando la noche se pone oscura, en el valle brilla una luz... ♪');
  await decir('DOÑA ROSA: Es la LUZ MALA, Felipe. En los VALLES CALCHAQUÍES aparecen tres luces que engañan a los viajeros.');
  await decir('DOÑA ROSA: Nadie se anima a acercarse. ¿Vos te animás a averiguar qué son?');
  if (await siNo('¿Investigás la leyenda de la Luz Mala?')) { misPoner('luzmala', 1); await decir('DOÑA ROSA: ¡Qué valiente! Andá a los VALLES CALCHAQUÍES y acercate a las luces.'); guardar(); }
} });
for (const i of [1, 2, 3]) {
  ponerNPC('calchaqui', i === 1 ? 'medio' : 'lejos', { id: 'mis_luz' + i, criatura: 'farolito', tam: i === 3 ? 34 : 22,
    visible: () => misEstado('luzmala') === 1 && !S.flags['luz' + i] && (i < 3 || (S.flags.luz1 && S.flags.luz2)),
    hablar: async () => {
      if (i < 3) {
        S.flags['luz' + i] = true;
        await decir(`Una lucecita verde flota... Felipe se acerca y ¡FIUUU! se apaga y se va volando.`);
        await decir(S.flags.luz1 && S.flags.luz2 ? 'Las dos luces se fueron para el mismo lado. ¡Ahora se ve una TERCERA luz, más grande!' : 'Quedan más luces en el valle...');
        guardar(); return;
      }
      await decir('La tercera luz es enorme... ¡No es una luz! ¡Es una criatura de fuego verde que recita versos!');
      if (!S.equipo.some(m => m.ps > 0)) { await decir('Tus criaturas no tienen energía. ¡Curalas primero!'); return; }
      const r = await batalla({ salvaje: ['animaura', 32], shiny: true, oculta: true });
      if (r === 'atrapado' || r === 'gana') {
        S.flags.luz3 = true; misPoner('luzmala', 2);
        await decir(r === 'atrapado' ? '¡Atrapaste a la LUZ MALA! Era un ÁNIMAURA shiny que se había perdido.' : 'La criatura de fuego verde se calmó y se fue volando tranquila. ¡La Luz Mala ya no va a asustar más!');
        guardar();
      }
    } });
}

// ---------- 3. FÓSILES DEL DESIERTO (San Juan) ----------
const FOSILES = [['fosilCraneo', 'talampaya'], ['fosilCaparazon', 'talampaya'], ['fosilAmbar', 'travesia']];
ponerNPC('vallefertil', 'medio', { id: 'mis_ischi', pal: PAL.geologa, hablar: async () => {
  const e = misEstado('fosiles');
  if (e === 'fin') { await decir('DRA. ISCHI: Los fósiles están en el museo de San Juan. ¡Y las criaturas que revivimos están felices con vos!'); return; }
  if (e === 2) {
    await decir('DRA. ISCHI: ¡Los TRES fósiles! ¡Esto es un descubrimiento histórico!');
    await decir('DRA. ISCHI: En mi laboratorio tengo una máquina que despierta a las criaturas que quedaron dormidas en los fósiles. ¡Mirá!');
    for (const k of ['fosilCraneo', 'fosilCaparazon', 'fosilAmbar']) sacarObj(k);
    for (let i = 0; i < 3; i++) { ui.flash = 1; await esperar(3); ui.flash = 0; await esperar(3); }
    await darCriaturaEspecial('patagon', 25, { oculta: true });
    await darCriaturaEspecial('glyptopampa', 25, { oculta: true });
    await darCriaturaEspecial('pebbleby', 25, { oculta: true });
    await decir('DRA. ISCHI: El DETECTOR quedátelo. Seguro hay más cosas enterradas por la Argentina...');
    misPoner('fosiles', 'fin'); guardar(); return;
  }
  if (e === 1) { await decir(`DRA. ISCHI: Llevás ${FOSILES.filter(([k]) => tieneObj(k)).length} de 3 fósiles. Dos están en TALAMPAYA y uno en la TRAVESÍA SANJUANINA. ¡El DETECTOR pita cuando estás cerca!`); return; }
  await decir('DRA. ISCHI: ¡Hola! Soy paleontóloga: estudio fósiles de criaturas de hace millones de años.');
  await decir('DRA. ISCHI: Mi detector encontró señales de TRES fósiles: dos en TALAMPAYA y uno en la TRAVESÍA SANJUANINA. Pero yo ya no puedo caminar tanto...');
  if (await siNo('¿Ayudás a la Dra. Ischi a buscar fósiles?')) {
    misPoner('fosiles', 1);
    await recibirObj('detector');
    await decir('DRA. ISCHI: Cuando el DETECTOR pita, hay algo enterrado cerca. ¡Caminá por ahí hasta pisarlo! También lo podés usar desde la MOCHILA.');
    guardar();
  }
} });
for (const [k, mapa] of FOSILES) enterrar(mapa, { id: 'fosil_' + k, activo: () => misEstado('fosiles') === 1, encontrar: async () => {
  await recibirObj(k);
  if (FOSILES.every(([f]) => tieneObj(f))) { misPoner('fosiles', 2); await decir('¡Felipe encontró los TRES fósiles! Hay que llevárselos a la Dra. Ischi en Valle Fértil.'); }
} });

// ---------- 4. EL TESORO DE QUILMES (Tucumán) ----------
ponerNPC('quilmes', 'medio', { id: 'mis_arqueologo', pal: PAL.ayudante, hablar: async () => {
  const e = misEstado('vasija');
  if (e === 'fin') { await decir('ARQUEÓLOGO: La vasija ya está en el museo, para que todos la conozcan. ¡Que el amuleto te traiga suerte!'); return; }
  if (e === 2) {
    await decir('ARQUEÓLOGO: ¡La VASIJA! ¡Está entera! Tiene cientos de años: la hicieron los pueblos que vivían en esta ciudad de piedra.');
    sacarObj('vasija');
    await decir('ARQUEÓLOGO: Va a ir al museo para que la vea todo el mundo. Y a vos te doy esto, para agradecerte:');
    await recibirObj('amuletoSuerte');
    await decir('ARQUEÓLOGO: Con el AMULETO DE LA SUERTE, los entrenadores te van a pagar más cuando les ganes.');
    misPoner('vasija', 'fin'); guardar(); return;
  }
  if (e === 1) { await decir(tieneObj('detector') ? 'ARQUEÓLOGO: La vasija tiene que estar enterrada por acá, entre las ruinas. ¡Fijate qué dice el DETECTOR!' : 'ARQUEÓLOGO: Con un DETECTOR la encontrarías rápido. La DRA. ISCHI de VALLE FÉRTIL tiene uno... O buscá caminando por todas las ruinas.'); return; }
  await decir('ARQUEÓLOGO: Estas son las RUINAS DE QUILMES: hace mucho fue una ciudad enorme de piedra.');
  await decir('ARQUEÓLOGO: Encontré una VASIJA ANTIGUA, pero una tormenta de viento la tapó de tierra y no sé dónde quedó...');
  if (await siNo('¿Buscás la vasija perdida?')) { misPoner('vasija', 1); await decir('ARQUEÓLOGO: ¡Gracias! Tiene que estar enterrada en algún lugar de las ruinas.'); guardar(); }
} });
enterrar('quilmes', { id: 'vasija', activo: () => misEstado('vasija') === 1, encontrar: async () => {
  await recibirObj('vasija'); misPoner('vasija', 2);
  await decir('¡Es la VASIJA ANTIGUA! Hay que devolvérsela al arqueólogo.');
} });

// ---------- 5. EL LOBIZÓN DEL ESTERO (Litoral) ----------
ponerNPC('villa', 'medio', { id: 'mis_cirilo', pal: PAL.pescador, hablar: async () => {
  const e = misEstado('lobizon');
  if (e === 'fin') { await decir('DON CIRILO: Desde que resolviste lo del lobizón, duermo como un tronco. ¡Gracias, gurí!'); return; }
  if (e === 2) {
    await decir('DON CIRILO: ¿Un HOWLUP que le aullaba a la luna entre la niebla? ¡Y yo que pensaba que era el lobizón de la leyenda!');
    await decir('DON CIRILO: Tomá, esta piedra la saqué del fondo del estero. Brilla de noche, como los ojos del lobizón...');
    await recibirObj('piedraNoche'); S.plata = (S.plata || 0) + 1500; await decir(`¡Y ${plataTxt(1500)}!`);
    misPoner('lobizon', 'fin'); guardar(); return;
  }
  if (e === 1) { await decir('DON CIRILO: Los aullidos vienen de los ESTEROS DEL IBERÁ, donde hay más niebla. ¡Andá con cuidado!'); return; }
  await decir('DON CIRILO: Gurí, ¿sabés la leyenda del LOBIZÓN? Dicen que el séptimo hijo varón se transforma las noches de luna llena...');
  await decir('DON CIRILO: Y estas noches se escuchan AULLIDOS en los ESTEROS DEL IBERÁ. ¡No puedo ni salir a pescar!');
  if (await siNo('¿Investigás los aullidos del estero?')) { misPoner('lobizon', 1); await decir('DON CIRILO: ¡Sos muy valiente! Los esteros están cruzando la ruta, entre la niebla.'); guardar(); }
} });
ponerNPC('ruta2', 'lejos', { id: 'mis_lobizon', criatura: 'howlup', tam: 32, visible: () => misEstado('lobizon') === 1, hablar: async () => {
  await decir('¡AUUUUUUU! Entre la niebla, una criatura le aúlla a la luna... ¡Es un HOWLUP con un brillo raro! ¡Te ataca!');
  if (!S.equipo.some(m => m.ps > 0)) { await decir('Tus criaturas no tienen energía. ¡Curalas primero!'); return; }
  const r = await batalla({ salvaje: ['howlup', 30], shiny: true, oculta: true });
  if (r === 'atrapado' || r === 'gana') {
    misPoner('lobizon', 2);
    await decir(r === 'atrapado' ? '¡Atrapaste al "lobizón"! Era un HOWLUP shiny. Contale a Don Cirilo.' : 'El HOWLUP se calmó y se fue al monte. ¡Se terminaron los aullidos! Contale a Don Cirilo.');
    guardar();
  }
} });

// ---------- 6. LAS AMATISTAS GIGANTES (Misiones) ----------
ponerNPC('puerto', 'medio', { id: 'mis_minero', pal: PAL.beto, hablar: async () => {
  const e = misEstado('amatistas');
  if (e === 'fin') { await decir('MINERO BETO: ¡Las amatistas brillan en la vidriera de Puerto Wanda! Todos vienen a verlas.'); return; }
  if (e === 2) {
    await decir('MINERO BETO: ¡Las TRES amatistas gigantes! ¡Ni yo las encontraba!');
    sacarObj('amatista');
    await decir('MINERO BETO: Adentro de una había un GEODÍN dormido. Y mirá qué colores tiene... ¡Es para vos!');
    await darCriaturaEspecial('geodin', 28, { shiny: true, oculta: true });
    misPoner('amatistas', 'fin'); guardar(); return;
  }
  if (e === 1) { await decir(tieneObj('detector') ? `MINERO BETO: Llevás ${S.bolsa.amatista || 0} de 3. Están enterradas en las MINAS DE WANDA.` : 'MINERO BETO: Sin un DETECTOR no las vas a encontrar. La DRA. ISCHI de VALLE FÉRTIL tiene uno.'); return; }
  await decir('MINERO BETO: Trabajo en las MINAS DE WANDA desde chico. Encontré TRES AMATISTAS GIGANTES, pero hubo un derrumbe y quedaron tapadas.');
  if (await siNo('¿Buscás las amatistas en las Minas de Wanda?')) { misPoner('amatistas', 1); await decir(tieneObj('detector') ? 'MINERO BETO: ¡Tenés un DETECTOR! Con eso las encontrás seguro.' : 'MINERO BETO: Vas a necesitar un DETECTOR. Dicen que una paleontóloga de VALLE FÉRTIL tiene uno.'); guardar(); }
} });
for (const i of [1, 2, 3]) enterrar('minas', { id: 'amatista' + i, activo: () => misEstado('amatistas') === 1 && tieneObj('detector'), encontrar: async () => {
  await recibirObj('amatista');
  if ((S.bolsa.amatista || 0) >= 3) { misPoner('amatistas', 2); await decir('¡Las TRES amatistas gigantes! Hay que llevárselas al minero de Puerto Wanda.'); }
} });

// ---------- 7. CRIATURAS EXTRAÑAS (Bariloche) ----------
function fantasmasAtrapados() { const r = registro(); return Object.keys(ESPECIES).filter(id => r.a[id] && ESPECIES[id].tipos.includes('FANTASMA')).length; }
ponerNPC('bariloche', 'medio', { id: 'mis_moreno', pal: PAL.ayudante, hablar: async () => {
  anotarEquipo();
  const e = misEstado('extranas');
  if (e === 'fin') { await decir('DR. MORENO: Gracias a tus datos escribí un libro: "Criaturas Fantasma de la Argentina". ¡Salís en la tapa!'); return; }
  if (e === 1 && fantasmasAtrapados() >= 5) {
    await decir(`DR. MORENO: ¡${fantasmasAtrapados()} criaturas FANTASMA distintas! ¡Con esto termino mi investigación!`);
    await decir('DR. MORENO: Descubrí que las criaturas Fantasma pueden compartir su habilidad con otras. Te regalo mi invento:');
    await recibirObj(OBJETOS.copiarHab ? 'copiarHab' : 'caramelo');
    S.plata = (S.plata || 0) + 3000; await decir(`¡Y ${plataTxt(3000)} de beca de investigación!`);
    misPoner('extranas', 'fin'); guardar(); return;
  }
  if (e === 1) { await decir(`DR. MORENO: Llevás ${fantasmasAtrapados()} de 5 criaturas FANTASMA distintas atrapadas. Buscá en lugares oscuros, mansiones y de noche...`); return; }
  await decir('DR. MORENO: Soy investigador de criaturas extrañas. Ahora estudio las de tipo FANTASMA: nadie sabe bien de dónde vienen.');
  if (await siNo('¿Ayudás al Dr. Moreno con su investigación?')) { misPoner('extranas', 1); await decir('DR. MORENO: ¡Excelente! Atrapá 5 criaturas FANTASMA distintas y vení a mostrármelas. Las cuento en tu REGISTRO.'); guardar(); }
} });

// ---------- 8. EL PICHÓN PERDIDO (Chubut) ----------
ponerNPC('madryn', 'medio', { id: 'mis_guardafauna', pal: PAL.guarda, hablar: async () => {
  const e = misEstado('pichon');
  if (e === 'fin') { await decir('GUARDAFAUNA: El pichón ya nada con su familia. ¡Y la ORCUB te quiere un montón!'); return; }
  if (e === 2) {
    await decir('GUARDAFAUNA: ¡El pichón de PINGUINOIDE! ¡Está sano y salvo! Ya lo llevo con su familia.');
    await decir('GUARDAFAUNA: En el centro de rescate cuidamos a una ORCUB que se quedó sin manada. Se encariñó con vos cuando te vio... ¿La adoptás?');
    await darCriaturaEspecial('orcub', 30, { oculta: true });
    misPoner('pichon', 'fin'); guardar(); return;
  }
  if (e === 1) { await decir('GUARDAFAUNA: El pichón se perdió en la PENÍNSULA VALDÉS, la ruta que sale de Puerto Madryn. ¡Es chiquito y no sabe nadar todavía!'); return; }
  await decir('GUARDAFAUNA: ¡Ayuda! Cuido a los pingüinos de la costa, y un pichón de PINGUINOIDE se escapó de la colonia.');
  if (await siNo('¿Buscás al pichón perdido?')) { misPoner('pichon', 1); await decir('GUARDAFAUNA: ¡Gracias! Se fue para la PENÍNSULA VALDÉS.'); guardar(); }
} });
ponerNPC('ruta16', 'lejos', { id: 'mis_pichon', criatura: 'pinguinoide', tam: 24, visible: () => misEstado('pichon') === 1, hablar: async () => {
  await decir('Un pichón de PINGUINOIDE tiembla solito entre las piedras... ¡Pío, pío!');
  await decir('Felipe lo envuelve en su campera. ¡El pichón se queda dormido calentito!');
  misPoner('pichon', 2); guardar();
} });

// ---------- 9. UNA CARTA PARA TILCARA (Jujuy) ----------
ponerNPC('susques', 'medio', { id: 'mis_abuela', pal: PAL.rosa, hablar: async () => {
  const e = misEstado('carta');
  if (e === 'fin') { await decir('ABUELA: ¡Mi nieta me mandó un mensaje! Dice que le llegó la carta. ¡Gracias, m\'hijo!'); return; }
  if (e === 1) { await decir('ABUELA: Mi nieta vive en TILCARA, en la Quebrada. Dale la CARTA, ¿sí?'); return; }
  await decir('ABUELA: Ay, m\'hijo... Le escribí una carta a mi nieta, que vive en TILCARA. Pero el correo no sube hasta la Puna.');
  if (await siNo('¿Le llevás la carta a la nieta en Tilcara?')) { misPoner('carta', 1); await recibirObj('carta'); await decir('ABUELA: ¡Gracias! Que la Pachamama te cuide en el camino.'); guardar(); }
} });
ponerNPC('tilcara', 'medio', { id: 'mis_nieta', pal: PAL.nena, hablar: async () => {
  const e = misEstado('carta');
  if (e === 'fin') { await decir('NIETA: ¿El termo te sirve? Mi abuela hace el mejor mate cocido de toda la Puna.'); return; }
  if (e !== 1) { await decir('NIETA: Extraño mucho a mi abuela. Vive en SUSQUES, allá arriba en la Puna.'); return; }
  await decir('NIETA: ¿Una CARTA? ¡Es de mi abuela! "Querida nieta, te extraño. Te mando el termo de la familia con este chico tan amable..."');
  sacarObj('carta');
  await decir('NIETA: ¡Ja! La abuela quiere que el termo lo tengas vos. Dice que el que ayuda a los demás siempre tiene que tener mate calentito.');
  await recibirObj('termo');
  await decir('NIETA: Usalo desde la MOCHILA: cura a todo tu equipo. Después de caminar un rato se vuelve a llenar.');
  misPoner('carta', 'fin'); guardar();
} });

// ---------- Libreta de MISIONES (menú) ----------
function misCompletas() { return MISIONES.filter(m => misEstado(m.id) === 'fin').length; }
async function premioExplorador() {
  if (S.flags.medallaExplorador || misCompletas() < MISIONES.length) return;
  S.flags.medallaExplorador = true;
  await decir('¡RIIING! PROFE CEIBO: ¡Felipe! Me contaron que ayudaste a gente de TODA la Argentina. ¡Completaste todas las misiones!');
  await recibirObj('medallaExplorador');
  await recibirObj('boleadoraMaestra', 3);
  await decir('PROFE CEIBO: Y un cóndor de la cordillera quiere viajar con vos. Dice que solo acompaña a los grandes exploradores...');
  await darCriaturaEspecial('condorito', 40, { shiny: true, oculta: true });
  guardar();
}
async function pantallaMisiones() {
  await premioExplorador();
  while (true) {
    const filas = MISIONES.map(mi => {
      const e = misEstado(mi.id);
      const fin = e === 'fin', paso = fin ? 0 : e === 2 ? 2 : e === 1 ? 1 : 0;
      return {
        txt: e === undefined ? '¿? ALGUIEN NECESITA AYUDA' : mi.nombre,
        der: fin ? '✓ LISTA' : e ? 'EN CURSO' : 'NUEVA',
        sub: mi.lugar,
        desc: fin ? '¡Misión cumplida!' : mi.pista[paso] || mi.pista[1],
      };
    });
    const i = await listaScroll(`MISIONES · ${misCompletas()} de ${MISIONES.length} cumplidas`, filas);
    if (i < 0) return;
  }
}
