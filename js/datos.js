'use strict';
// ===== Tipos =====
// Los 18 tipos (como en el diseño de Felipe)
const COLOR_TIPO = {
  NORMAL: '#a8a878', FUEGO: '#f08030', AGUA: '#6890f0', PLANTA: '#78c850', ELECTRICO: '#e0b820', HIELO: '#88d0d0',
  LUCHA: '#c03028', VENENO: '#a040a0', TIERRA: '#d8b050', VOLADOR: '#a890f0', PSIQUICO: '#f85888', BICHO: '#a8b820',
  ROCA: '#b8a038', FANTASMA: '#705898', DRAGON: '#7038f8', SINIESTRO: '#705848', ACERO: '#a0a0c0', HADA: '#e898c8',
};
const NOMBRE_TIPO = {
  NORMAL: 'NORMAL', FUEGO: 'FUEGO', AGUA: 'AGUA', PLANTA: 'PLANTA', ELECTRICO: 'ELÉCTRICO', HIELO: 'HIELO',
  LUCHA: 'LUCHA', VENENO: 'VENENO', TIERRA: 'TIERRA', VOLADOR: 'VOLADOR', PSIQUICO: 'PSÍQUICO', BICHO: 'BICHO',
  ROCA: 'ROCA', FANTASMA: 'FANTASMA', DRAGON: 'DRAGÓN', SINIESTRO: 'SINIESTRO', ACERO: 'ACERO', HADA: 'HADA',
};
function nombreTipo(t) { return NOMBRE_TIPO[t] || t; }
// EFIC[atacante][defensor] (lo que no figura vale 1)
const EFIC = {
  NORMAL: { ROCA: 0.5, ACERO: 0.5, FANTASMA: 0 },
  FUEGO: { PLANTA: 2, HIELO: 2, BICHO: 2, ACERO: 2, FUEGO: 0.5, AGUA: 0.5, ROCA: 0.5, DRAGON: 0.5 },
  AGUA: { FUEGO: 2, TIERRA: 2, ROCA: 2, AGUA: 0.5, PLANTA: 0.5, DRAGON: 0.5 },
  PLANTA: { AGUA: 2, TIERRA: 2, ROCA: 2, FUEGO: 0.5, PLANTA: 0.5, VENENO: 0.5, VOLADOR: 0.5, BICHO: 0.5, DRAGON: 0.5, ACERO: 0.5 },
  ELECTRICO: { AGUA: 2, VOLADOR: 2, ELECTRICO: 0.5, PLANTA: 0.5, DRAGON: 0.5, TIERRA: 0 },
  HIELO: { PLANTA: 2, TIERRA: 2, VOLADOR: 2, DRAGON: 2, FUEGO: 0.5, AGUA: 0.5, HIELO: 0.5, ACERO: 0.5 },
  LUCHA: { NORMAL: 2, HIELO: 2, ROCA: 2, SINIESTRO: 2, ACERO: 2, VENENO: 0.5, VOLADOR: 0.5, PSIQUICO: 0.5, BICHO: 0.5, HADA: 0.5, FANTASMA: 0 },
  VENENO: { PLANTA: 2, HADA: 2, VENENO: 0.5, TIERRA: 0.5, ROCA: 0.5, FANTASMA: 0.5, ACERO: 0 },
  TIERRA: { FUEGO: 2, ELECTRICO: 2, VENENO: 2, ROCA: 2, ACERO: 2, PLANTA: 0.5, BICHO: 0.5, VOLADOR: 0 },
  VOLADOR: { PLANTA: 2, LUCHA: 2, BICHO: 2, ELECTRICO: 0.5, ROCA: 0.5, ACERO: 0.5 },
  PSIQUICO: { LUCHA: 2, VENENO: 2, PSIQUICO: 0.5, ACERO: 0.5, SINIESTRO: 0 },
  BICHO: { PLANTA: 2, PSIQUICO: 2, SINIESTRO: 2, FUEGO: 0.5, LUCHA: 0.5, VENENO: 0.5, VOLADOR: 0.5, FANTASMA: 0.5, ACERO: 0.5, HADA: 0.5 },
  ROCA: { FUEGO: 2, HIELO: 2, VOLADOR: 2, BICHO: 2, LUCHA: 0.5, TIERRA: 0.5, ACERO: 0.5 },
  FANTASMA: { PSIQUICO: 2, FANTASMA: 2, SINIESTRO: 0.5, NORMAL: 0 },
  DRAGON: { DRAGON: 2, ACERO: 0.5, HADA: 0 },
  SINIESTRO: { PSIQUICO: 2, FANTASMA: 2, LUCHA: 0.5, SINIESTRO: 0.5, HADA: 0.5 },
  ACERO: { HIELO: 2, ROCA: 2, HADA: 2, FUEGO: 0.5, AGUA: 0.5, ELECTRICO: 0.5, ACERO: 0.5 },
  HADA: { LUCHA: 2, DRAGON: 2, SINIESTRO: 2, FUEGO: 0.5, VENENO: 0.5, ACERO: 0.5 },
};
function eficacia(tipoAtaque, tiposDefensor) {
  const r = tiposDefensor.reduce((a, d) => a * ((EFIC[tipoAtaque] || {})[d] ?? 1), 1);
  // Pedido de Felipe (04/12/2026): las criaturas AGUA/VENENO (familia de Ajolodo) NO son débiles a TIERRA
  if (tipoAtaque === 'TIERRA' && tiposDefensor.includes('AGUA') && tiposDefensor.includes('VENENO')) return Math.min(r, 1);
  return r;
}

// ===== Movimientos =====
// ef: 'atk-' baja ataque rival, 'def-' baja defensa rival, 'def+' sube defensa propia, 'cura' recupera 50%
const MOVS = {
  embestida: { nombre: 'Embestida', tipo: 'NORMAL', pot: 40, prec: 100, pp: 35 },
  aranazo: { nombre: 'Arañazo', tipo: 'NORMAL', pot: 40, prec: 100, pp: 35 },
  pique: { nombre: 'Pique', tipo: 'NORMAL', pot: 40, prec: 100, pp: 30, prio: 1 },
  grunido: { nombre: 'Gruñido', tipo: 'NORMAL', pot: 0, prec: 100, pp: 40, ef: 'atk-' },
  coletazo: { nombre: 'Coletazo', tipo: 'NORMAL', pot: 0, prec: 100, pp: 30, ef: 'def-' },
  chillido: { nombre: 'Chillido', tipo: 'NORMAL', pot: 0, prec: 100, pp: 40, ef: 'atk-' },
  bolita: { nombre: 'Bolita', tipo: 'NORMAL', pot: 0, prec: 100, pp: 30, ef: 'def+' },
  matecito: { nombre: 'Matecito', tipo: 'PLANTA', pot: 0, prec: 100, pp: 10, ef: 'cura' },
  yerbazo: { nombre: 'Yerbazo', tipo: 'PLANTA', pot: 40, prec: 100, pp: 25 },
  hojarasca: { nombre: 'Hojarasca', tipo: 'PLANTA', pot: 60, prec: 95, pp: 20 },
  brasita: { nombre: 'Brasita', tipo: 'FUEGO', pot: 40, prec: 100, pp: 25 },
  fogon: { nombre: 'Fogón', tipo: 'FUEGO', pot: 60, prec: 95, pp: 20 },
  burbujas: { nombre: 'Burbujas', tipo: 'AGUA', pot: 40, prec: 100, pp: 25 },
  chapuzon: { nombre: 'Chapuzón', tipo: 'AGUA', pot: 60, prec: 95, pp: 20 },
  revolcon: { nombre: 'Revolcón', tipo: 'TIERRA', pot: 40, prec: 100, pp: 25 },
  picotazo: { nombre: 'Picotazo', tipo: 'VOLADOR', pot: 35, prec: 100, pp: 35 },
  rasante: { nombre: 'Rasante', tipo: 'VOLADOR', pot: 55, prec: 95, pp: 20 },
  mordisco: { nombre: 'Mordisco', tipo: 'SINIESTRO', pot: 60, prec: 100, pp: 25, muerde: true },
  // --- nuevos (v2) ---
  semillazo: { nombre: 'Semillazo', tipo: 'PLANTA', pot: 80, prec: 100, pp: 15 },
  raizon: { nombre: 'Raizón', tipo: 'PLANTA', pot: 100, prec: 90, pp: 10 },
  chispa: { nombre: 'Chispa', tipo: 'FUEGO', pot: 40, prec: 100, pp: 25 },
  lavazo: { nombre: 'Lavazo', tipo: 'FUEGO', pot: 85, prec: 100, pp: 15 },
  erupcion: { nombre: 'Erupción', tipo: 'FUEGO', pot: 100, prec: 85, pp: 5 },
  coletazo_agua: { nombre: 'Remolino', tipo: 'AGUA', pot: 80, prec: 100, pp: 15 },
  torrente: { nombre: 'Torrente', tipo: 'AGUA', pot: 100, prec: 85, pp: 5 },
  aliento: { nombre: 'Aliento', tipo: 'DRAGON', pot: 60, prec: 100, pp: 20 },
  garra_dragon: { nombre: 'Zarpazo', tipo: 'DRAGON', pot: 80, prec: 100, pp: 15 },
  furia_dragon: { nombre: 'Furia', tipo: 'DRAGON', pot: 100, prec: 90, pp: 5 },
  mareo: { nombre: 'Mareo', tipo: 'PSIQUICO', pot: 50, prec: 100, pp: 25 },
  vision: { nombre: 'Visión', tipo: 'PSIQUICO', pot: 80, prec: 100, pp: 15 },
  barrazo: { nombre: 'Barrazo', tipo: 'TIERRA', pot: 65, prec: 95, pp: 20 },
  adobe: { nombre: 'Adobe', tipo: 'ROCA', pot: 0, prec: 100, pp: 20, ef: 'def+' },
  pedrada: { nombre: 'Pedrada', tipo: 'ROCA', pot: 50, prec: 90, pp: 15 },
  derrumbe: { nombre: 'Derrumbe', tipo: 'ROCA', pot: 75, prec: 90, pp: 10 },
  vuelo_alto: { nombre: 'Picada', tipo: 'VOLADOR', pot: 80, prec: 95, pp: 15 },
  acido: { nombre: 'Ácido', tipo: 'VENENO', pot: 40, prec: 100, pp: 30 },
  toxibomba: { nombre: 'Toxibomba', tipo: 'VENENO', pot: 80, prec: 100, pp: 10 },
  estallido: { nombre: 'Estallido', tipo: 'VENENO', pot: 100, prec: 85, pp: 5 },
  punetazo: { nombre: 'Puñetazo', tipo: 'LUCHA', pot: 50, prec: 100, pp: 25 },
  troncazo: { nombre: 'Troncazo', tipo: 'LUCHA', pot: 85, prec: 95, pp: 15 },
  rugido: { nombre: 'Rugido', tipo: 'PLANTA', pot: 90, prec: 100, pp: 10 },
  magma: { nombre: 'Magma', tipo: 'FUEGO', pot: 100, prec: 90, pp: 5 },
  // --- Litoral (v3) ---
  brillo: { nombre: 'Brillo', tipo: 'HADA', pot: 40, prec: 100, pp: 25 },
  encanto: { nombre: 'Encanto', tipo: 'HADA', pot: 0, prec: 100, pp: 20, ef: 'atk-' },
  polvo_lunar: { nombre: 'Polvo Lunar', tipo: 'HADA', pot: 70, prec: 100, pp: 15 },
  aguijon: { nombre: 'Aguijón', tipo: 'BICHO', pot: 40, prec: 100, pp: 30 },
  picadura: { nombre: 'Picadura', tipo: 'BICHO', pot: 60, prec: 100, pp: 20 },
  zumbido: { nombre: 'Zumbido', tipo: 'BICHO', pot: 0, prec: 100, pp: 30, ef: 'def-' },
  latigo_totora: { nombre: 'Látigo Totora', tipo: 'PLANTA', pot: 85, prec: 100, pp: 10 },
  // --- Selva Misionera (v4) ---
  seda: { nombre: 'Hilo de Seda', tipo: 'BICHO', pot: 0, prec: 95, pp: 40, ef: 'def-' },
  polvo_toxico: { nombre: 'Polvo Tóxico', tipo: 'VENENO', pot: 65, prec: 100, pp: 15 },
  filo_mica: { nombre: 'Filo de Mica', tipo: 'ROCA', pot: 90, prec: 95, pp: 10 },
  estallido_prisma: { nombre: 'Estallido Prisma', tipo: 'ROCA', pot: 90, prec: 100, pp: 10 },
  // --- Norte (v5) ---
  espinas: { nombre: 'Espinas', tipo: 'PLANTA', pot: 55, prec: 100, pp: 20 },
  remolino: { nombre: 'Remolino de Polvo', tipo: 'TIERRA', pot: 75, prec: 95, pp: 15 },
  susto: { nombre: 'Susto', tipo: 'FANTASMA', pot: 40, prec: 100, pp: 25 },
  silbido: { nombre: 'Silbido', tipo: 'FANTASMA', pot: 0, prec: 100, pp: 20, ef: 'atk-' },
  fuego_fatuo: { nombre: 'Fuego Fatuo', tipo: 'FUEGO', pot: 65, prec: 100, pp: 15 },
  payada: { nombre: 'Payada Espectral', tipo: 'FANTASMA', pot: 85, prec: 100, pp: 10 },
  // --- Puna (v6) ---
  escarcha: { nombre: 'Escarcha', tipo: 'HIELO', pot: 40, prec: 100, pp: 25 },
  granizo: { nombre: 'Granizo', tipo: 'HIELO', pot: 65, prec: 100, pp: 15 },
  rayo_hielo: { nombre: 'Rayo Hielo', tipo: 'HIELO', pot: 90, prec: 100, pp: 10 },
  ventisca: { nombre: 'Ventisca', tipo: 'HIELO', pot: 110, prec: 75, pp: 5 },
  nevada: { nombre: 'Nevada', tipo: 'HIELO', pot: 0, prec: 100, pp: 20, ef: 'def-' },
  // --- Gimnasios variados (v7) ---
  garra_metal: { nombre: 'Garra Metal', tipo: 'ACERO', pot: 50, prec: 95, pp: 30 },
  reflejo: { nombre: 'Reflejo', tipo: 'ACERO', pot: 75, prec: 100, pp: 15 },
  cabeza_hierro: { nombre: 'Cabeza de Hierro', tipo: 'ACERO', pot: 90, prec: 100, pp: 10 },
  alarido: { nombre: 'Alarido', tipo: 'FANTASMA', pot: 70, prec: 100, pp: 15 },
  // Región 5 (Somuncurá)
  emboscada: { nombre: 'Emboscada', tipo: 'SINIESTRO', pot: 70, prec: 100, pp: 20 },
  mordida_sombra: { nombre: 'Mordida Sombra', tipo: 'SINIESTRO', pot: 80, prec: 100, pp: 15, muerde: true },
  noche_cerrada: { nombre: 'Noche Cerrada', tipo: 'SINIESTRO', pot: 95, prec: 90, pp: 10 },
  luz_mala: { nombre: 'Luz Mala', tipo: 'FANTASMA', pot: 90, prec: 100, pp: 10 },
  colmillo_niebla: { nombre: 'Colmillo Niebla', tipo: 'FANTASMA', pot: 75, prec: 100, pp: 15, muerde: true },
  resplandor: { nombre: 'Resplandor', tipo: 'HADA', pot: 90, prec: 100, pp: 10 },
  // Diseños de Poly: línea de Andespectro y Umbracor
  tajo_espectral: { nombre: 'Tajo Espectral', tipo: 'FANTASMA', pot: 80, prec: 100, pp: 15, corta: true },
  tajo_abisal: { nombre: 'Tajo Abisal', tipo: 'SINIESTRO', pot: 85, prec: 95, pp: 10, corta: true },
  puno_hielo: { nombre: 'Puño Hielo', tipo: 'HIELO', pot: 75, prec: 100, pp: 15, punio: true },
  danza_espada: { nombre: 'Danza Espada', tipo: 'NORMAL', pot: 0, prec: 100, pp: 20, ef: 'atk++' },
  // Región 6 (Tierra del Fuego)
  rafaga_pluvial: { nombre: 'Ráfaga Pluvial', tipo: 'AGUA', pot: 75, prec: 95, pp: 15, lluviaSegura: true },
  disparo_lodo: { nombre: 'Disparo Lodo', tipo: 'TIERRA', pot: 55, prec: 95, pp: 15 },
  cola_acuatica: { nombre: 'Cola Acuática', tipo: 'AGUA', pot: 90, prec: 90, pp: 10 },
  terremoto: { nombre: 'Terremoto', tipo: 'TIERRA', pot: 100, prec: 100, pp: 10 },
  relajo: { nombre: 'Relajo', tipo: 'NORMAL', pot: 0, prec: 100, pp: 10, ef: 'cura' },
  // Región 7 (Catamarca)
  chispazo: { nombre: 'Chispazo', tipo: 'ELECTRICO', pot: 50, prec: 100, pp: 25 },
  rayo: { nombre: 'Rayo', tipo: 'ELECTRICO', pot: 90, prec: 100, pp: 15 },
  trueno: { nombre: 'Trueno', tipo: 'ELECTRICO', pot: 110, prec: 75, pp: 10 },
  turbo_plasma: { nombre: 'Turbo Plasma', tipo: 'FUEGO', pot: 95, prec: 100, pp: 10 },
  erupcion_termal: { nombre: 'Erupción Termal', tipo: 'AGUA', pot: 85, prec: 100, pp: 10 },
  furia_lanin: { nombre: 'Furia del Lanín', tipo: 'ROCA', pot: 90, prec: 95, pp: 10, critAlto: true },
  aletazo_igneo: { nombre: 'Aletazo Ígneo', tipo: 'VOLADOR', pot: 85, prec: 100, pp: 15 },
  gancho_volcanico: { nombre: 'Gancho Volcánico', tipo: 'FUEGO', pot: 90, prec: 100, pp: 10, punio: true },
  tajo_glacial: { nombre: 'Tajo Glacial', tipo: 'HIELO', pot: 90, prec: 95, pp: 10, critAlto: true, nieveSegura: true },
  envoltura: { nombre: 'Envoltura Sombría', tipo: 'FANTASMA', pot: 80, prec: 100, pp: 15 },
  garra_eclipse: { nombre: 'Garra Eclipse', tipo: 'SINIESTRO', pot: 90, prec: 100, pp: 10, corta: true },
  // Región 8 (Cuyo y el Aconcagua): dragones de Felipe
  tajo_espejo: { nombre: 'Tajo Espejo', tipo: 'ACERO', pot: 70, prec: 100, pp: 20, corta: true },
  rugido_titan: { nombre: 'Rugido del Titán', tipo: 'PSIQUICO', pot: 110, prec: 90, pp: 5 },
  latigo_metalico: { nombre: 'Látigo Metálico', tipo: 'ACERO', pot: 85, prec: 100, pp: 15, critAlto: true, corta: true },
  pulso_dragon: { nombre: 'Pulso Dragón', tipo: 'DRAGON', pot: 85, prec: 100, pp: 10 },
  erupcion_geoda: { nombre: 'Erupción Geoda', tipo: 'TIERRA', pot: 90, prec: 100, pp: 10 },
  aliento_toxico: { nombre: 'Aliento Tóxico', tipo: 'VENENO', pot: 90, prec: 100, pp: 10 },
  martillazo: { nombre: 'Martillazo', tipo: 'TIERRA', pot: 95, prec: 90, pp: 10 },
  forcejeo: { nombre: 'Forcejeo', tipo: 'NORMAL', pot: 40, prec: 100, pp: 1 },
};

// ===== Objetos =====
// precio: lo que sale en el ALMACÉN (en pesos). piedra: sirve para hacer evolucionar (ver evoPiedra en las especies)
const OBJETOS = {
  boleadora: { nombre: 'BOLEADORA', precio: 200, bola: 1, desc: 'Sirve para atrapar criaturas salvajes.' },
  superBoleadora: { nombre: 'SÚPER BOLEADORA', precio: 600, bola: 1.5, desc: 'Atrapa mejor que la común (x1,5).' },
  megaBoleadora: { nombre: 'MEGA BOLEADORA', precio: 1200, bola: 2, desc: 'Atrapa el doble de bien que la común.' },
  boleadoraMaestra: { nombre: 'BOLEADORA MAESTRA', precio: 25000, bola: 255, maestra: true, desc: 'No falla nunca. Es la única que atrapa LEGENDARIOS.' },
  mate: { nombre: 'MATE', precio: 150, desc: 'Bien cebado. Recupera 20 PS.', cura: 20 },
  alfajor: { nombre: 'ALFAJOR', precio: 350, desc: 'De dulce de leche. Recupera 50 PS.', cura: 50 },
  revivir: { nombre: 'REVIVIR', precio: 1500, revivir: 0.5, desc: 'Medicina que levanta a una criatura debilitada con la mitad de sus PS.' },
  caramelo: { nombre: 'CARAMELO RARO', precio: 4000, caramelo: true, desc: 'Un caramelo de dulce de leche mágico: sube un nivel.' },
  piedraNoche: { nombre: 'PIEDRA NOCHE', precio: 2500, piedra: true, desc: 'Una piedra oscura como la noche. Hace evolucionar a GARKOL y a FAEVE.' },
  nectarFloral: { nombre: 'NÉCTAR FLORAL', precio: 2500, piedra: true, desc: 'Néctar de flores del monte. Hace evolucionar a FAEVE.' },
  piedraAgua: { nombre: 'PIEDRA AGUA', precio: 2500, piedra: true, desc: 'Una piedra azul que gotea agua fresca. Hace evolucionar a CALDERITO.' },
  piedraTrueno: { nombre: 'PIEDRA TRUENO', precio: 2500, piedra: true, desc: 'Una piedra con un rayo adentro. Hace evolucionar a DYNACORE.' },
  mapa: { nombre: 'MAPA', precio: 0, mapa: true, desc: 'El mapa de la Argentina. Muestra dónde estás y todos los lugares del viaje.' },
  bici: { nombre: 'BICICLETA', precio: 0, bici: true, desc: 'La bici de montaña de ROCÍO. Recorre la Argentina el doble de rápido. Solo afuera.' },
  balsa: { nombre: 'BALSA', precio: 0, balsa: true, desc: 'La balsa de MAREA. Caminá hacia el agua y cruzás lagunas, ríos y el mar.' },
  pico: { nombre: 'PICO', precio: 0, pico: true, desc: 'El pico de minero de CENIZA. Mirá una roca o un bloque de hielo con grietas y apretá A.' },
  velaAnima: { nombre: 'VELA ÁNIMA', precio: 2500, piedra: true, desc: 'Una vela que arde con fuego rosa y no se apaga. Hace evolucionar a FAEVE.' },
};
// Lo que se vende en el ALMACÉN, en orden
// ===== Tutor de movimientos =====
// El tutor COBRA (ver precioTutor en juego.js) y ofrece:
//  1) los movimientos que la criatura aprendería más adelante por nivel,
//  2) movimientos de SUS tipos (menos los especiales de cada criatura),
//  3) los movimientos COMUNES de abajo, que cualquiera puede aprender,
//  4) los EXTRA de cada especie (los elige Felipe).
// Formato: idEspecie: ['idMovimiento', 'otroMovimiento'],   (los ids están en MOVS, más arriba)
const TUTOR_COMUNES = ['garra_metal', 'mordisco', 'punetazo', 'pedrada', 'revolcon', 'danza_espada', 'relajo'];
const TUTOR = {
  ignidraxx: ['garra_metal', 'cabeza_hierro', 'troncazo'],
  dracobrasa: ['garra_metal'],
  flamartija: ['garra_metal'],
};
const TIENDA = ['boleadora', 'superBoleadora', 'megaBoleadora', 'boleadoraMaestra', 'mate', 'alfajor', 'revivir', 'caramelo', 'piedraNoche', 'nectarFloral', 'velaAnima', 'piedraAgua', 'piedraTrueno'];

// ===== Especies =====
// base: ps, atk, def, vel
const ESPECIES = {
  cuisito: {
    nombre: 'Cuisito', tipos: ['PLANTA'], base: { ps: 45, atk: 49, def: 49, vel: 45 }, captura: 45, exp: 64,
    desc: 'el cuis de la yerba', evo: { nivel: 16, a: 'cuison' },
    movs: [[1, 'embestida'], [1, 'grunido'], [5, 'yerbazo'], [10, 'pique'], [13, 'matecito'], [18, 'hojarasca']],
    sprite: [
      ['p', [[16, 9], [10, 1], [15, 5]], '#4a9e3f'],
      ['p', [[16, 9], [22, 1], [17, 5]], '#5cb85c'],
      ['e', 16, 4.5, 1.6, 3.5, '#78d860'],
      ['e', 10, 9.5, 2.5, 2.5, '#b08868'], ['e', 22, 9.5, 2.5, 2.5, '#b08868'],
      ['e', 10, 9.5, 1.2, 1.2, '#e8a0a0', 's'], ['e', 22, 9.5, 1.2, 1.2, '#e8a0a0', 's'],
      ['e', 16, 22, 10, 7.5, '#a07850'],
      ['e', 16, 25, 6, 4, '#e8d4b0'],
      ['e', 16, 14, 7.5, 6, '#b08a60'],
      ['r', 12, 13, 2, 2, '#201810'], ['r', 18, 13, 2, 2, '#201810'],
      ['d', 12, 13, '#ffffff'], ['d', 18, 13, '#ffffff'],
      ['r', 15, 16, 2, 1, '#e07080'],
      ['e', 11, 29, 3, 1.6, '#806048'], ['e', 21, 29, 3, 1.6, '#806048'],
    ],
  },
  cuison: {
    nombre: 'Cuisón', tipos: ['PLANTA'], base: { ps: 62, atk: 63, def: 64, vel: 58 }, captura: 45, exp: 142,
    desc: 'el guardián del yerbal',
    movs: [[1, 'embestida'], [1, 'grunido'], [5, 'yerbazo'], [10, 'pique'], [13, 'matecito'], [18, 'hojarasca']],
    sprite: [
      ['p', [[23, 23], [31, 13], [29, 26]], '#3e8e3a'],
      ['e', 11, 29.5, 3.5, 1.8, '#6a4a30'],
      ['e', 21, 29.5, 3.5, 1.8, '#6a4a30'],
      ['e', 16, 22, 8.5, 7.5, '#8a6440'],
      ['e', 16, 24, 5.5, 4.5, '#e0c8a0'],
      ['p', [[5, 15], [16, 19], [27, 15], [25, 21], [16, 23], [7, 21]], '#3e8e3a'],
      ['r', 6, 17, 20, 1, '#78d860', 'c'],
      ['r', 6, 20, 20, 1, '#2e6e2a', 'c'],
      ['e', 6.5, 22, 2.5, 3.5, '#9a7450'],
      ['e', 26, 22, 3, 3.5, '#c08040'],
      ['r', 26, 16, 1, 5, '#d0d0d8'],
      ['e', 26, 19.5, 2, 1, '#5cb85c', 's'],
      ['e', 9, 6, 2.6, 2.6, '#9a7450'],
      ['e', 23, 6, 2.6, 2.6, '#9a7450'],
      ['e', 9, 6, 1.3, 1.3, '#e8a0a0', 's'],
      ['e', 23, 6, 1.3, 1.3, '#e8a0a0', 's'],
      ['e', 16, 11, 7.5, 6, '#9a7450'],
      ['p', [[10, 6], [12, 0], [14, 6]], '#5cb85c'],
      ['p', [[14, 5], [16, 0], [18, 5]], '#78d860'],
      ['p', [[18, 6], [20, 0], [22, 6]], '#4a9e3f'],
      ['r', 11, 9, 3, 1, '#5a3a20'],
      ['r', 18, 9, 3, 1, '#5a3a20'],
      ['r', 12, 10, 2, 2, '#201810'],
      ['r', 18, 10, 2, 2, '#201810'],
      ['d', 12, 10, '#ffffff'],
      ['d', 18, 10, '#ffffff'],
      ['r', 15, 13, 2, 1, '#e07080'],
      ['r', 14, 15, 4, 1, '#5a3a20'],
    ],
  },
  zorrito: {
    nombre: 'Zorrito', tipos: ['FUEGO'], base: { ps: 39, atk: 52, def: 43, vel: 65 }, captura: 45, exp: 62,
    desc: 'el zorro de la cola encendida', evo: { nivel: 16, a: 'zorrazo' },
    movs: [[1, 'aranazo'], [1, 'grunido'], [5, 'brasita'], [10, 'pique'], [13, 'mordisco'], [18, 'fogon']],
    sprite: [
      ['p', [[22, 18], [27, 3], [30, 17]], '#ffb02e'],
      ['e', 25.5, 17, 5, 7, '#ff7a1a'],
      ['e', 25.5, 15, 2.5, 4, '#ffd23a', 's'],
      ['r', 10, 25, 3, 5, '#8a3a1a'], ['r', 18, 25, 3, 5, '#8a3a1a'],
      ['e', 15, 22, 8, 5.5, '#d9622b'],
      ['e', 13, 24, 4, 2.5, '#f5e6c8'],
      ['p', [[7, 12], [6, 3], [11, 9]], '#e0702f'],
      ['p', [[13, 9], [16, 2], [17, 11]], '#e0702f'],
      ['p', [[8, 10], [7, 6], [10, 9]], '#3a1a10'],
      ['p', [[14, 9], [15.5, 5], [16, 10]], '#3a1a10'],
      ['e', 11.5, 14, 6, 5, '#e0702f'],
      ['p', [[7, 14], [1, 17], [9, 19]], '#f5e6c8'],
      ['r', 1, 16, 2, 2, '#201010'],
      ['r', 10, 12, 2, 2, '#201010'], ['d', 10, 12, '#ffffff'],
    ],
  },
  zorrazo: {
    nombre: 'Zorrazo', tipos: ['FUEGO'], base: { ps: 58, atk: 66, def: 58, vel: 80 }, captura: 45, exp: 142,
    desc: 'el zorro de la melena de fuego',
    movs: [[1, 'aranazo'], [1, 'grunido'], [5, 'brasita'], [10, 'pique'], [13, 'mordisco'], [18, 'fogon']],
    sprite: [
      ['p', [[19, 25], [22, 10], [26, 1], [29, 8], [31, 25]], '#ff7a1a'],
      ['p', [[22, 23], [24, 12], [26.5, 6], [28, 13], [29, 23]], '#ffd23a'],
      ['e', 20, 22, 8, 6, '#b8401a'],
      ['r', 22, 24, 3, 6, '#7a2a10'],
      ['r', 22, 28, 3, 2, '#201010'],
      ['r', 8, 21, 3, 9, '#7a2a10'],
      ['r', 13, 22, 3, 8, '#8a3a1a'],
      ['r', 8, 28, 3, 2, '#201010'],
      ['r', 13, 28, 3, 2, '#201010'],
      ['e', 12, 20, 5, 5.5, '#f5e6c8'],
      ['p', [[3, 17], [5, 9], [8, 12], [10, 5], [13, 10], [17, 6], [18, 13], [21, 11], [18, 18], [9, 21]], '#ff9a2a'],
      ['p', [[6, 16], [8, 12], [10, 14], [12, 9], [14, 13], [16, 11], [16, 16], [9, 18]], '#ffe060'],
      ['p', [[6, 9], [5, 1], [10, 6]], '#c9521b'],
      ['p', [[11, 6], [14, 0], [15, 7]], '#c9521b'],
      ['p', [[6.5, 7], [6, 3], [8.5, 6]], '#3a1a10'],
      ['p', [[12, 6], [13.5, 2.5], [14, 6]], '#3a1a10'],
      ['e', 10, 10.5, 5.5, 4.5, '#c9521b'],
      ['p', [[6, 10], [0, 13], [7, 15]], '#f5e6c8'],
      ['r', 0, 12, 2, 2, '#201010'],
      ['r', 8, 9, 3, 2, '#201010'],
      ['d', 9, 9, '#ffe060'],
    ],
  },
  carpinchu: {
    nombre: 'Carpinchú', tipos: ['AGUA'], base: { ps: 50, atk: 48, def: 55, vel: 40 }, captura: 45, exp: 63,
    desc: 'el carpincho bebé del estero', evo: { nivel: 16, a: 'carpinchon' },
    movs: [[1, 'embestida'], [1, 'coletazo'], [5, 'burbujas'], [10, 'revolcon'], [13, 'bolita'], [18, 'chapuzon']],
    sprite: [
      ['r', 8, 25, 3, 5, '#6a4020'], ['r', 22, 25, 3, 5, '#6a4020'],
      ['e', 18, 21, 11, 7.5, '#9a6b3f'],
      ['e', 17, 25, 7, 3, '#b88a5a', 's'],
      ['e', 21, 11.5, 2.6, 2.6, '#4aa8ff'],
      ['p', [[18.6, 11], [21, 4.5], [23.4, 11]], '#4aa8ff'],
      ['d', 20, 10, '#ffffff'],
      ['e', 9, 17, 6.5, 5.5, '#a87848'],
      ['e', 4.5, 19, 3.5, 3.5, '#8a5a32'],
      ['d', 2, 18, '#201010'],
      ['e', 11, 12, 2, 2, '#7a4a22'],
      ['r', 7, 15, 2, 2, '#201010'], ['d', 7, 15, '#ffffff'],
      ['r', 4, 22, 3, 1, '#5a3a1a'],
    ],
  },
  carpinchon: {
    nombre: 'Carpinchón', tipos: ['AGUA', 'TIERRA'], base: { ps: 75, atk: 68, def: 72, vel: 48 }, captura: 45, exp: 142,
    desc: 'el señor de los esteros',
    movs: [[1, 'embestida'], [1, 'coletazo'], [5, 'burbujas'], [10, 'revolcon'], [13, 'bolita'], [18, 'chapuzon']],
    sprite: [
      ['e', 17, 29.5, 15, 2.5, '#5a8ae0', 's'],
      ['r', 7, 24, 4, 5, '#5a3418'],
      ['r', 22, 24, 4, 5, '#5a3418'],
      ['e', 18, 19, 13, 8, '#8a5b32'],
      ['e', 18, 24, 9, 2.5, '#a87a4a', 's'],
      ['e', 20, 13, 10, 4, '#5a3a1a'],
      ['r', 15, 9, 1, 6, '#3a2410', 'c'],
      ['r', 21, 9, 1, 6, '#3a2410', 'c'],
      ['r', 26, 10, 1, 5, '#3a2410', 'c'],
      ['e', 24, 10, 2.5, 1.8, '#c080e0'],
      ['d', 24, 10, '#ffe060'],
      ['e', 21, 11, 2.5, 1, '#3aa050', 's'],
      ['e', 7, 15, 7, 6, '#9a6b3f'],
      ['e', 3, 18, 3.5, 4, '#7a4a28'],
      ['d', 1, 17, '#201010'],
      ['e', 11, 10, 2, 2, '#6a3a18'],
      ['r', 6, 13, 3, 1, '#201010'],
      ['e', 8.5, 7.5, 3, 2, '#f0d030'],
      ['e', 6, 5.5, 2.2, 2, '#2a2a2a'],
      ['r', 5, 5, 3, 1, '#ffffff'],
      ['p', [[4.5, 5], [1.5, 6], [4.5, 7]], '#3a3a3a'],
      ['e', 10, 7.5, 2, 1.2, '#8a6a3a'],
    ],
  },
  terito: {
    nombre: 'Terito', tipos: ['NORMAL', 'VOLADOR'], base: { ps: 40, atk: 45, def: 40, vel: 56 }, captura: 255, exp: 50,
    desc: 'el centinela de la pampa',
    movs: [[1, 'picotazo'], [1, 'chillido'], [6, 'pique'], [11, 'rasante']],
    sprite: [
      ['r', 14, 24, 1, 6, '#d05050'], ['r', 18, 24, 1, 6, '#d05050'],
      ['p', [[22, 17], [30, 20], [22, 22]], '#2a2a2a'],
      ['e', 17, 19, 7, 6, '#a0a6ae'],
      ['e', 19.5, 17.5, 5, 3.5, '#6a7078'],
      ['e', 16, 23, 4, 2, '#f4f4f4', 's'],
      ['e', 12.5, 21, 3, 3, '#2a2a2a', 's'],
      ['p', [[13, 8], [21, 4], [14, 10]], '#2a2a2a'],
      ['e', 12, 11.5, 4.5, 4.5, '#a8aeb6'],
      ['r', 9, 14, 6, 1, '#2a2a2a', 'c'],
      ['e', 10.5, 13, 2, 1, '#f4f4f4', 'sc'],
      ['p', [[8, 10.5], [2, 12], [8, 13]], '#e06060'],
      ['r', 10, 9, 2, 2, '#e02020'], ['d', 10, 9, '#000000'],
    ],
  },
  peludin: {
    nombre: 'Peludín', tipos: ['TIERRA'], base: { ps: 45, atk: 45, def: 62, vel: 30 }, captura: 200, exp: 55,
    desc: 'el peludo que se hace bolita',
    movs: [[1, 'embestida'], [1, 'bolita'], [6, 'revolcon'], [12, 'mordisco']],
    sprite: [
      ['p', [[26, 21], [31, 27], [25, 25]], '#b0905a'],
      ['r', 9, 25, 3, 4, '#8a6a3a'], ['r', 21, 25, 3, 4, '#8a6a3a'],
      ['e', 17, 19, 11, 8, '#b8985e'],
      ['r', 10, 10, 1, 18, '#8a6a3a', 'c'], ['r', 14, 10, 1, 18, '#8a6a3a', 'c'],
      ['r', 18, 10, 1, 18, '#8a6a3a', 'c'], ['r', 22, 10, 1, 18, '#8a6a3a', 'c'],
      ['p', [[8, 19], [1, 23], [9, 26]], '#d0b080'],
      ['e', 7.5, 17, 1.6, 2.6, '#d0b080'],
      ['r', 5, 21, 1, 1, '#201010'],
      ['d', 1, 23, '#e08080'],
    ],
  },
  vizcachita: {
    nombre: 'Vizcachita', tipos: ['NORMAL'], base: { ps: 38, atk: 50, def: 38, vel: 60 }, captura: 255, exp: 45,
    desc: 'la vizcacha curiosa',
    movs: [[1, 'aranazo'], [1, 'coletazo'], [5, 'pique'], [10, 'mordisco']],
    sprite: [
      ['p', [[24, 23], [31, 13], [27, 25]], '#6a6a6a'],
      ['e', 10, 6, 2, 4, '#8a8a8a'], ['e', 16, 6, 2, 4, '#8a8a8a'],
      ['e', 17, 21, 9, 8, '#8c8c8c'],
      ['e', 15, 24.5, 5, 4, '#d8d8d8'],
      ['e', 13, 13.5, 7, 6, '#9c9c9c'],
      ['r', 6, 14, 14, 1, '#222222', 'c'],
      ['r', 6, 15, 14, 2, '#f4f4f4', 'c'],
      ['r', 9, 11, 2, 2, '#101010'], ['r', 15, 11, 2, 2, '#101010'],
      ['d', 9, 11, '#ffffff'], ['d', 15, 11, '#ffffff'],
      ['r', 12, 17, 2, 1, '#444444'],
      ['e', 12, 29, 3, 1.6, '#6a6a6a'], ['e', 20, 29, 3, 1.6, '#6a6a6a'],
    ],
  },
  hornerito: {
    nombre: 'Hornerito', tipos: ['VOLADOR', 'TIERRA'], base: { ps: 40, atk: 50, def: 45, vel: 50 }, captura: 200, exp: 52,
    desc: 'el pajarito albañil', evo: { nivel: 18, a: 'arquineo' },
    movs: [[1, 'picotazo'], [1, 'grunido'], [6, 'revolcon'], [11, 'rasante'], [15, 'adobe'], [20, 'barrazo'], [26, 'pedrada'], [32, 'vuelo_alto'], [40, 'derrumbe']],
    sprite: [
      ['r', 14, 25, 1, 5, '#c8a070'], ['r', 17, 25, 1, 5, '#c8a070'],
      ['p', [[21, 20], [30, 26], [23, 24]], '#c86a34'],
      ['e', 16, 19.5, 7, 6, '#b87444'],
      ['e', 14.5, 21.5, 4, 4, '#ecd0a8', 's'],
      ['e', 19, 18, 5, 4, '#8a5228'],
      ['e', 11, 12, 5, 5, '#a86838'],
      ['r', 8, 9, 5, 1, '#ecd0a8', 'c'],
      ['p', [[6.5, 11.5], [1.5, 13], [6.5, 14]], '#3a2a1a'],
      ['r', 8, 11, 2, 2, '#201010'], ['d', 8, 11, '#ffffff'],
    ],
  },
  // ======== Iniciales elegidos por Felipe (sus dibujos en img/) ========
  // --- PLANTA: Ramoa → Lianaco → Carayárbore ---
  ramoa: {
    nombre: 'Ramoa', tipos: ['PLANTA'], base: { ps: 45, atk: 52, def: 45, vel: 60 }, captura: 45, exp: 64,
    desc: 'el trepador del monte', evo: { nivel: 16, a: 'lianaco' },
    movs: [[1, 'aranazo'], [1, 'grunido'], [5, 'yerbazo'], [9, 'pique'], [13, 'matecito'], [17, 'punetazo'], [21, 'hojarasca'], [27, 'troncazo'], [33, 'semillazo'], [40, 'rugido'], [46, 'raizon']],
    sprite: [['e', 16, 20, 9, 9, '#6b401a'], ['e', 16, 12, 7, 6, '#7fb700'], ['r', 12, 11, 2, 2, '#201810'], ['r', 18, 11, 2, 2, '#201810']],
  },
  lianaco: {
    nombre: 'Lianaco', tipos: ['PLANTA'], base: { ps: 60, atk: 72, def: 58, vel: 75 }, captura: 45, exp: 142,
    desc: 'la liana del monte', evo: { nivel: 36, a: 'carayarbore' },
    movs: [[1, 'aranazo'], [1, 'grunido'], [5, 'yerbazo'], [9, 'pique'], [13, 'matecito'], [17, 'punetazo'], [21, 'hojarasca'], [27, 'troncazo'], [33, 'semillazo'], [40, 'rugido'], [46, 'raizon']],
    sprite: [['e', 16, 20, 10, 10, '#714b19'], ['e', 16, 10, 8, 6, '#87a900'], ['r', 12, 10, 2, 2, '#201810'], ['r', 18, 10, 2, 2, '#201810']],
  },
  carayarbore: {
    nombre: 'Carayárbore', tipos: ['PLANTA', 'LUCHA'], base: { ps: 85, atk: 105, def: 85, vel: 85 }, captura: 45, exp: 236,
    desc: 'el guardián de la selva',
    movs: [[1, 'aranazo'], [1, 'grunido'], [5, 'yerbazo'], [9, 'pique'], [13, 'matecito'], [17, 'punetazo'], [21, 'hojarasca'], [27, 'troncazo'], [33, 'semillazo'], [40, 'rugido'], [46, 'raizon']],
    sprite: [['e', 16, 19, 12, 11, '#804e12'], ['e', 16, 8, 10, 6, '#9cae00'], ['r', 11, 9, 2, 2, '#201810'], ['r', 19, 9, 2, 2, '#201810']],
  },
  // --- FUEGO: Flamartija → Dracobrasa → Ignidraxx ---
  flamartija: {
    nombre: 'Flamartija', tipos: ['FUEGO'], base: { ps: 39, atk: 52, def: 43, vel: 65 }, captura: 45, exp: 62,
    desc: 'la lagartija volcánica', evo: { nivel: 16, a: 'dracobrasa' },
    movs: [[1, 'aranazo'], [1, 'grunido'], [5, 'chispa'], [9, 'pique'], [13, 'mordisco'], [17, 'fogon'], [22, 'aliento'], [28, 'lavazo'], [34, 'garra_dragon'], [40, 'magma'], [46, 'furia_dragon']],
    sprite: [['e', 16, 21, 9, 7, '#ff6d15'], ['e', 13, 11, 7, 6, '#ff812f'], ['r', 10, 10, 2, 2, '#201010'], ['r', 16, 10, 2, 2, '#201010']],
  },
  dracobrasa: {
    nombre: 'Dracobrasa', tipos: ['FUEGO', 'DRAGON'], base: { ps: 58, atk: 70, def: 58, vel: 80 }, captura: 45, exp: 142,
    desc: 'el dragón de brasas', evo: { nivel: 36, a: 'ignidraxx' },
    movs: [[1, 'aranazo'], [1, 'grunido'], [5, 'chispa'], [9, 'pique'], [13, 'mordisco'], [17, 'fogon'], [22, 'aliento'], [28, 'lavazo'], [34, 'garra_dragon'], [40, 'magma'], [46, 'furia_dragon']],
    sprite: [['e', 16, 20, 9, 8, '#ea6f30'], ['e', 12, 9, 6, 5, '#f25a2a'], ['r', 10, 8, 2, 2, '#201010']],
  },
  ignidraxx: {
    nombre: 'Ignidraxx', tipos: ['FUEGO', 'DRAGON'], base: { ps: 78, atk: 95, def: 78, vel: 100 }, captura: 45, exp: 240,
    desc: 'el guardián ígneo',
    movs: [[1, 'aranazo'], [1, 'grunido'], [5, 'chispa'], [9, 'pique'], [13, 'mordisco'], [17, 'fogon'], [22, 'aliento'], [28, 'lavazo'], [34, 'garra_dragon'], [40, 'magma'], [46, 'furia_dragon']],
    sprite: [
      ['p', [[14, 10], [30, 0], [28, 14], [22, 18]], '#7a1a10'],
      ['p', [[18, 12], [29, 3], [27, 13]], '#ff7a1a', 'c'],
      ['p', [[24, 22], [31, 30], [22, 27]], '#8a2010'],
      ['p', [[29, 26], [31, 22], [31, 30]], '#ffb02e'],
      ['r', 11, 25, 4, 6, '#3a1008'], ['r', 20, 25, 4, 6, '#3a1008'],
      ['e', 17, 21, 9, 7, '#b0301a'],
      ['e', 15, 23, 5, 4, '#f8d090', 's'],
      ['r', 18, 17, 1, 8, '#ffb02e', 'c'], ['r', 22, 19, 1, 6, '#ffb02e', 'c'],
      ['r', 7, 9, 6, 12, '#b0301a'],
      ['e', 8, 8, 6, 5, '#c83a20'],
      ['p', [[8, 4], [11, -1], [11, 5]], '#3a2a2a'], ['p', [[11, 4], [15, 0], [13, 6]], '#3a2a2a'],
      ['e', 3, 10, 3, 2.5, '#c84a20'],
      ['p', [[0, 9], [-3, 6], [0, 12]], '#ffb02e'],
      ['d', 1, 9, '#201010'],
      ['r', 6, 7, 2, 2, '#201010'], ['d', 6, 7, '#ffe060'],
      ['r', 2, 12, 4, 1, '#3a1008'],
    ],
  },
  // --- AGUA: Ajolodo → Branquiotox → Iberáxolot ---
  ajolodo: {
    nombre: 'Ajolodo', tipos: ['AGUA'], base: { ps: 50, atk: 48, def: 55, vel: 45 }, captura: 45, exp: 63,
    desc: 'el ajolote del estero', evo: { nivel: 16, a: 'branquiotox' },
    movs: [[1, 'embestida'], [1, 'coletazo'], [5, 'burbujas'], [9, 'acido'], [13, 'bolita'], [17, 'chapuzon'], [22, 'toxibomba'], [28, 'coletazo_agua'], [34, 'estallido'], [42, 'torrente']],
    sprite: [['e', 16, 20, 10, 8, '#3a56ac'], ['e', 16, 13, 8, 6, '#5685d8'], ['r', 12, 12, 2, 2, '#101830'], ['r', 19, 12, 2, 2, '#101830']],
  },
  branquiotox: {
    nombre: 'Branquiotox', tipos: ['AGUA', 'VENENO'], base: { ps: 68, atk: 62, def: 72, vel: 55 }, captura: 45, exp: 142,
    desc: 'el anfibio tóxico del Litoral', evo: { nivel: 36, a: 'iberaxolot' },
    movs: [[1, 'embestida'], [1, 'coletazo'], [5, 'burbujas'], [9, 'acido'], [13, 'bolita'], [17, 'chapuzon'], [22, 'toxibomba'], [28, 'coletazo_agua'], [34, 'estallido'], [42, 'torrente']],
    sprite: [['e', 16, 20, 11, 8, '#255392'], ['e', 16, 12, 9, 6, '#3470bd'], ['r', 12, 11, 2, 2, '#101830'], ['r', 19, 11, 2, 2, '#101830']],
  },
  iberaxolot: {
    nombre: 'Iberáxolot', tipos: ['AGUA', 'VENENO'], base: { ps: 95, atk: 80, def: 95, vel: 60 }, captura: 45, exp: 239,
    desc: 'el guardián de los humedales',
    movs: [[1, 'embestida'], [1, 'coletazo'], [5, 'burbujas'], [9, 'acido'], [13, 'bolita'], [17, 'chapuzon'], [22, 'toxibomba'], [28, 'coletazo_agua'], [34, 'estallido'], [42, 'torrente']],
    sprite: [['e', 16, 20, 13, 9, '#4d4b94'], ['e', 16, 11, 10, 6, '#791495'], ['r', 11, 11, 2, 2, '#101830'], ['r', 20, 11, 2, 2, '#101830']],
  },
  // ======== Otras criaturas (iniciales anteriores, hoy fuera del juego) ========
  // ======== Diseños de Felipe ========
  // --- Inicial de PLANTA ---
  piquibrote: {
    nombre: 'Piquibrote', tipos: ['PLANTA'], base: { ps: 45, atk: 49, def: 55, vel: 43 }, captura: 45, exp: 64,
    desc: 'el brote del monte', evo: { nivel: 16, a: 'piquibrasa' },
    movs: [[1, 'embestida'], [1, 'grunido'], [5, 'yerbazo'], [10, 'pique'], [13, 'matecito'], [17, 'hojarasca'], [21, 'chispa'], [26, 'semillazo'], [32, 'fogon'], [40, 'raizon'], [46, 'lavazo']],
    sprite: [
      ['r', 15, 4, 2, 7, '#3a8a30'],
      ['e', 10, 5, 5, 2.5, '#5cc050'], ['e', 22, 4, 5, 2.5, '#4aa840'],
      ['e', 16, 3, 1.8, 1.8, '#f05030'],
      ['e', 16, 21, 10, 9, '#c89060'],
      ['e', 16, 24, 6, 4.5, '#ecd0a0', 's'],
      ['r', 11, 17, 2, 3, '#201810'], ['r', 19, 17, 2, 3, '#201810'],
      ['d', 11, 17, '#ffffff'], ['d', 19, 17, '#ffffff'],
      ['r', 15, 21, 2, 1, '#7a3a20'],
      ['e', 9, 20, 1.5, 1, '#f0a0a0', 's'], ['e', 23, 20, 1.5, 1, '#f0a0a0', 's'],
      ['e', 11, 30, 3, 1.5, '#8a6040'], ['e', 21, 30, 3, 1.5, '#8a6040'],
    ],
  },
  piquibrasa: {
    nombre: 'Piquibrasa', tipos: ['PLANTA'], base: { ps: 60, atk: 63, def: 70, vel: 58 }, captura: 45, exp: 142,
    desc: 'el arbusto que guarda brasas', evo: { nivel: 36, a: 'piquillonco' },
    movs: [[1, 'embestida'], [1, 'grunido'], [5, 'yerbazo'], [10, 'pique'], [13, 'matecito'], [17, 'hojarasca'], [21, 'chispa'], [26, 'semillazo'], [32, 'fogon'], [40, 'raizon'], [46, 'lavazo']],
    sprite: [
      ['p', [[24, 20], [31, 10], [29, 24]], '#4aa840'],
      ['e', 29, 11, 2, 2, '#ff8a2a'],
      ['r', 14, 2, 4, 8, '#3a8a30'],
      ['e', 8, 5, 6, 3, '#5cc050'], ['e', 24, 5, 6, 3, '#4aa840'],
      ['e', 3, 5, 2, 1.5, '#ff8a2a', 's'], ['e', 29, 5, 2, 1.5, '#ff8a2a', 's'],
      ['e', 16, 2.5, 2.5, 2, '#ff5a20'],
      ['e', 16, 20, 11, 9.5, '#a88050'],
      ['e', 16, 24, 7, 5, '#e8cc98', 's'],
      ['r', 10, 15, 3, 3, '#201810'], ['r', 19, 15, 3, 3, '#201810'],
      ['d', 10, 15, '#ffffff'], ['d', 19, 15, '#ffffff'],
      ['r', 9, 13, 4, 1, '#5a3a20'], ['r', 19, 13, 4, 1, '#5a3a20'],
      ['r', 14, 20, 4, 1, '#7a3a20'],
      ['e', 10, 30, 3.5, 1.6, '#7a5030'], ['e', 22, 30, 3.5, 1.6, '#7a5030'],
    ],
  },
  piquillonco: {
    nombre: 'Piquillonco', tipos: ['PLANTA', 'FUEGO'], base: { ps: 80, atk: 90, def: 90, vel: 75 }, captura: 45, exp: 236,
    desc: 'el monte que arde sin quemarse',
    movs: [[1, 'embestida'], [1, 'grunido'], [5, 'yerbazo'], [10, 'pique'], [13, 'matecito'], [17, 'hojarasca'], [21, 'chispa'], [26, 'semillazo'], [32, 'fogon'], [40, 'raizon'], [46, 'lavazo']],
    sprite: [
      ['e', 16, 8, 13, 7, '#2e8a3a'],
      ['e', 8, 6, 5, 4, '#4aa840'], ['e', 24, 6, 5, 4, '#3a9a40'], ['e', 16, 3, 5, 3, '#5cc050'],
      ['p', [[6, 4], [8, -1], [10, 4]], '#ff8a2a'],
      ['p', [[14, 2], [16, -3], [18, 2]], '#ffb02e'],
      ['p', [[22, 4], [24, -1], [26, 4]], '#ff5a20'],
      ['e', 8, 4, 1.5, 1.5, '#ffe060', 's'], ['e', 16, 1.5, 1.5, 1.2, '#ffe060', 's'], ['e', 24, 4, 1.5, 1.5, '#ffe060', 's'],
      ['r', 6, 25, 4, 6, '#6a4020'], ['r', 22, 25, 4, 6, '#6a4020'],
      ['e', 16, 20, 13, 9, '#8a6038'],
      ['e', 16, 24, 8, 5, '#d8b880', 's'],
      ['r', 9, 15, 3, 3, '#201810'], ['r', 20, 15, 3, 3, '#201810'],
      ['d', 9, 15, '#ff8a2a'], ['d', 20, 15, '#ff8a2a'],
      ['r', 8, 13, 5, 1, '#4a2a10'], ['r', 19, 13, 5, 1, '#4a2a10'],
      ['p', [[12, 20], [20, 20], [16, 23]], '#5a2a10'],
      ['d', 13, 20, '#ffffff'], ['d', 19, 20, '#ffffff'],
    ],
  },
  // --- Inicial de FUEGO ---
  chispuna: {
    nombre: 'Chispuna', tipos: ['FUEGO'], base: { ps: 39, atk: 56, def: 40, vel: 65 }, captura: 45, exp: 62,
    desc: 'la chispa de la Puna', evo: { nivel: 16, a: 'volcarin' },
    movs: [[1, 'aranazo'], [1, 'grunido'], [5, 'chispa'], [10, 'pique'], [14, 'mordisco'], [18, 'fogon'], [24, 'aliento'], [30, 'lavazo'], [38, 'garra_dragon'], [44, 'erupcion'], [50, 'furia_dragon']],
    sprite: [
      ['p', [[22, 16], [30, 8], [29, 20]], '#ff7a1a'],
      ['e', 28, 11, 2, 3, '#ffd23a', 's'],
      ['r', 10, 24, 2, 6, '#a0602a'], ['r', 14, 24, 2, 6, '#a0602a'], ['r', 19, 24, 2, 6, '#a0602a'], ['r', 23, 24, 2, 6, '#a0602a'],
      ['e', 17, 21, 8, 5, '#d89a50'],
      ['e', 13, 22, 4, 3, '#f8ecd8', 's'],
      ['r', 9, 8, 5, 13, '#d89a50'],
      ['e', 10, 9, 5, 4, '#e0a458'],
      ['p', [[9, 5], [10, 1], [12, 5]], '#c08040'], ['p', [[12, 5], [14, 1], [14, 6]], '#c08040'],
      ['p', [[10, 5], [12, -1], [15, 5]], '#ff7a1a'],
      ['e', 12, 3, 1, 1.5, '#ffd23a', 's'],
      ['e', 5.5, 10.5, 2.5, 2, '#f0d8b8'],
      ['d', 4, 10, '#201010'],
      ['r', 8, 8, 2, 2, '#201010'], ['d', 8, 8, '#ffffff'],
    ],
  },
  volcarin: {
    nombre: 'Volcarín', tipos: ['FUEGO'], base: { ps: 58, atk: 72, def: 58, vel: 80 }, captura: 45, exp: 142,
    desc: 'lleva un volcán en el lomo', evo: { nivel: 36, a: 'andragon' },
    movs: [[1, 'aranazo'], [1, 'grunido'], [5, 'chispa'], [10, 'pique'], [14, 'mordisco'], [18, 'fogon'], [24, 'aliento'], [30, 'lavazo'], [38, 'garra_dragon'], [44, 'erupcion'], [50, 'furia_dragon']],
    sprite: [
      ['p', [[16, 14], [20, 4], [26, 4], [30, 14]], '#5a4a48'],
      ['r', 20, 4, 6, 2, '#ff7a1a'], ['p', [[21, 4], [23, -1], [25, 4]], '#ffb02e'],
      ['r', 8, 24, 3, 6, '#5a3a2a'], ['r', 13, 24, 3, 6, '#5a3a2a'], ['r', 21, 24, 3, 6, '#5a3a2a'], ['r', 26, 24, 3, 6, '#5a3a2a'],
      ['e', 19, 19, 11, 6, '#a8683a'],
      ['r', 16, 14, 1, 8, '#ff7a1a', 'c'], ['r', 24, 15, 1, 7, '#ff7a1a', 'c'],
      ['e', 13, 21, 4, 3, '#f0dcc0', 's'],
      ['r', 7, 6, 6, 14, '#b8743e'],
      ['e', 8, 7, 5.5, 4.5, '#c07c44'],
      ['p', [[6, 3], [7, -1], [9, 3]], '#8a5228'], ['p', [[9, 3], [11, -1], [11, 4]], '#8a5228'],
      ['p', [[7, 3], [10, -3], [13, 3]], '#ff5a20'],
      ['e', 3, 9, 2.5, 2, '#f0d8b8'],
      ['d', 1, 8, '#201010'],
      ['r', 6, 6, 2, 2, '#201010'], ['d', 6, 6, '#ffe060'],
    ],
  },
  andragon: {
    nombre: 'Andragón', tipos: ['FUEGO', 'DRAGON'], base: { ps: 78, atk: 100, def: 78, vel: 98 }, captura: 45, exp: 240,
    desc: 'el dragón de los Andes',
    movs: [[1, 'aranazo'], [1, 'grunido'], [5, 'chispa'], [10, 'pique'], [14, 'mordisco'], [18, 'fogon'], [24, 'aliento'], [30, 'lavazo'], [38, 'garra_dragon'], [44, 'erupcion'], [50, 'furia_dragon']],
    sprite: [
      ['p', [[14, 10], [30, 0], [28, 14], [22, 18]], '#c83a20'],
      ['p', [[18, 12], [29, 3], [27, 13]], '#ff8a3a', 'c'],
      ['p', [[24, 22], [31, 30], [22, 27]], '#c84a20'],
      ['p', [[29, 26], [31, 22], [31, 30]], '#ffb02e'],
      ['r', 11, 25, 4, 6, '#8a2a10'], ['r', 20, 25, 4, 6, '#8a2a10'],
      ['e', 17, 21, 9, 7, '#e0602a'],
      ['e', 15, 23, 5, 4, '#f8d090', 's'],
      ['r', 7, 9, 6, 12, '#e0602a'],
      ['e', 8, 8, 6, 5, '#f07030'],
      ['p', [[8, 4], [11, -1], [11, 5]], '#f8e0b0'], ['p', [[11, 4], [15, 0], [13, 6]], '#f8e0b0'],
      ['e', 3, 10, 3, 2.5, '#f08040'],
      ['d', 1, 9, '#201010'],
      ['r', 6, 7, 2, 2, '#201010'], ['d', 6, 7, '#ffe060'],
      ['r', 2, 12, 4, 1, '#8a2a10'],
    ],
  },
  // --- Inicial de AGUA ---
  yacarelito: {
    nombre: 'Yacarelito', tipos: ['AGUA'], base: { ps: 50, atk: 52, def: 58, vel: 42 }, captura: 45, exp: 63,
    desc: 'el yacaré bebé del Iberá', evo: { nivel: 16, a: 'yacarextro' },
    movs: [[1, 'embestida'], [1, 'coletazo'], [5, 'burbujas'], [10, 'mordisco'], [14, 'bolita'], [18, 'chapuzon'], [22, 'aliento'], [28, 'coletazo_agua'], [34, 'garra_dragon'], [42, 'torrente'], [48, 'furia_dragon']],
    sprite: [
      ['p', [[22, 20], [31, 24], [22, 26]], '#4a8a50'],
      ['r', 9, 25, 3, 4, '#3a7040'], ['r', 19, 25, 3, 4, '#3a7040'],
      ['e', 16, 22, 8, 5, '#5aa060'],
      ['e', 15, 25, 6, 2.5, '#e8e0a0', 's'],
      ['r', 12, 17, 1, 3, '#3a7040', 'c'], ['r', 16, 17, 1, 3, '#3a7040', 'c'], ['r', 20, 17, 1, 3, '#3a7040', 'c'],
      ['e', 9, 17, 6, 4.5, '#68b070'],
      ['r', 1, 17, 8, 4, '#68b070'],
      ['r', 1, 20, 8, 1, '#e8e0a0'],
      ['e', 10, 13, 2.5, 2.5, '#68b070'],
      ['r', 9, 12, 2, 2, '#201010'], ['d', 9, 12, '#ffffff'],
      ['d', 1, 17, '#2a5030'],
      ['e', 14, 10, 2, 2, '#6cc0ff'],
      ['p', [[12.5, 10], [14, 6], [15.5, 10]], '#6cc0ff'],
    ],
  },
  yacarextro: {
    nombre: 'Yacarextro', tipos: ['AGUA', 'DRAGON'], base: { ps: 65, atk: 70, def: 78, vel: 58 }, captura: 45, exp: 142,
    desc: 'el yacaré de aleta de dragón', evo: { nivel: 36, a: 'iberadraco' },
    movs: [[1, 'embestida'], [1, 'coletazo'], [5, 'burbujas'], [10, 'mordisco'], [14, 'bolita'], [18, 'chapuzon'], [22, 'aliento'], [28, 'coletazo_agua'], [34, 'garra_dragon'], [42, 'torrente'], [48, 'furia_dragon']],
    sprite: [
      ['p', [[22, 18], [31, 26], [22, 25]], '#2a7a70'],
      ['p', [[10, 14], [14, 6], [18, 13], [22, 6], [25, 15]], '#4ab0e0'],
      ['r', 7, 24, 4, 6, '#205a50'], ['r', 20, 24, 4, 6, '#205a50'],
      ['e', 16, 20, 10, 6, '#3a9a88'],
      ['e', 15, 24, 7, 2.5, '#e8e0a0', 's'],
      ['e', 8, 15, 6, 5, '#48aa98'],
      ['r', 0, 15, 8, 5, '#48aa98'],
      ['r', 0, 19, 8, 1, '#e8e0a0'],
      ['p', [[9, 10], [11, 6], [12, 11]], '#d8d0a0'],
      ['r', 7, 12, 2, 2, '#201010'], ['d', 7, 12, '#ffe060'],
    ],
  },
  iberadraco: {
    nombre: 'Iberadraco', tipos: ['AGUA', 'DRAGON'], base: { ps: 90, atk: 92, def: 95, vel: 72 }, captura: 45, exp: 239,
    desc: 'el dragón de los esteros',
    movs: [[1, 'embestida'], [1, 'coletazo'], [5, 'burbujas'], [10, 'mordisco'], [14, 'bolita'], [18, 'chapuzon'], [22, 'aliento'], [28, 'coletazo_agua'], [34, 'garra_dragon'], [42, 'torrente'], [48, 'furia_dragon']],
    sprite: [
      ['p', [[14, 12], [28, 0], [30, 12], [22, 16]], '#2a5ab0'],
      ['p', [[18, 12], [27, 3], [28, 11]], '#5a9ae0', 'c'],
      ['p', [[22, 20], [31, 30], [20, 27]], '#1a4a80'],
      ['r', 8, 24, 4, 7, '#1a3a6a'], ['r', 20, 24, 4, 7, '#1a3a6a'],
      ['e', 16, 20, 11, 7, '#2a6aa8'],
      ['e', 15, 24, 8, 3, '#d8e8f0', 's'],
      ['e', 8, 13, 6.5, 5, '#3a7ab8'],
      ['r', 0, 13, 8, 5, '#3a7ab8'],
      ['r', 0, 17, 8, 1, '#d8e8f0'],
      ['p', [[7, 9], [9, 3], [11, 9]], '#e8e0b0'], ['p', [[10, 9], [14, 4], [13, 10]], '#e8e0b0'],
      ['r', 6, 10, 2, 2, '#201010'], ['d', 6, 10, '#80f0ff'],
    ],
  },
  // --- Línea del Hornerito ---
  arquineo: {
    nombre: 'Arquineo', tipos: ['VOLADOR', 'TIERRA'], base: { ps: 60, atk: 70, def: 65, vel: 65 }, captura: 90, exp: 120,
    desc: 'el hornero constructor', evo: { nivel: 36, a: 'arquitemplillo' },
    movs: [[1, 'picotazo'], [1, 'grunido'], [6, 'revolcon'], [11, 'rasante'], [15, 'adobe'], [20, 'barrazo'], [26, 'pedrada'], [32, 'vuelo_alto'], [40, 'derrumbe']],
    sprite: [
      ['r', 12, 25, 1, 5, '#c8a070'],
      ['r', 16, 25, 1, 5, '#c8a070'],
      ['p', [[18, 22], [29, 29], [20, 26]], '#7a4820'],
      ['e', 23, 16, 8, 8.5, '#c87a40'],
      ['r', 15, 10, 16, 1, '#a85a28', 'c'],
      ['r', 15, 14, 16, 1, '#a85a28', 'c'],
      ['r', 15, 18, 16, 1, '#a85a28', 'c'],
      ['e', 24, 19, 2.5, 3.5, '#3a2010'],
      ['e', 14, 20, 7, 6, '#b06a38'],
      ['e', 12, 22, 4, 4, '#ecd0a8', 's'],
      ['p', [[13, 18], [2, 4], [7, 5], [10, 9], [16, 16]], '#8a5a30'],
      ['r', 4, 6, 3, 1, '#5a3a18'],
      ['r', 7, 9, 3, 1, '#5a3a18'],
      ['r', 10, 12, 3, 1, '#5a3a18'],
      ['e', 9, 13, 5, 4.5, '#a86838'],
      ['e', 9, 9.5, 5, 2, '#8a5a30'],
      ['r', 5, 11, 8, 1, '#ecd0a8', 'c'],
      ['p', [[5, 13], [0, 14.5], [5, 15]], '#3a2a1a'],
      ['r', 7, 12, 2, 2, '#201010'],
      ['d', 7, 12, '#ffffff'],
    ],
  },
  arquitemplillo: {
    nombre: 'Arquitemplillo', tipos: ['TIERRA', 'VOLADOR'], base: { ps: 80, atk: 85, def: 95, vel: 75 }, captura: 45, exp: 200,
    desc: 'el hornero que lleva su templo',
    movs: [[1, 'picotazo'], [1, 'grunido'], [6, 'revolcon'], [11, 'rasante'], [15, 'adobe'], [20, 'barrazo'], [26, 'pedrada'], [32, 'vuelo_alto'], [40, 'derrumbe']],
    sprite: [
      ['e', 22, 14, 8, 9, '#a0603a'],
      ['e', 22, 16, 3, 4, '#3a2010', 's'],
      ['r', 15, 22, 14, 2, '#7a4420'],
      ['r', 12, 26, 1, 5, '#c8a070'], ['r', 17, 26, 1, 5, '#c8a070'],
      ['e', 14, 21, 8, 6, '#b87444'],
      ['e', 12, 23, 5, 4, '#ecd0a8', 's'],
      ['e', 9, 11, 6, 6, '#b06c3a'],
      ['p', [[5, 6], [9, 1], [13, 6]], '#c8884a'],
      ['r', 5, 8, 6, 1, '#ecd0a8', 'c'],
      ['p', [[4, 10], [-1, 12], [4, 13]], '#3a2a1a'],
      ['r', 6, 9, 2, 2, '#201010'], ['d', 6, 9, '#ffd040'],
    ],
  },
  // --- Litoral: diseños de Felipe (Ruta 2 y Villa Camalote) ---
  junquito: {
    nombre: 'Junquito', tipos: ['PLANTA', 'AGUA'], base: { ps: 45, atk: 45, def: 50, vel: 50 }, captura: 120, exp: 60,
    desc: 'el brote de totora que flota en los arroyos', evo: { nivel: 20, a: 'totorarca' },
    movs: [[1, 'embestida'], [1, 'burbujas'], [5, 'yerbazo'], [9, 'bolita'], [13, 'hojarasca'], [17, 'chapuzon'], [24, 'latigo_totora'], [30, 'coletazo_agua']],
    sprite: [
      ['e', 16, 27, 12, 3, '#4898e0', 's'],
      ['r', 12, 25, 1, 4, '#c8b070'], ['r', 16, 26, 1, 5, '#c8b070'], ['r', 20, 25, 1, 4, '#c8b070'],
      ['e', 16, 20, 8, 7, '#58b048'],
      ['r', 15, 4, 2, 11, '#3a8038'],
      ['e', 16, 5, 2, 3.5, '#8a5a2a'],
      ['r', 12, 18, 2, 3, '#201010'], ['r', 18, 18, 2, 3, '#201010'], ['d', 12, 18, '#ffffff'], ['d', 18, 18, '#ffffff'],
      ['r', 15, 23, 2, 1, '#2a6028'],
    ],
  },
  totorarca: {
    nombre: 'Totorarca', tipos: ['PLANTA', 'AGUA'], base: { ps: 75, atk: 82, def: 85, vel: 70 }, captura: 45, exp: 160,
    desc: 'el monarca de los juncales del Litoral',
    movs: [[1, 'embestida'], [1, 'burbujas'], [5, 'yerbazo'], [9, 'bolita'], [13, 'hojarasca'], [17, 'chapuzon'], [24, 'latigo_totora'], [30, 'coletazo_agua']],
    sprite: [
      ['e', 16, 29, 15, 3, '#4898e0', 's'],
      ['r', 6, 3, 2, 16, '#2e7a30'], ['r', 15, 0, 2, 14, '#2e7a30'], ['r', 24, 3, 2, 16, '#2e7a30'],
      ['e', 7, 3, 2, 3, '#8a5a2a'], ['e', 16, 1, 2, 3, '#8a5a2a'], ['e', 25, 3, 2, 3, '#8a5a2a'],
      ['e', 16, 20, 11, 9, '#3a9040'],
      ['e', 16, 24, 7, 4, '#78c858', 's'],
      ['r', 11, 16, 3, 3, '#201010'], ['r', 18, 16, 3, 3, '#201010'], ['d', 11, 16, '#ffffff'], ['d', 18, 16, '#ffffff'],
      ['p', [[9, 13], [14, 14], [9, 15]], '#2a6028'], ['p', [[23, 13], [18, 14], [23, 15]], '#2a6028'],
    ],
  },
  ceibito: {
    nombre: 'Ceibito', tipos: ['PLANTA', 'HADA'], base: { ps: 45, atk: 40, def: 50, vel: 50 }, captura: 90, exp: 62,
    desc: 'el brote de ceibo con poncho de hojas', evo: { nivel: 22, a: 'anahisa' },
    movs: [[1, 'yerbazo'], [1, 'encanto'], [6, 'brillo'], [10, 'matecito'], [14, 'hojarasca'], [19, 'polvo_lunar'], [26, 'semillazo']],
    sprite: [
      ['r', 12, 25, 2, 5, '#8a5a2a'], ['r', 18, 25, 2, 5, '#8a5a2a'],
      ['e', 16, 18, 8, 9, '#c8203a'],
      ['e', 12, 6, 2.5, 3.5, '#e04050'], ['e', 20, 6, 2.5, 3.5, '#e04050'], ['e', 16, 8, 3, 4, '#e83a58'],
      ['p', [[6, 21], [16, 16], [26, 21], [22, 27], [10, 27]], '#40a040'],
      ['r', 16, 17, 1, 9, '#2a7a2a', 'c'],
      ['r', 12, 13, 2, 3, '#201010'], ['r', 18, 13, 2, 3, '#201010'], ['d', 12, 13, '#ffffff'], ['d', 18, 13, '#ffffff'],
      ['d', 10, 16, '#f8a0b0'], ['d', 21, 16, '#f8a0b0'],
    ],
  },
  anahisa: {
    nombre: 'Anahísa', tipos: ['PLANTA', 'HADA'], base: { ps: 75, atk: 70, def: 82, vel: 80 }, captura: 45, exp: 165,
    desc: 'la guardiana mística de los Esteros del Iberá',
    movs: [[1, 'yerbazo'], [1, 'encanto'], [6, 'brillo'], [10, 'matecito'], [14, 'hojarasca'], [19, 'polvo_lunar'], [26, 'semillazo']],
    sprite: [
      ['p', [[7, 31], [16, 13], [25, 31]], '#3a9a48'],
      ['r', 8, 20, 16, 2, '#4898e0', 'c'],
      ['e', 7, 18, 4, 2, '#58b048'], ['e', 25, 18, 4, 2, '#58b048'],
      ['e', 9, 6, 3, 4, '#e83050'], ['e', 23, 6, 3, 4, '#e83050'], ['e', 16, 3, 3, 3, '#e83050'],
      ['e', 16, 10, 6, 5, '#d02040'],
      ['r', 13, 9, 2, 2, '#201010'], ['r', 18, 9, 2, 2, '#201010'],
      ['d', 4, 4, '#ffe0f0'], ['d', 28, 11, '#ffe0f0'], ['d', 3, 24, '#ffe0f0'], ['d', 29, 26, '#ffe0f0'],
    ],
  },
  larvin: {
    nombre: 'Larvín', tipos: ['BICHO', 'AGUA'], base: { ps: 35, atk: 42, def: 35, vel: 65 }, captura: 200, exp: 45,
    desc: 'la larva de los charcos y floreros', evo: { nivel: 14, a: 'mosquillon' },
    movs: [[1, 'aguijon'], [1, 'burbujas'], [6, 'zumbido'], [10, 'picadura'], [15, 'acido'], [22, 'toxibomba']],
    sprite: [
      ['e', 18, 18, 11, 4, '#b0bcc8'],
      ['r', 13, 14, 1, 8, '#8a96a6', 'c'], ['r', 18, 14, 1, 8, '#8a96a6', 'c'], ['r', 23, 14, 1, 8, '#8a96a6', 'c'],
      ['r', 28, 11, 2, 7, '#808a98'], ['d', 30, 11, '#5a6472'],
      ['e', 7, 17, 5, 5, '#a0acb8'],
      ['e', 5, 15, 2, 2, '#101010', 's'], ['e', 9, 15, 2, 2, '#101010', 's'], ['d', 5, 14, '#ffffff'], ['d', 9, 14, '#ffffff'],
      ['d', 7, 20, '#606a78'],
    ],
  },
  mosquillon: {
    nombre: 'Mosquillón', tipos: ['BICHO', 'VENENO'], base: { ps: 55, atk: 72, def: 50, vel: 92 }, captura: 90, exp: 130,
    desc: 'el zumbador rayado del verano',
    movs: [[1, 'aguijon'], [1, 'burbujas'], [6, 'zumbido'], [10, 'picadura'], [15, 'acido'], [22, 'toxibomba']],
    sprite: [
      ['e', 12, 9, 6, 4, '#d8ecf8', 's'], ['e', 21, 8, 6, 4, '#d8ecf8', 's'],
      ['p', [[12, 19], [8, 28], [9, 28], [13, 20]], '#202020'], ['p', [[15, 19], [16, 29], [17, 29], [16, 19]], '#202020'],
      ['p', [[18, 20], [24, 28], [25, 28], [19, 20]], '#202020'],
      ['e', 22, 18, 7, 4, '#202020'],
      ['r', 18, 14, 1, 8, '#f0f0f0', 'c'], ['r', 22, 14, 1, 8, '#f0f0f0', 'c'], ['r', 26, 14, 1, 8, '#f0f0f0', 'c'],
      ['e', 13, 16, 4, 4, '#303030'],
      ['e', 8, 16, 3, 3, '#303030'],
      ['e', 7, 15, 1.5, 1.5, '#d03030', 's'],
      ['r', 0, 17, 5, 1, '#202020'],
    ],
  },
  // --- Selva Misionera: diseños de Felipe (Ruta 3, Minas de Wanda, Puerto Wanda) ---
  peluchin: {
    nombre: 'Peluchín', tipos: ['BICHO'], base: { ps: 40, atk: 35, def: 60, vel: 35 }, captura: 255, exp: 40,
    desc: 'la oruga peluda que pica si la tocás', evo: { nivel: 10, a: 'capullon' },
    movs: [[1, 'embestida'], [1, 'seda'], [5, 'aguijon'], [8, 'bolita'], [12, 'acido'], [16, 'picadura'], [22, 'polvo_toxico'], [30, 'toxibomba']],
    sprite: [
      ['e', 10, 28, 3, 1.5, '#8a5a2a'], ['e', 16, 29, 3, 1.5, '#8a5a2a'], ['e', 22, 28, 3, 1.5, '#8a5a2a'],
      ['e', 16, 20, 12, 9, '#e0b040'],
      ['e', 10, 20, 2.5, 8, '#8a5a2a', 'c'], ['e', 22, 20, 2.5, 8, '#8a5a2a', 'c'],
      ['d', 6, 13, '#f0d070'], ['d', 26, 14, '#f0d070'], ['d', 16, 10, '#f0d070'], ['d', 12, 11, '#f0d070'], ['d', 20, 11, '#f0d070'],
      ['r', 13, 17, 2, 3, '#201010'], ['r', 18, 17, 2, 3, '#201010'], ['d', 13, 17, '#ffffff'], ['d', 18, 17, '#ffffff'],
      ['r', 15, 22, 3, 1, '#a07020'],
    ],
  },
  capullon: {
    nombre: 'Capullón', tipos: ['BICHO', 'VENENO'], base: { ps: 55, atk: 40, def: 85, vel: 25 }, captura: 120, exp: 100,
    desc: 'el capullo de seda que no hay que tocar', evo: { nivel: 20, a: 'polillaca' },
    movs: [[1, 'embestida'], [1, 'seda'], [5, 'aguijon'], [8, 'bolita'], [12, 'acido'], [16, 'picadura'], [22, 'polvo_toxico'], [30, 'toxibomba']],
    sprite: [
      ['r', 15, 0, 2, 6, '#e8e8e8'],
      ['e', 16, 18, 8, 13, '#f0ecd8'],
      ['r', 6, 10, 20, 1, '#c8c0a0', 'c'], ['r', 6, 15, 20, 1, '#c8c0a0', 'c'], ['r', 6, 24, 20, 1, '#c8c0a0', 'c'], ['r', 6, 28, 20, 1, '#c8c0a0', 'c'],
      ['e', 12, 12, 1.5, 1.5, '#a040a0', 's'], ['e', 21, 22, 1.5, 1.5, '#a040a0', 's'], ['e', 11, 26, 1.2, 1.2, '#a040a0', 's'],
      ['r', 12, 18, 8, 4, '#5a4a3a'], ['r', 13, 19, 2, 2, '#f0f040'], ['r', 17, 19, 2, 2, '#f0f040'],
    ],
  },
  polillaca: {
    nombre: 'Polillaca', tipos: ['BICHO', 'VENENO'], base: { ps: 70, atk: 80, def: 65, vel: 88 }, captura: 45, exp: 180,
    desc: 'la polilla bruja con ojos de yaguareté en las alas',
    movs: [[1, 'aguijon'], [1, 'seda'], [8, 'rasante'], [12, 'acido'], [16, 'picadura'], [22, 'polvo_toxico'], [30, 'toxibomba'], [38, 'estallido']],
    sprite: [
      ['e', 8, 13, 8, 10, '#5a3a1a'], ['e', 24, 13, 8, 10, '#5a3a1a'],
      ['e', 9, 24, 5, 5, '#4a2a10'], ['e', 23, 24, 5, 5, '#4a2a10'],
      ['e', 8, 12, 4, 4, '#e0b030', 'c'], ['e', 24, 12, 4, 4, '#e0b030', 'c'],
      ['e', 8, 12, 1.8, 1.8, '#201010', 's'], ['e', 24, 12, 1.8, 1.8, '#201010', 's'],
      ['e', 16, 18, 3, 9, '#7a5a3a'],
      ['p', [[14, 6], [10, 0], [11, 0], [15, 6]], '#5a3a1a'], ['p', [[18, 6], [22, 0], [21, 0], [17, 6]], '#5a3a1a'],
      ['e', 16, 8, 3.5, 3, '#8a6a4a'],
      ['d', 15, 8, '#f0f040'], ['d', 17, 8, '#f0f040'],
      ['d', 2, 26, '#60e0f0'], ['d', 29, 28, '#60e0f0'], ['d', 4, 30, '#60e0f0'], ['d', 27, 3, '#60e0f0'],
    ],
  },
  piedrin: {
    nombre: 'Piedrín', tipos: ['ROCA'], base: { ps: 45, atk: 58, def: 72, vel: 30 }, captura: 150, exp: 60,
    desc: 'el guijarro que camina entre las piedras', evo: { nivel: 25, a: 'micalonco' },
    movs: [[1, 'embestida'], [1, 'adobe'], [6, 'pedrada'], [11, 'revolcon'], [16, 'barrazo'], [21, 'derrumbe'], [28, 'filo_mica']],
    sprite: [
      ['e', 11, 29, 3, 1.5, '#6a6a6a'], ['e', 21, 29, 3, 1.5, '#6a6a6a'],
      ['e', 16, 21, 10, 8, '#9a9a9a'],
      ['e', 12, 17, 3, 2, '#c8c8c8', 's'],
      ['p', [[20, 14], [22, 18], [21, 18]], '#6a6a6a'],
      ['r', 12, 20, 2, 3, '#201010'], ['r', 18, 20, 2, 3, '#201010'], ['d', 12, 20, '#ffffff'], ['d', 18, 20, '#ffffff'],
    ],
  },
  micalonco: {
    nombre: 'Micalonco', tipos: ['ROCA', 'VOLADOR'], base: { ps: 75, atk: 92, def: 95, vel: 72 }, captura: 45, exp: 175,
    desc: 'la lagartija de piedra que planea con alas de mica',
    movs: [[1, 'embestida'], [1, 'adobe'], [6, 'pedrada'], [11, 'rasante'], [16, 'barrazo'], [21, 'derrumbe'], [28, 'filo_mica'], [36, 'vuelo_alto']],
    sprite: [
      ['p', [[6, 16], [16, 4], [26, 16], [16, 20]], '#d8d0b0'],
      ['d', 12, 10, '#ffffff'], ['d', 19, 9, '#ffffff'], ['d', 16, 13, '#ffffff'], ['d', 22, 13, '#ffffff'],
      ['p', [[22, 22], [31, 28], [30, 30], [20, 25]], '#6a6058'],
      ['r', 9, 24, 3, 5, '#5a5048'], ['r', 20, 24, 3, 5, '#5a5048'],
      ['e', 16, 21, 9, 5, '#7a7068'],
      ['e', 6, 18, 5, 4, '#7a7068'],
      ['r', 2, 17, 2, 2, '#201010'], ['d', 2, 17, '#f0e060'],
      ['d', 13, 19, '#e8e8f0'], ['d', 18, 20, '#e8e8f0'], ['d', 15, 23, '#e8e8f0'],
    ],
  },
  geodin: {
    nombre: 'Geodín', tipos: ['ROCA'], base: { ps: 50, atk: 62, def: 82, vel: 25 }, captura: 75, exp: 65,
    desc: 'la geoda con ojitos de amatista', evo: { nivel: 34, a: 'wandacoloso' },
    movs: [[1, 'embestida'], [1, 'adobe'], [7, 'pedrada'], [13, 'barrazo'], [19, 'derrumbe'], [26, 'mordisco'], [34, 'estallido_prisma']],
    sprite: [
      ['r', 9, 25, 3, 5, '#6a6a6a'], ['r', 15, 26, 3, 5, '#6a6a6a'], ['r', 21, 25, 3, 5, '#6a6a6a'],
      ['e', 16, 18, 11, 10, '#8a8a8a'],
      ['p', [[9, 15], [23, 15], [21, 22], [11, 22]], '#2a2a3a'],
      ['e', 13, 18, 1.8, 1.8, '#b060f0', 's'], ['e', 19, 18, 1.8, 1.8, '#b060f0', 's'],
      ['d', 12, 17, '#f0d0ff'], ['d', 18, 17, '#f0d0ff'],
      ['e', 11, 11, 3, 2, '#b0b0b0', 's'],
    ],
  },
  wandacoloso: {
    nombre: 'Wandacoloso', tipos: ['ROCA'], base: { ps: 90, atk: 112, def: 120, vel: 40 }, captura: 45, exp: 220,
    desc: 'el coloso de las Minas de Wanda con cristales en el lomo',
    movs: [[1, 'embestida'], [1, 'adobe'], [7, 'pedrada'], [13, 'barrazo'], [19, 'derrumbe'], [26, 'mordisco'], [34, 'estallido_prisma']],
    sprite: [
      ['p', [[10, 16], [12, 4], [15, 16]], '#a050e0'], ['p', [[14, 16], [17, 1], [20, 16]], '#d8a0ff'],
      ['p', [[19, 16], [23, 6], [25, 16]], '#a050e0'], ['p', [[24, 17], [28, 10], [29, 18]], '#80d0e0'],
      ['r', 8, 25, 4, 6, '#2a2a34'], ['r', 22, 25, 4, 6, '#2a2a34'],
      ['e', 17, 21, 13, 7, '#3a3a44'],
      ['e', 5, 21, 5, 4, '#3a3a44'],
      ['p', [[1, 24], [4, 24], [2, 27]], '#d8a0ff'],
      ['r', 3, 19, 2, 2, '#201010'], ['d', 3, 19, '#e0a0ff'],
    ],
  },
  // --- Norte: diseños de Felipe (Yungas y Quebrada de Humahuaca) ---
  cardito: {
    nombre: 'Cardito', tipos: ['PLANTA'], base: { ps: 50, atk: 60, def: 55, vel: 55 }, captura: 120, exp: 70,
    desc: 'el brote con espinas de los campos secos', evo: { nivel: 30, a: 'rodcardo' },
    movs: [[1, 'yerbazo'], [1, 'grunido'], [8, 'espinas'], [15, 'revolcon'], [22, 'hojarasca'], [28, 'barrazo'], [32, 'remolino'], [38, 'semillazo']],
    sprite: [
      ['r', 15, 22, 2, 8, '#6a8a3a'],
      ['e', 16, 15, 9, 9, '#7aa848'],
      ['p', [[7, 13], [2, 11], [7, 16]], '#c8d880'], ['p', [[25, 13], [30, 11], [25, 16]], '#c8d880'],
      ['p', [[12, 7], [10, 2], [14, 6]], '#c8d880'], ['p', [[20, 7], [22, 2], [18, 6]], '#c8d880'],
      ['e', 16, 7, 4, 3, '#b060c0'],
      ['r', 12, 14, 2, 3, '#201010'], ['r', 18, 14, 2, 3, '#201010'], ['d', 12, 14, '#ffffff'], ['d', 18, 14, '#ffffff'],
      ['e', 11, 29, 5, 1.5, '#a08050', 's'], ['e', 21, 29, 5, 1.5, '#a08050', 's'],
    ],
  },
  rodcardo: {
    nombre: 'Rodcardo', tipos: ['PLANTA', 'TIERRA'], base: { ps: 80, atk: 98, def: 80, vel: 90 }, captura: 45, exp: 190,
    desc: 'el cardo seco que rueda con el viento por las rutas',
    movs: [[1, 'yerbazo'], [1, 'grunido'], [8, 'espinas'], [15, 'revolcon'], [22, 'hojarasca'], [28, 'barrazo'], [32, 'remolino'], [38, 'semillazo']],
    sprite: [
      ['e', 16, 17, 13, 13, '#c8a860'],
      ['r', 3, 10, 26, 1, '#8a6a30', 'c'], ['r', 3, 17, 26, 1, '#8a6a30', 'c'], ['r', 3, 24, 26, 1, '#8a6a30', 'c'],
      ['r', 9, 4, 1, 26, '#8a6a30', 'c'], ['r', 16, 4, 1, 26, '#8a6a30', 'c'], ['r', 23, 4, 1, 26, '#8a6a30', 'c'],
      ['p', [[3, 8], [0, 4], [5, 7]], '#e0d090'], ['p', [[29, 8], [32, 4], [27, 7]], '#e0d090'], ['p', [[4, 27], [0, 31], [6, 28]], '#e0d090'],
      ['e', 16, 17, 6, 4, '#5a4020'],
      ['r', 12, 16, 3, 2, '#f0e040'], ['r', 18, 16, 3, 2, '#f0e040'],
    ],
  },
  farolito: {
    nombre: 'Farolito', tipos: ['FUEGO', 'FANTASMA'], base: { ps: 40, atk: 55, def: 40, vel: 60 }, captura: 90, exp: 65,
    desc: 'la lucecita que engaña a los viajeros de noche', evo: { nivel: 28, a: 'candilejo' },
    movs: [[1, 'brasita'], [1, 'silbido'], [6, 'susto'], [12, 'chispa'], [18, 'fuego_fatuo'], [26, 'mordisco'], [34, 'payada']],
    sprite: [
      ['e', 16, 17, 9, 10, '#40e080'],
      ['e', 16, 18, 6, 7, '#a0ffc0', 's'],
      ['p', [[8, 22], [6, 30], [12, 25]], '#40e080'], ['p', [[24, 22], [26, 30], [20, 25]], '#40e080'], ['p', [[14, 26], [16, 31], [18, 26]], '#40e080'],
      ['p', [[12, 9], [16, 1], [20, 9]], '#40e080'],
      ['e', 13, 16, 1.6, 2.2, '#103020', 's'], ['e', 19, 16, 1.6, 2.2, '#103020', 's'],
      ['r', 14, 21, 4, 1, '#103020'],
    ],
  },
  candilejo: {
    nombre: 'Candilejo', tipos: ['FUEGO', 'FANTASMA'], base: { ps: 60, atk: 75, def: 58, vel: 78 }, captura: 45, exp: 150,
    desc: 'el farol fantasma que silba en la oscuridad', evo: { nivel: 40, a: 'animaura' },
    movs: [[1, 'brasita'], [1, 'silbido'], [6, 'susto'], [12, 'chispa'], [18, 'fuego_fatuo'], [26, 'mordisco'], [34, 'payada'], [44, 'lavazo']],
    sprite: [
      ['r', 15, 0, 2, 4, '#4a4a4a'],
      ['p', [[9, 6], [23, 6], [21, 9], [11, 9]], '#3a3a3a'],
      ['r', 10, 9, 12, 16, '#2a2a2a'],
      ['r', 11, 10, 10, 14, '#40e080'],
      ['e', 16, 17, 4, 5, '#c0ffd0', 's'],
      ['r', 15, 10, 2, 14, '#2a2a2a', 'c'], ['r', 11, 16, 10, 1, '#2a2a2a', 'c'],
      ['p', [[9, 25], [23, 25], [21, 28], [11, 28]], '#3a3a3a'],
      ['e', 5, 18, 3, 6, '#40e080', 's'], ['e', 27, 18, 3, 6, '#40e080', 's'],
      ['d', 13, 13, '#103020'], ['d', 19, 13, '#103020'],
    ],
  },
  animaura: {
    nombre: 'Ánimaura', tipos: ['FUEGO', 'FANTASMA'], base: { ps: 75, atk: 100, def: 72, vel: 98 }, captura: 45, exp: 230,
    desc: 'el alma de fuego verde que recita versos malditos',
    movs: [[1, 'brasita'], [1, 'silbido'], [6, 'susto'], [12, 'chispa'], [18, 'fuego_fatuo'], [26, 'mordisco'], [34, 'payada'], [44, 'lavazo']],
    sprite: [
      ['p', [[4, 30], [16, 10], [28, 30]], '#20a060'],
      ['p', [[6, 30], [10, 20], [12, 31]], '#40e080'], ['p', [[26, 30], [22, 20], [20, 31]], '#40e080'],
      ['e', 16, 10, 7, 7, '#40e080'],
      ['p', [[9, 6], [7, 0], [13, 4]], '#40e080'], ['p', [[23, 6], [25, 0], [19, 4]], '#40e080'], ['p', [[14, 3], [16, 0], [18, 3]], '#a0ffc0'],
      ['e', 16, 11, 5, 4, '#a0ffc0', 's'],
      ['r', 12, 9, 3, 2, '#103020'], ['r', 17, 9, 3, 2, '#103020'],
      ['p', [[13, 13], [19, 13], [16, 15]], '#103020'],
      ['d', 2, 14, '#a0ffc0'], ['d', 29, 12, '#a0ffc0'], ['d', 5, 4, '#a0ffc0'],
    ],
  },
  // --- Psíquicas del Litoral (creadas para el Gimnasio 1; Felipe las puede redibujar) ---
  lechucita: {
    nombre: 'Lechucita', tipos: ['PSIQUICO', 'VOLADOR'], base: { ps: 45, atk: 45, def: 42, vel: 60 }, captura: 90, exp: 64,
    desc: 'la lechuza vizcachera que adivina el futuro', evo: { nivel: 18, a: 'lechuzonte' },
    movs: [[1, 'picotazo'], [1, 'chillido'], [5, 'mareo'], [10, 'rasante'], [15, 'vision'], [24, 'vuelo_alto']],
    sprite: [
      ['r', 12, 24, 2, 7, '#c8a050'], ['r', 18, 24, 2, 7, '#c8a050'],
      ['e', 16, 18, 8, 9, '#a07040'],
      ['e', 16, 21, 5, 5, '#f0e0c0', 's'],
      ['d', 13, 20, '#a07040'], ['d', 18, 22, '#a07040'], ['d', 15, 24, '#a07040'],
      ['e', 16, 9, 7, 6, '#a07040'],
      ['d', 11, 5, '#f0e0c0'], ['d', 20, 6, '#f0e0c0'], ['d', 16, 4, '#f0e0c0'],
      ['e', 13, 9, 2.6, 2.6, '#f0d030', 's'], ['e', 19, 9, 2.6, 2.6, '#f0d030', 's'],
      ['e', 13, 9, 1.2, 1.2, '#201010', 's'], ['e', 19, 9, 1.2, 1.2, '#201010', 's'],
      ['p', [[15, 11], [17, 11], [16, 13]], '#5a4020'],
      ['d', 4, 8, '#f85888'], ['d', 28, 12, '#f85888'], ['d', 6, 20, '#f85888'],
    ],
  },
  lechuzonte: {
    nombre: 'Lechuzonte', tipos: ['PSIQUICO', 'VOLADOR'], base: { ps: 70, atk: 68, def: 65, vel: 88 }, captura: 45, exp: 160,
    desc: 'la lechuza vidente que ve en la oscuridad del estero',
    movs: [[1, 'picotazo'], [1, 'chillido'], [5, 'mareo'], [10, 'rasante'], [15, 'vision'], [24, 'vuelo_alto']],
    sprite: [
      ['p', [[9, 13], [0, 6], [1, 18], [3, 26], [10, 24]], '#6a4028'],
      ['p', [[23, 13], [32, 6], [31, 18], [29, 26], [22, 24]], '#6a4028'],
      ['r', 1, 12, 6, 1, '#f0e0c0'],
      ['r', 2, 17, 6, 1, '#f0e0c0'],
      ['r', 25, 12, 6, 1, '#f0e0c0'],
      ['r', 24, 17, 6, 1, '#f0e0c0'],
      ['r', 12, 26, 2, 5, '#c8a050'],
      ['r', 18, 26, 2, 5, '#c8a050'],
      ['e', 16, 19, 8, 9, '#8a6038'],
      ['e', 16, 21, 5.5, 6, '#f0e0c0', 's'],
      ['r', 11, 19, 10, 1, '#8a6038', 'c'],
      ['r', 11, 23, 10, 1, '#8a6038', 'c'],
      ['e', 16, 9, 8, 6.5, '#8a6038'],
      ['p', [[9, 5], [7, 0], [13, 3]], '#5a3820'],
      ['p', [[23, 5], [25, 0], [19, 3]], '#5a3820'],
      ['e', 12, 9, 3, 3, '#f85888', 's'],
      ['e', 20, 9, 3, 3, '#f85888', 's'],
      ['e', 12, 9, 1.4, 1.4, '#201010', 's'],
      ['e', 20, 9, 1.4, 1.4, '#201010', 's'],
      ['p', [[16, 3], [17.5, 5], [16, 7], [14.5, 5]], '#c040ff'],
      ['p', [[15, 12], [17, 12], [16, 14]], '#f0c030'],
      ['d', 3, 3, '#f85888'],
      ['d', 28, 3, '#f85888'],
      ['d', 6, 29, '#f85888'],
      ['d', 26, 29, '#f85888'],
    ],
  },
  // --- Puna y cordillera: diseños de Felipe ---
  pinguinoide: {
    nombre: 'Pinguinoide', tipos: ['HIELO'], base: { ps: 45, atk: 50, def: 45, vel: 55 }, captura: 120, exp: 66,
    desc: 'el pichón de pingüino que sueña con volar', evo: { nivel: 25, a: 'vientuino' },
    movs: [[1, 'picotazo'], [1, 'escarcha'], [7, 'nevada'], [13, 'granizo'], [20, 'rasante'], [28, 'rayo_hielo'], [36, 'vuelo_alto'], [44, 'ventisca']],
    sprite: [
      ['e', 11, 29, 3, 1.5, '#f0a030'], ['e', 21, 29, 3, 1.5, '#f0a030'],
      ['e', 16, 19, 10, 10, '#c0c8d8'],
      ['e', 16, 21, 6, 7, '#ffffff', 's'],
      ['e', 6, 19, 3, 6, '#a0a8b8'], ['e', 26, 19, 3, 6, '#a0a8b8'],
      ['e', 16, 9, 7, 6, '#c0c8d8'],
      ['r', 12, 8, 2, 3, '#201010'], ['r', 18, 8, 2, 3, '#201010'], ['d', 12, 8, '#ffffff'], ['d', 18, 8, '#ffffff'],
      ['p', [[14, 11], [18, 11], [16, 14]], '#f0a030'],
      ['d', 16, 3, '#a0e0ff'],
    ],
  },
  vientuino: {
    nombre: 'Vientüino', tipos: ['VOLADOR', 'HIELO'], base: { ps: 62, atk: 70, def: 60, vel: 82 }, captura: 45, exp: 145,
    desc: 'el planeador austral con alas de hielo', evo: { nivel: 42, a: 'glaciperador' },
    movs: [[1, 'picotazo'], [1, 'escarcha'], [7, 'nevada'], [13, 'granizo'], [20, 'rasante'], [28, 'rayo_hielo'], [36, 'vuelo_alto'], [44, 'ventisca']],
    sprite: [
      ['p', [[10, 14], [0, 24], [10, 20]], '#a0e0ff'], ['p', [[22, 14], [32, 24], [22, 20]], '#a0e0ff'],
      ['e', 11, 30, 3, 1.5, '#f0a030'], ['e', 21, 30, 3, 1.5, '#f0a030'],
      ['e', 16, 19, 8, 11, '#1a2a5a'],
      ['e', 16, 21, 5, 8, '#ffffff', 's'],
      ['e', 16, 7, 6, 5, '#1a2a5a'],
      ['r', 12, 6, 2, 2, '#a0e0ff'], ['r', 18, 6, 2, 2, '#a0e0ff'],
      ['p', [[14, 9], [18, 9], [16, 12]], '#f0a030'],
    ],
  },
  glaciperador: {
    nombre: 'Glaciperador', tipos: ['VOLADOR', 'HIELO'], base: { ps: 85, atk: 95, def: 80, vel: 92 }, captura: 45, exp: 230,
    desc: 'el pingüino emperador de los glaciares',
    movs: [[1, 'picotazo'], [1, 'escarcha'], [7, 'nevada'], [13, 'granizo'], [20, 'rasante'], [28, 'rayo_hielo'], [36, 'vuelo_alto'], [44, 'ventisca']],
    sprite: [
      ['p', [[8, 10], [0, 26], [8, 22]], '#c0f0ff'], ['p', [[24, 10], [32, 26], [24, 22]], '#c0f0ff'],
      ['e', 11, 30, 3, 1.5, '#f0a030'], ['e', 21, 30, 3, 1.5, '#f0a030'],
      ['e', 16, 19, 9, 12, '#101a40'],
      ['e', 16, 21, 6, 9, '#ffffff', 's'],
      ['e', 11, 12, 2, 2, '#f0c030', 's'], ['e', 21, 12, 2, 2, '#f0c030', 's'],
      ['e', 16, 7, 6, 5, '#101a40'],
      ['p', [[11, 3], [13, 0], [15, 3], [17, 0], [19, 3], [21, 0], [21, 4], [11, 4]], '#a0e0ff'],
      ['r', 12, 7, 2, 2, '#a0e0ff'], ['r', 18, 7, 2, 2, '#a0e0ff'],
      ['p', [[14, 9], [18, 9], [16, 12]], '#f0a030'],
    ],
  },
  glaciolito: {
    nombre: 'Glaciolito', tipos: ['ROCA', 'HIELO'], base: { ps: 55, atk: 65, def: 85, vel: 30 }, captura: 90, exp: 70,
    desc: 'el cubo de hielo y piedra de la cordillera', evo: { nivel: 34, a: 'morenacoloso' },
    movs: [[1, 'embestida'], [1, 'escarcha'], [7, 'adobe'], [13, 'pedrada'], [20, 'granizo'], [28, 'derrumbe'], [36, 'rayo_hielo'], [44, 'ventisca']],
    sprite: [
      ['r', 7, 24, 4, 6, '#6a6a6a'], ['r', 21, 24, 4, 6, '#6a6a6a'], ['r', 12, 25, 3, 5, '#5a5a5a'], ['r', 17, 25, 3, 5, '#5a5a5a'],
      ['r', 6, 9, 20, 16, '#b0e0f0'],
      ['r', 6, 18, 9, 7, '#8a8a8a', 'c'], ['r', 19, 9, 7, 6, '#8a8a8a', 'c'],
      ['r', 8, 10, 4, 2, '#e8f8ff'],
      ['e', 12, 15, 1.8, 1.8, '#40a0ff', 's'], ['e', 20, 15, 1.8, 1.8, '#40a0ff', 's'],
    ],
  },
  morenacoloso: {
    nombre: 'Morenacoloso', tipos: ['ROCA', 'HIELO'], base: { ps: 95, atk: 110, def: 125, vel: 35 }, captura: 45, exp: 225,
    desc: 'el coloso acorazado con hielo del Perito Moreno',
    movs: [[1, 'embestida'], [1, 'escarcha'], [7, 'adobe'], [13, 'pedrada'], [20, 'granizo'], [28, 'derrumbe'], [36, 'rayo_hielo'], [44, 'ventisca']],
    sprite: [
      ['p', [[9, 14], [11, 3], [14, 14]], '#c0f0ff'], ['p', [[14, 14], [17, 1], [20, 14]], '#e8f8ff'], ['p', [[20, 14], [24, 5], [26, 15]], '#c0f0ff'],
      ['r', 7, 25, 5, 6, '#5a5a62'], ['r', 22, 25, 5, 6, '#5a5a62'],
      ['e', 17, 21, 14, 8, '#6a6a72'],
      ['r', 6, 16, 22, 4, '#a0d8f0', 'c'],
      ['e', 5, 21, 5, 4, '#6a6a72'],
      ['p', [[1, 18], [3, 15], [5, 18]], '#c0f0ff'],
      ['r', 3, 20, 2, 2, '#40a0ff'],
    ],
  },
  nevuki: {
    nombre: 'Nevuki', tipos: ['NORMAL', 'HIELO'], base: { ps: 45, atk: 50, def: 42, vel: 65 }, captura: 120, exp: 62,
    desc: 'el zorrito de nieve que juega en las tormentas', evo: { nivel: 18, a: 'nevulon' },
    movs: [[1, 'aranazo'], [1, 'escarcha'], [6, 'pique'], [11, 'nevada'], [16, 'mordisco'], [22, 'granizo'], [30, 'rayo_hielo'], [40, 'ventisca']],
    sprite: [
      ['e', 25, 15, 7, 8, '#f8f8ff', 's'], ['e', 26, 13, 4, 4, '#ffffff', 's'],
      ['r', 10, 23, 3, 6, '#e8e8f8'], ['r', 16, 23, 3, 6, '#e8e8f8'],
      ['e', 14, 20, 8, 6, '#f0f0fa'],
      ['p', [[6, 6], [8, 0], [11, 6]], '#f0f0fa'], ['p', [[14, 6], [17, 0], [19, 6]], '#f0f0fa'],
      ['e', 12, 11, 7, 6, '#f0f0fa'],
      ['p', [[11, 5], [12, 3], [13, 5], [12, 7]], '#60c0ff'],
      ['r', 9, 10, 2, 2, '#201010'], ['r', 14, 10, 2, 2, '#201010'],
      ['d', 6, 13, '#201010'],
    ],
  },
  nevulon: {
    nombre: 'Nevulon', tipos: ['NORMAL', 'HIELO'], base: { ps: 65, atk: 72, def: 60, vel: 88 }, captura: 60, exp: 145,
    desc: 'el zorro de las tres colas de nieve', evo: { nivel: 36, a: 'nevukhan' },
    movs: [[1, 'aranazo'], [1, 'escarcha'], [6, 'pique'], [11, 'nevada'], [16, 'mordisco'], [22, 'granizo'], [30, 'rayo_hielo'], [40, 'ventisca']],
    sprite: [
      ['e', 25, 6, 4.5, 5.5, '#f8f8ff', 's'],
      ['e', 28.5, 14, 3.5, 5.5, '#f8f8ff', 's'],
      ['e', 26, 22, 4.5, 5, '#f8f8ff', 's'],
      ['e', 26, 3, 2, 2, '#a0d8ff', 's'],
      ['e', 29.5, 10, 1.5, 2, '#a0d8ff', 's'],
      ['e', 28, 25, 2, 2, '#a0d8ff', 's'],
      ['r', 7, 22, 2, 8, '#c0e0f8'],
      ['r', 11, 23, 2, 7, '#d0e8f8'],
      ['r', 16, 22, 2, 8, '#c0e0f8'],
      ['r', 20, 23, 2, 7, '#d0e8f8'],
      ['e', 14, 19, 9, 5, '#f0f0fa'],
      ['p', [[7, 15], [15, 15], [14, 19], [8, 19]], '#a0d8ff'],
      ['p', [[5, 7], [6, 0], [9, 6]], '#f0f0fa'],
      ['p', [[12, 6], [14, 0], [16, 7]], '#f0f0fa'],
      ['p', [[6, 6], [6.5, 2.5], [8, 6]], '#60c0ff'],
      ['p', [[13, 6], [14, 2.5], [15, 6]], '#60c0ff'],
      ['e', 10, 10.5, 6, 5, '#f0f0fa'],
      ['p', [[8, 5], [9, 2], [10, 5], [11, 1], [12, 5]], '#60c0ff'],
      ['p', [[5, 10], [0, 12.5], [6, 14]], '#f0f0fa'],
      ['d', 0, 12, '#201010'],
      ['r', 7, 9, 3, 2, '#2040a0'],
      ['d', 8, 9, '#ffffff'],
    ],
  },
  nevukhan: {
    nombre: 'Nevukhan', tipos: ['NORMAL', 'HIELO'], base: { ps: 90, atk: 100, def: 82, vel: 105 }, captura: 45, exp: 235,
    desc: 'la bestia de seis colas con corona de cristales',
    movs: [[1, 'aranazo'], [1, 'escarcha'], [6, 'pique'], [11, 'nevada'], [16, 'mordisco'], [22, 'granizo'], [30, 'rayo_hielo'], [40, 'ventisca']],
    sprite: [
      ['e', 24, 5, 4, 5, '#e0f0ff', 's'], ['e', 28, 11, 4, 5, '#e0f0ff', 's'], ['e', 29, 18, 3, 5, '#e0f0ff', 's'],
      ['e', 27, 25, 4, 4, '#e0f0ff', 's'], ['e', 21, 3, 3, 3, '#e0f0ff', 's'], ['e', 22, 27, 3, 3, '#e0f0ff', 's'],
      ['r', 8, 22, 4, 9, '#a0d0f0'], ['r', 17, 22, 4, 9, '#a0d0f0'],
      ['e', 14, 19, 10, 7, '#f0f0fa'],
      ['r', 6, 18, 16, 1, '#60c0ff', 'c'],
      ['e', 10, 11, 8, 6, '#f0f0fa'],
      ['p', [[4, 5], [6, 1], [8, 4], [10, 0], [12, 4], [14, 1], [16, 5]], '#60c0ff'],
      ['r', 7, 10, 2, 2, '#2040a0'], ['r', 12, 10, 2, 2, '#2040a0'],
      ['d', 3, 13, '#201010'],
    ],
  },
  // --- Para los gimnasios: Espejito (diseñado con Poly), Faeve/Mythfae, Mimetit, Rocorí, Garkol y Venomin (de Felipe) ---
  espejito: {
    nombre: 'Espejito', tipos: ['ACERO', 'PSIQUICO'], base: { ps: 45, atk: 45, def: 65, vel: 45 }, captura: 90, exp: 64,
    desc: 'el espejo de bronce que muestra el futuro', evo: { nivel: 16, a: 'espejon' },
    movs: [[1, 'embestida'], [1, 'mareo'], [6, 'garra_metal'], [10, 'bolita'], [14, 'reflejo'], [20, 'vision'], [30, 'cabeza_hierro']],
    sprite: [
      ['r', 15, 24, 2, 4, '#a07030'], ['e', 16, 29, 4, 1.5, '#a07030'],
      ['e', 16, 14, 11, 11, '#c08a3a'],
      ['e', 16, 14, 8.5, 8.5, '#b8e0f8'],
      ['p', [[10, 9], [14, 7], [11, 13]], '#ffffff', 'c'],
      ['e', 13, 14, 1.5, 2, '#201010', 's'], ['e', 19, 14, 1.5, 2, '#201010', 's'],
      ['d', 3, 6, '#f85888'], ['d', 29, 8, '#f85888'],
    ],
  },
  espejon: {
    nombre: 'Espejón', tipos: ['ACERO', 'PSIQUICO'], base: { ps: 65, atk: 65, def: 90, vel: 60 }, captura: 45, exp: 150,
    desc: 'el espejo de pie de las casonas coloniales', evo: { nivel: 36, a: 'espejonte' },
    movs: [[1, 'embestida'], [1, 'mareo'], [6, 'garra_metal'], [10, 'bolita'], [14, 'reflejo'], [20, 'vision'], [30, 'cabeza_hierro']],
    sprite: [
      ['r', 9, 27, 4, 4, '#8a6020'], ['r', 19, 27, 4, 4, '#8a6020'],
      ['r', 8, 2, 16, 26, '#c08a3a'],
      ['r', 10, 4, 12, 22, '#b8e0f8'],
      ['p', [[11, 6], [16, 5], [12, 12]], '#ffffff', 'c'],
      ['e', 3, 15, 3, 2, '#c08a3a'], ['e', 29, 15, 3, 2, '#c08a3a'],
      ['e', 13, 13, 1.6, 2.2, '#201010', 's'], ['e', 19, 13, 1.6, 2.2, '#201010', 's'],
      ['r', 14, 19, 4, 1, '#5a7a9a'],
      ['d', 2, 4, '#f85888'], ['d', 29, 5, '#f85888'],
    ],
  },
  espejonte: {
    nombre: 'Espejonte', tipos: ['ACERO', 'PSIQUICO'], base: { ps: 85, atk: 90, def: 115, vel: 70 }, captura: 45, exp: 230,
    desc: 'el gran espejo coronado que ve todos los futuros',
    movs: [[1, 'embestida'], [1, 'mareo'], [6, 'garra_metal'], [10, 'bolita'], [14, 'reflejo'], [20, 'vision'], [30, 'cabeza_hierro']],
    sprite: [
      ['p', [[9, 6], [11, 0], [14, 4], [16, 0], [18, 4], [21, 0], [23, 6]], '#f0c030'],
      ['r', 7, 27, 5, 4, '#8a6020'], ['r', 20, 27, 5, 4, '#8a6020'],
      ['e', 16, 17, 11, 12, '#d0a040'],
      ['e', 16, 17, 8.5, 9.5, '#c8a0f0'],
      ['p', [[10, 12], [15, 9], [11, 17]], '#ffffff', 'c'],
      ['e', 2, 16, 3, 5, '#d0a040'], ['e', 30, 16, 3, 5, '#d0a040'],
      ['e', 12, 16, 2, 2.5, '#f85888', 's'], ['e', 20, 16, 2, 2.5, '#f85888', 's'],
      ['d', 16, 3, '#f85888'],
    ],
  },
  faeve: {
    nombre: 'Faeve', tipos: ['HADA'], base: { ps: 50, atk: 40, def: 45, vel: 60 }, captura: 75, exp: 62,
    desc: 'el duendecillo de orejas como pétalos', evo: { nivel: 20, a: 'mythfae' }, evoPiedra: { nectarFloral: 'mythfae', piedraNoche: 'duskfae', velaAnima: 'wraithfae' },
    movs: [[1, 'aranazo'], [1, 'encanto'], [6, 'brillo'], [12, 'mareo'], [18, 'polvo_lunar'], [24, 'vision']],
    sprite: [
      ['e', 25, 20, 6, 5, '#ffffff', 's'],
      ['r', 11, 23, 3, 6, '#f4f0f0'], ['r', 17, 23, 3, 6, '#f4f0f0'],
      ['e', 15, 20, 8, 6, '#f4f0f0'],
      ['e', 8, 11, 3, 7, '#f8b8d0'], ['e', 22, 11, 3, 7, '#f8b8d0'],
      ['e', 15, 11, 7, 6, '#f4f0f0'],
      ['r', 9, 16, 12, 2, '#f878a8'],
      ['e', 12, 11, 1.6, 2, '#3080f0', 's'], ['e', 18, 11, 1.6, 2, '#3080f0', 's'],
      ['d', 15, 14, '#c06080'],
    ],
  },
  mythfae: {
    nombre: 'Mythfae', tipos: ['HADA', 'PSIQUICO'], base: { ps: 70, atk: 65, def: 70, vel: 85 }, captura: 45, exp: 165,
    desc: 'el oráculo de tercer ojo que siempre levita',
    movs: [[1, 'aranazo'], [1, 'encanto'], [6, 'brillo'], [12, 'mareo'], [18, 'polvo_lunar'], [24, 'vision']],
    sprite: [
      ['e', 16, 30, 9, 1.5, '#f0b0e0', 's'],
      ['e', 25, 19, 6, 5, '#d8c0f0', 's'],
      ['e', 16, 20, 8, 6, '#c8b0e8'],
      ['e', 8, 7, 3, 6, '#c8b0e8'], ['e', 24, 7, 3, 6, '#c8b0e8'],
      ['e', 16, 11, 7, 6, '#c8b0e8'],
      ['p', [[16, 5], [18, 7], [16, 9], [14, 7]], '#f85888'],
      ['e', 13, 12, 1.5, 1.8, '#4020a0', 's'], ['e', 19, 12, 1.5, 1.8, '#4020a0', 's'],
      ['d', 3, 14, '#f85888'], ['d', 29, 26, '#f85888'], ['d', 5, 26, '#ffe0f0'],
    ],
  },
  // ===== Región 5: diseños de Felipe (Fantasma / Siniestro) =====
  howlup: {
    nombre: 'Howlup', tipos: ['DRAGON'], base: { ps: 55, atk: 70, def: 50, vel: 65 }, captura: 75, exp: 70,
    desc: 'el dragoncito que le aúlla a la luna', evo: { nivel: 40, a: 'phantolycan' },
    movs: [[1, 'aranazo'], [1, 'grunido'], [6, 'mordisco'], [12, 'aliento'], [18, 'susto'], [24, 'colmillo_niebla'], [32, 'garra_dragon'], [40, 'mordida_sombra'], [48, 'luz_mala'], [56, 'furia_dragon']],
    sprite: [
      ['e', 17, 29, 13, 2.5, '#2a2040', 's'],
      ['p', [[22, 22], [30, 15], [28, 24]], '#4a4e6a'],
      ['p', [[19, 17], [26, 10], [24, 19]], '#5a5e8a'],
      ['e', 17, 22, 7, 6, '#4a4e6a'],
      ['e', 15, 23, 4, 4, '#8a90b0'],
      ['r', 11, 25, 3, 5, '#3a3e58'], ['r', 19, 25, 3, 5, '#3a3e58'],
      ['e', 12, 13, 6, 5, '#4a4e6a'],
      ['e', 8, 10, 3, 2.5, '#5a5e7a'],
      ['p', [[13, 9], [16, 3], [17, 10]], '#2e3048'], ['p', [[10, 9], [10, 4], [13, 8]], '#2e3048'],
      ['e', 12, 12, 1.6, 1.6, '#f8e060', 's'], ['d', 12, 12, '#202020'],
      ['d', 5, 7, '#c0c8f0'], ['d', 4, 5, '#c0c8f0'], ['d', 3, 8, '#c0c8f0'],
    ],
  },
  phantolycan: {
    nombre: 'Phantolycan', tipos: ['DRAGON', 'FANTASMA'], base: { ps: 85, atk: 112, def: 78, vel: 100 }, captura: 45, exp: 245,
    desc: 'el lobo dragón hecho de niebla',
    movs: [[1, 'aranazo'], [1, 'grunido'], [6, 'mordisco'], [12, 'aliento'], [18, 'susto'], [24, 'colmillo_niebla'], [32, 'garra_dragon'], [40, 'mordida_sombra'], [48, 'luz_mala'], [56, 'furia_dragon']],
    sprite: [
      ['e', 16, 29, 14, 2.5, '#6a5a98', 's'],
      ['p', [[24, 18], [31, 9], [30, 15], [31, 22], [26, 22]], '#7a70a8'],
      ['p', [[14, 15], [19, 3], [22, 9], [26, 4], [24, 16]], '#5a4e88'],
      ['r', 21, 21, 3, 8, '#2e2848'], ['r', 25, 21, 3, 7, '#2e2848'],
      ['e', 17, 19, 9, 5, '#3a3458'],
      ['p', [[10, 16], [14, 12], [18, 15], [22, 11], [26, 16]], '#7a70a8'],
      ['r', 8, 21, 3, 8, '#2e2848'], ['r', 12, 22, 3, 7, '#2e2848'],
      ['r', 8, 28, 3, 1, '#d0d0f0', 's'], ['r', 21, 28, 3, 1, '#d0d0f0', 's'],
      ['e', 7, 14, 5, 4, '#3a3458'],
      ['p', [[1, 16], [6, 13], [6, 18]], '#3a3458'],
      ['p', [[5, 11], [6, 4], [9, 10]], '#2a2440'], ['p', [[8, 11], [12, 5], [12, 12]], '#2a2440'],
      ['e', 6, 13, 1.7, 1.2, '#80f0f0', 's'],
      ['d', 2, 17, '#ffffff'], ['d', 4, 17, '#ffffff'],
      ['d', 28, 6, '#b0a8e0'], ['d', 3, 24, '#b0a8e0'], ['d', 30, 26, '#b0a8e0'],
    ],
  },
  sparknight: {
    nombre: 'Sparknight', tipos: ['DRAGON'], base: { ps: 50, atk: 65, def: 50, vel: 75 }, captura: 75, exp: 70,
    desc: 'el dragoncito que se esconde entre las rocas', evo: { nivel: 36, a: 'umbratail' },
    movs: [[1, 'aranazo'], [1, 'grunido'], [6, 'pique'], [12, 'aliento'], [18, 'mordisco'], [24, 'emboscada'], [30, 'garra_dragon'], [36, 'mordida_sombra'], [44, 'noche_cerrada'], [52, 'furia_dragon']],
    sprite: [
      ['e', 16, 30, 9, 1.5, '#303030', 's'],
      ['p', [[21, 24], [30, 20], [29, 23], [22, 27]], '#3a3a44'], ['p', [[28, 18], [31, 17], [30, 22]], '#3a3a44'],
      ['e', 16, 22, 7, 6, '#3a3a44'],
      ['r', 10, 25, 4, 5, '#3a3a44'], ['r', 18, 25, 4, 5, '#3a3a44'],
      ['r', 10, 28, 4, 2, '#f0f0f0', 's'], ['r', 18, 28, 4, 2, '#f0f0f0', 's'],
      ['p', [[9, 9], [5, 2], [12, 7]], '#3a3a44'], ['p', [[21, 9], [25, 2], [18, 7]], '#3a3a44'],
      ['e', 15, 12, 7, 6, '#3a3a44'],
      ['d', 6, 3, '#f0f0f0'], ['d', 24, 3, '#f0f0f0'],
      ['e', 12, 12, 2, 2.3, '#80e060', 's'], ['e', 18, 12, 2, 2.3, '#80e060', 's'],
      ['r', 12, 11, 1, 3, '#101010', 's'], ['r', 18, 11, 1, 3, '#101010', 's'],
      ['d', 15, 16, '#c06080'],
    ],
  },
  umbratail: {
    nombre: 'Umbratail', tipos: ['DRAGON', 'SINIESTRO'], base: { ps: 80, atk: 110, def: 75, vel: 115 }, captura: 45, exp: 245,
    desc: 'el dragón negro que vuela sin hacer ruido',
    movs: [[1, 'aranazo'], [1, 'grunido'], [6, 'pique'], [12, 'aliento'], [18, 'mordisco'], [24, 'emboscada'], [30, 'garra_dragon'], [36, 'mordida_sombra'], [44, 'noche_cerrada'], [52, 'furia_dragon']],
    sprite: [
      ['e', 16, 30, 13, 1.6, '#201828', 's'],
      ['p', [[14, 15], [2, 2], [6, 10], [1, 13], [8, 17]], '#22202c'], ['p', [[18, 15], [30, 2], [26, 10], [31, 13], [24, 17]], '#22202c'],
      ['p', [[13, 15], [5, 6], [8, 15]], '#3a3448', 's'], ['p', [[19, 15], [27, 6], [24, 15]], '#3a3448', 's'],
      ['p', [[20, 24], [31, 27], [29, 29], [19, 27]], '#22202c'], ['p', [[29, 25], [31, 22], [31, 29]], '#22202c'],
      ['e', 16, 21, 6, 6, '#22202c'],
      ['r', 11, 24, 3, 6, '#22202c'], ['r', 18, 24, 3, 6, '#22202c'],
      ['p', [[12, 10], [8, 6], [13, 8]], '#22202c'], ['p', [[20, 10], [24, 6], [19, 8]], '#22202c'],
      ['e', 16, 11, 5, 4, '#22202c'],
      ['e', 14, 11, 1.5, 1.2, '#c8f040', 's'], ['e', 18, 11, 1.5, 1.2, '#c8f040', 's'],
      ['e', 16, 14.5, 1.6, 1, '#b060f0', 's'],
      ['d', 16, 18, '#b060f0'], ['d', 16, 21, '#b060f0'], ['d', 16, 24, '#b060f0'],
    ],
  },
  duskfae: {
    nombre: 'Duskfae', tipos: ['HADA', 'SINIESTRO'], base: { ps: 70, atk: 95, def: 70, vel: 95 }, captura: 45, exp: 184,
    desc: 'el duende oscuro que castiga a los que dañan la naturaleza',
    movs: [[1, 'aranazo'], [1, 'encanto'], [6, 'brillo'], [12, 'mordisco'], [18, 'polvo_lunar'], [24, 'emboscada'], [32, 'mordida_sombra'], [40, 'resplandor'], [48, 'noche_cerrada']],
    sprite: [
      ['e', 26, 18, 5, 5, '#202030', 's'], ['e', 28, 13, 3, 3, '#303048', 's'], ['e', 29, 9, 2, 2, '#404060', 's'],
      ['r', 11, 23, 3, 6, '#1a1a28'], ['r', 17, 23, 3, 6, '#1a1a28'],
      ['r', 11, 28, 3, 1, '#ff40a0', 's'], ['r', 17, 28, 3, 1, '#ff40a0', 's'],
      ['e', 15, 20, 8, 6, '#1a1a28'],
      ['p', [[10, 9], [1, 1], [4, 8], [2, 11], [9, 13]], '#1a1a28'], ['p', [[20, 9], [29, 1], [26, 8], [28, 11], [21, 13]], '#1a1a28'],
      ['p', [[9, 10], [3, 4], [8, 12]], '#ff40a0', 's'], ['p', [[21, 10], [27, 4], [22, 12]], '#ff40a0', 's'],
      ['e', 15, 12, 7, 6, '#1a1a28'],
      ['e', 12, 12, 1.7, 1.8, '#ff40a0', 's'], ['e', 18, 12, 1.7, 1.8, '#ff40a0', 's'],
      ['r', 13, 15, 5, 1, '#ff80c0', 's'],
    ],
  },
  wraithfae: {
    nombre: 'Wraithfae', tipos: ['HADA', 'FANTASMA'], base: { ps: 75, atk: 90, def: 75, vel: 90 }, captura: 45, exp: 184,
    desc: 'el ánima que atraviesa las paredes con polvo de estrellas',
    movs: [[1, 'aranazo'], [1, 'encanto'], [6, 'brillo'], [12, 'susto'], [18, 'polvo_lunar'], [24, 'alarido'], [32, 'luz_mala'], [40, 'resplandor'], [48, 'payada']],
    sprite: [
      ['e', 16, 30, 7, 1.5, '#c0b0e0', 's'],
      ['e', 26, 17, 4, 6, '#ff70b0', 's'], ['e', 27, 13, 2.5, 4, '#ffb0d8', 's'],
      ['p', [[8, 18], [24, 18], [20, 27], [16, 25], [12, 28]], '#a8b4cc'],
      ['e', 16, 18, 8, 5, '#a8b4cc'],
      ['e', 9, 7, 2.5, 6, '#a8b4cc'], ['e', 23, 7, 2.5, 6, '#a8b4cc'],
      ['e', 9, 8, 1, 3.5, '#ff90c8', 's'], ['e', 23, 8, 1, 3.5, '#ff90c8', 's'],
      ['e', 16, 11, 7, 6, '#b8c4dc'],
      ['e', 13, 11, 2, 2, '#f0f8ff', 's'], ['e', 19, 11, 2, 2, '#f0f8ff', 's'],
      ['d', 4, 22, '#fff0a0'], ['d', 6, 26, '#ffd0f0'], ['d', 3, 17, '#fff0a0'], ['d', 28, 26, '#fff0a0'],
    ],
  },
  // ===== Diseños de Poly (Gimnasio 5) =====
  escarchin: {
    nombre: 'Escarchín', tipos: ['HIELO'], base: { ps: 45, atk: 55, def: 55, vel: 50 }, captura: 75, exp: 64,
    desc: 'el pequeño explorador de hielo de la cordillera', evo: { nivel: 28, a: 'glaciar' },
    movs: [[1, 'aranazo'], [1, 'escarcha'], [6, 'nevada'], [11, 'pique'], [16, 'granizo'], [22, 'puno_hielo'], [28, 'susto'], [33, 'tajo_espectral'], [38, 'rayo_hielo'], [44, 'danza_espada'], [50, 'luz_mala']],
    sprite: [
      ['e', 16, 30, 11, 1.5, '#7090b0', 's'],
      ['p', [[22, 22], [31, 18], [30, 24], [24, 26]], '#a8d0f0'], ['p', [[27, 20], [31, 12], [30, 21]], '#78b8f0'],
      ['p', [[14, 16], [16, 7], [19, 15]], '#78b8f0'], ['p', [[18, 16], [21, 9], [23, 17]], '#5aa0e8'],
      ['p', [[22, 18], [25, 12], [26, 19]], '#78b8f0'], ['p', [[16, 15], [18, 9], [20, 15]], '#3a4a70'],
      ['e', 18, 22, 8, 5, '#c8e4f8'],
      ['e', 15, 24, 4, 3, '#f4f8fc', 's'],
      ['r', 11, 24, 3, 5, '#c8e4f8'], ['r', 21, 24, 3, 5, '#c8e4f8'],
      ['r', 11, 28, 3, 2, '#283050', 's'], ['r', 21, 28, 3, 2, '#283050', 's'],
      ['e', 10, 15, 6, 5, '#d8ecfa'], ['e', 5, 17, 3, 2, '#e8f4fc'],
      ['p', [[8, 11], [9, 2], [12, 10]], '#78b8f0'], ['p', [[11, 11], [14, 3], [15, 12]], '#a8d8f8'], ['p', [[6, 12], [4, 5], [8, 11]], '#5aa0e8'],
      ['e', 9, 15, 1.8, 2, '#2a6ad8', 's'], ['d', 9, 14, '#ffffff'],
    ],
  },
  glaciar: {
    nombre: 'Glaciar', tipos: ['HIELO', 'FANTASMA'], base: { ps: 70, atk: 92, def: 80, vel: 85 }, captura: 45, exp: 150,
    desc: 'el guerrero de hielo con cuchillas en las muñecas', evo: { nivel: 46, a: 'andespectro' },
    movs: [[1, 'aranazo'], [1, 'escarcha'], [6, 'nevada'], [11, 'pique'], [16, 'granizo'], [22, 'puno_hielo'], [28, 'susto'], [33, 'tajo_espectral'], [38, 'rayo_hielo'], [44, 'danza_espada'], [50, 'luz_mala']],
    sprite: [
      ['e', 16, 31, 8, 1, '#405070', 's'],
      ['p', [[8, 18], [3, 30], [10, 21]], '#a8d8f8'], ['p', [[24, 18], [29, 30], [22, 21]], '#a8d8f8'],
      ['r', 12, 20, 3, 10, '#1e2a48'], ['r', 17, 20, 3, 10, '#1e2a48'],
      ['r', 12, 22, 3, 4, '#d8ecfa'], ['r', 17, 22, 3, 4, '#d8ecfa'],
      ['r', 11, 29, 4, 2, '#1e2a48'], ['r', 17, 29, 4, 2, '#1e2a48'],
      ['r', 8, 12, 3, 9, '#1e2a48'], ['r', 21, 12, 3, 9, '#1e2a48'],
      ['p', [[11, 11], [21, 11], [19, 21], [13, 21]], '#1e2a48'],
      ['p', [[13, 12], [19, 12], [16, 19]], '#d8ecfa'],
      ['p', [[7, 13], [4, 4], [11, 11]], '#78b8f0'], ['p', [[25, 13], [28, 4], [21, 11]], '#78b8f0'],
      ['e', 16, 8, 3.5, 3.5, '#d8ecfa'],
      ['p', [[13, 7], [13, 0], [16, 5]], '#a8d8f8'], ['p', [[16, 5], [19, 0], [19, 7]], '#78b8f0'],
      ['d', 15, 8, '#2a6ad8'], ['d', 17, 8, '#2a6ad8'],
    ],
  },
  andespectro: {
    nombre: 'Andespectro', tipos: ['HIELO', 'FANTASMA'], base: { ps: 80, atk: 122, def: 82, vel: 112 }, captura: 45, exp: 250,
    desc: 'el espíritu del guerrero de la cordillera, con espada y escudo de hielo',
    movs: [[1, 'aranazo'], [1, 'escarcha'], [6, 'nevada'], [11, 'pique'], [16, 'granizo'], [22, 'puno_hielo'], [28, 'susto'], [33, 'tajo_espectral'], [38, 'rayo_hielo'], [44, 'danza_espada'], [50, 'luz_mala']],
    sprite: [
      ['e', 16, 28, 13, 3, '#5a2a90', 's'],
      ['p', [[2, 27], [5, 17], [8, 27]], '#9a50e0', 's'], ['p', [[24, 27], [28, 16], [31, 27]], '#9a50e0', 's'],
      ['p', [[11, 20], [7, 29], [11, 30], [15, 22]], '#1a2040'], ['p', [[17, 20], [22, 29], [26, 30], [20, 20]], '#1a2040'],
      ['e', 16, 17, 5, 5, '#1a2040'],
      ['p', [[14, 14], [18, 14], [16, 20]], '#4a7ad8'],
      ['p', [[11, 16], [0, 27], [2, 28], [13, 18]], '#a8d8f8'], ['r', 11, 15, 3, 3, '#3a2a70'],
      ['p', [[20, 8], [29, 10], [28, 24], [21, 22]], '#6a4ae0'],
      ['p', [[22, 10], [27, 11], [26, 20], [22, 18]], '#9a8af8', 's'],
      ['d', 24, 15, '#f0e0ff'], ['d', 26, 15, '#f0e0ff'], ['r', 24, 17, 3, 1, '#f0e0ff', 's'],
      ['e', 15, 9, 3.5, 3.5, '#1a2040'],
      ['p', [[13, 8], [10, 1], [15, 6]], '#4a7ad8'], ['p', [[15, 6], [18, 0], [18, 8]], '#6a9af0'], ['p', [[17, 8], [22, 3], [19, 10]], '#4a7ad8'],
      ['r', 13, 11, 4, 1, '#2a3060', 's'],
      ['e', 14, 9, 1.4, 1, '#c070ff', 's'],
    ],
  },
  umbracor: {
    nombre: 'Umbracor', tipos: ['SINIESTRO', 'ACERO'], base: { ps: 95, atk: 122, def: 112, vel: 60 }, captura: 45, exp: 250,
    desc: 'el caballero de la sombra, espíritu de un guerrero antiguo',
    movs: [[1, 'aranazo'], [1, 'grunido'], [6, 'garra_metal'], [12, 'mordisco'], [18, 'emboscada'], [26, 'cabeza_hierro'], [34, 'tajo_abisal'], [42, 'danza_espada'], [50, 'noche_cerrada']],
    sprite: [
      ['e', 16, 29, 14, 3, '#3a1a5a', 's'],
      ['p', [[1, 29], [4, 13], [8, 29]], '#7a3ab0', 's'], ['p', [[24, 29], [28, 11], [31, 29]], '#7a3ab0', 's'],
      ['p', [[9, 10], [23, 10], [28, 28], [4, 28]], '#2a1a3a'],
      ['r', 11, 21, 4, 9, '#3a3a48'], ['r', 17, 21, 4, 9, '#3a3a48'],
      ['r', 11, 23, 4, 2, '#8a8aa0', 's'], ['r', 17, 23, 4, 2, '#8a8aa0', 's'],
      ['r', 22, 12, 3, 9, '#3a3a48'],
      ['p', [[9, 10], [23, 10], [21, 22], [11, 22]], '#3a3a48'],
      ['e', 16, 15.5, 5.5, 4, '#7a1840', 's'],
      ['p', [[11, 13], [12.5, 16], [14, 13]], '#f0f0f8', 's'], ['p', [[14, 13], [15.5, 16], [17, 13]], '#f0f0f8', 's'],
      ['p', [[17, 13], [18.5, 16], [20, 13]], '#f0f0f8', 's'], ['p', [[20, 13], [21, 15], [21.5, 13]], '#f0f0f8', 's'],
      ['p', [[12, 19], [13.5, 16], [15, 19]], '#f0f0f8', 's'], ['p', [[15, 19], [16.5, 16], [18, 19]], '#f0f0f8', 's'], ['p', [[18, 19], [19.5, 16.5], [21, 19]], '#f0f0f8', 's'],
      ['p', [[4, 12], [9, 7], [12, 12]], '#8a8aa0'], ['p', [[28, 12], [23, 7], [20, 12]], '#8a8aa0'],
      ['e', 16, 7, 4, 3.5, '#3a3a48'],
      ['p', [[12, 6], [9, 0], [14, 4]], '#3a3a48'], ['p', [[20, 6], [23, 0], [18, 4]], '#3a3a48'],
      ['d', 14, 7, '#ff3030'], ['d', 18, 7, '#ff3030'],
      ['r', 7, 12, 3, 8, '#3a3a48'],
      ['p', [[9, 18], [0, 31], [3, 31], [11, 20]], '#c0c0d4'], ['p', [[9, 19], [1, 30], [2, 30.5], [10, 20]], '#e8e8f8', 's'],
      ['r', 7, 17, 5, 2, '#5a3a8a', 's'],
    ],
  },
  // ===== Región 6: diseños de Felipe y Poly =====
  carpibarro: {
    nombre: 'Carpibarro', tipos: ['AGUA'], base: { ps: 70, atk: 55, def: 60, vel: 35 }, captura: 75, exp: 68,
    desc: 'el carpincho con botas de barro que avisa si el agua está limpia', evo: { nivel: 34, a: 'glyptopampa' },
    movs: [[1, 'embestida'], [1, 'bolita'], [6, 'burbujas'], [11, 'revolcon'], [16, 'disparo_lodo'], [22, 'chapuzon'], [28, 'relajo'], [34, 'derrumbe'], [42, 'cola_acuatica'], [52, 'terremoto']],
    sprite: [
      ['e', 16, 29, 11, 1.5, '#5a4030', 's'],
      ['e', 17, 20, 10, 7, '#b08a5a'],
      ['e', 15, 23, 5, 3, '#c8a878', 's'],
      ['r', 9, 23, 4, 6, '#b08a5a'], ['r', 21, 23, 4, 6, '#b08a5a'],
      ['r', 9, 25, 4, 4, '#5a3a20'], ['r', 21, 25, 4, 4, '#5a3a20'],
      ['d', 10, 25, '#7a5a3a'], ['d', 23, 26, '#7a5a3a'],
      ['e', 8, 15, 6, 5, '#b08a5a'],
      ['r', 2, 14, 5, 5, '#a07a4a'],
      ['e', 5, 10.5, 1.2, 1.2, '#8a6a3a'], ['e', 11, 11, 1.2, 1.2, '#8a6a3a'],
      ['e', 8, 14, 1.2, 1.2, '#202020', 's'], ['d', 3, 15, '#3a2a1a'],
      ['e', 26, 18, 1.5, 1.5, '#8a6a3a'],
    ],
  },
  glyptopampa: {
    nombre: 'Glyptopampa', tipos: ['AGUA', 'TIERRA'], base: { ps: 105, atk: 100, def: 125, vel: 40 }, captura: 45, exp: 230,
    desc: 'el gliptodonte gigante con caparazón de tosca pampeana',
    movs: [[1, 'embestida'], [1, 'bolita'], [6, 'burbujas'], [11, 'revolcon'], [16, 'disparo_lodo'], [22, 'chapuzon'], [28, 'relajo'], [34, 'derrumbe'], [42, 'cola_acuatica'], [52, 'terremoto']],
    sprite: [
      ['e', 16, 29, 14, 1.8, '#4a3a2a', 's'],
      ['p', [[25, 22], [31, 25], [31, 29], [26, 27]], '#8a6a4a'], ['e', 30, 27, 2.5, 2.5, '#6a5a4a'],
      ['r', 8, 22, 4, 7, '#6a5040'], ['r', 22, 22, 4, 7, '#6a5040'],
      ['e', 17, 17, 11, 9, '#c8a070'],
      ['e', 17, 15, 9, 6, '#d8b888', 's'],
      ['e', 12, 14, 2, 2, '#a07a50', 's'], ['e', 17, 12, 2, 2, '#a07a50', 's'], ['e', 22, 14, 2, 2, '#a07a50', 's'],
      ['e', 14, 19, 2, 2, '#a07a50', 's'], ['e', 20, 19, 2, 2, '#a07a50', 's'], ['e', 25, 18, 1.6, 1.6, '#a07a50', 's'],
      ['r', 6, 24, 22, 2, '#8a6a4a'],
      ['e', 5, 19, 5, 4, '#9a7a50'],
      ['r', 0, 18, 4, 4, '#8a6a40'],
      ['p', [[3, 15], [8, 14], [7, 17], [3, 17]], '#7a7068'],
      ['e', 5, 18, 1.1, 1.1, '#202020', 's'], ['d', 1, 19, '#3a2a1a'],
      ['d', 15, 9, '#6ab8e8'], ['d', 21, 10, '#6ab8e8'],
    ],
  },
  azularza: {
    nombre: 'Azularza', tipos: ['VOLADOR', 'AGUA'], base: { ps: 70, atk: 90, def: 65, vel: 115 }, captura: 45, exp: 175,
    desc: 'la garza de lluvia que condensa el agua con sus alas',
    movs: [[1, 'picotazo'], [1, 'burbujas'], [6, 'rasante'], [12, 'chapuzon'], [18, 'vuelo_alto'], [24, 'rafaga_pluvial'], [32, 'coletazo_agua'], [40, 'torrente']],
    sprite: [
      ['e', 16, 31, 6, 1, '#4a6a8a', 's'],
      ['p', [[17, 21], [12, 26], [16, 31], [10, 30], [8, 25]], '#80e0f0', 's'],
      ['p', [[19, 21], [22, 28], [27, 31], [21, 31]], '#5ac8f0', 's'],
      ['p', [[14, 14], [1, 1], [4, 9], [2, 12], [9, 17]], '#2a5ac8'], ['p', [[13, 15], [4, 6], [8, 15]], '#ffffff', 's'],
      ['p', [[19, 14], [31, 3], [29, 10], [31, 13], [24, 18]], '#2a5ac8'], ['p', [[20, 15], [28, 7], [25, 16]], '#40c8e8', 's'],
      ['r', 14, 22, 1, 7, '#303040'], ['r', 18, 22, 1, 7, '#303040'],
      ['e', 16, 18, 5, 5.5, '#f4f8fc'],
      ['p', [[18, 14], [22, 17], [20, 23], [17, 21]], '#2a5ac8'],
      ['p', [[13, 15], [12, 10], [13, 7], [16, 7], [15, 10], [16, 15]], '#f4f8fc'],
      ['e', 14.5, 6, 3.5, 3, '#f4f8fc'],
      ['p', [[12, 6], [0, 8], [12, 7.5]], '#e0b040'],
      ['p', [[11, 4.5], [18, 4], [18, 6], [11, 6]], '#202838', 's'],
      ['d', 14, 5, '#40d0ff'],
      ['p', [[16, 4], [22, 0], [19, 4], [24, 3], [17, 7]], '#40c8e8'],
    ],
  },
  // ===== Región 7: diseños de Felipe =====
  motorb: {
    nombre: 'Motorb', tipos: ['FUEGO', 'ELECTRICO'], base: { ps: 45, atk: 40, def: 50, vel: 70 }, captura: 75, exp: 64,
    desc: 'la bujía flotante que suena como una moto', evo: { nivel: 28, a: 'dynacore' },
    movs: [[1, 'embestida'], [1, 'chispa'], [6, 'chispazo'], [11, 'brasita'], [16, 'pique'], [22, 'fogon'], [28, 'rayo'], [34, 'lavazo'], [40, 'turbo_plasma'], [48, 'trueno'], [56, 'erupcion']],
    sprite: [
      ['e', 16, 30, 7, 1.2, '#3a3030', 's'],
      ['p', [[9, 17], [3, 12], [2, 20]], '#4a4a58'], ['p', [[23, 17], [29, 12], [30, 20]], '#4a4a58'],
      ['d', 2, 11, '#f8e040'], ['d', 30, 11, '#f8e040'], ['d', 1, 21, '#f8e040'], ['d', 31, 21, '#f8e040'],
      ['e', 16, 19, 8, 8, '#8a8a98'],
      ['r', 12, 5, 8, 9, '#c8e8f8'], ['r', 11, 4, 10, 2, '#5a5a68'],
      ['e', 16, 10, 3, 3.5, '#f88030', 's'], ['e', 16, 10, 1.5, 2, '#f8e040', 's'],
      ['e', 13, 19, 1.6, 1.8, '#40c0f0', 's'], ['e', 19, 19, 1.6, 1.8, '#40c0f0', 's'],
      ['r', 13, 23, 6, 1, '#3a3a48', 's'],
    ],
  },
  dynacore: {
    nombre: 'Dynacore', tipos: ['FUEGO', 'ELECTRICO'], base: { ps: 60, atk: 55, def: 65, vel: 90 }, captura: 45, exp: 142,
    desc: 'el bloque de motor que es un dínamo viviente', evo: { nivel: 45, a: 'turborush' }, evoPiedra: { piedraTrueno: 'turborush' },
    movs: [[1, 'embestida'], [1, 'chispa'], [6, 'chispazo'], [11, 'brasita'], [16, 'pique'], [22, 'fogon'], [28, 'rayo'], [34, 'lavazo'], [40, 'turbo_plasma'], [48, 'trueno'], [56, 'erupcion']],
    sprite: [
      ['e', 16, 31, 10, 1.2, '#3a3030', 's'],
      ['p', [[6, 16], [1, 24], [3, 26], [8, 19]], '#b87040'], ['p', [[26, 16], [31, 24], [29, 26], [24, 19]], '#b87040'],
      ['r', 0, 25, 4, 3, '#d03030'], ['r', 28, 25, 4, 3, '#202020'],
      ['r', 6, 12, 20, 14, '#7a7a88'], ['r', 6, 24, 20, 3, '#b87040'],
      ['r', 7, 4, 5, 9, '#c8e8f8'], ['r', 13.5, 3, 5, 10, '#c8e8f8'], ['r', 20, 4, 5, 9, '#c8e8f8'],
      ['e', 9.5, 9, 1.5, 2.5, '#f88030', 's'], ['e', 16, 8, 1.5, 3, '#f8a030', 's'], ['e', 22.5, 9, 1.5, 2.5, '#f88030', 's'],
      ['e', 12, 18, 1.6, 1.8, '#40c0f0', 's'], ['e', 20, 18, 1.6, 1.8, '#40c0f0', 's'],
      ['d', 3, 14, '#f8e040'], ['d', 29, 14, '#f8e040'],
    ],
  },
  turborush: {
    nombre: 'Turborush', tipos: ['FUEGO', 'ELECTRICO'], base: { ps: 75, atk: 125, def: 75, vel: 115 }, captura: 45, exp: 245,
    desc: 'la turbina de plasma que deja un rastro de relámpagos',
    movs: [[1, 'embestida'], [1, 'chispa'], [6, 'chispazo'], [11, 'brasita'], [16, 'pique'], [22, 'fogon'], [28, 'rayo'], [34, 'lavazo'], [40, 'turbo_plasma'], [48, 'trueno'], [56, 'erupcion']],
    sprite: [
      ['p', [[25, 13], [32, 9], [32, 23], [25, 19]], '#40a0f8', 's'], ['p', [[26, 14], [31, 12], [31, 20], [26, 18]], '#c0f0ff', 's'],
      ['p', [[5, 16], [24, 8], [27, 16], [24, 24]], '#202024'],
      ['p', [[7, 16], [23, 10], [23, 22]], '#2a2a30'],
      ['r', 10, 10, 13, 1, '#d8b040', 's'], ['r', 10, 21, 13, 1, '#d8b040', 's'],
      ['e', 15, 16, 4, 4, '#e8f8ff', 's'], ['e', 15, 16, 2.2, 2.2, '#80d0ff', 's'],
      ['e', 8, 5, 3, 2, '#5a5a68'], ['e', 8, 27, 3, 2, '#5a5a68'],
      ['p', [[6, 4], [3, 1], [5, 4], [1, 3]], '#f8f060', 's'], ['p', [[6, 28], [2, 31], [4, 28], [0, 29]], '#f8f060', 's'],
      ['d', 3, 8, '#f8f060'], ['d', 12, 2, '#f8f060'], ['d', 2, 22, '#f8f060'], ['d', 13, 30, '#f8f060'],
      ['e', 10, 15, 1, 1, '#40c0f0', 's'],
    ],
  },
  calderito: {
    nombre: 'Calderito', tipos: ['FUEGO'], base: { ps: 55, atk: 55, def: 65, vel: 35 }, captura: 75, exp: 64,
    desc: 'el volcancito que echa humo cuando se enoja', evo: { nivel: 32, a: 'laninger' }, evoPiedra: { piedraAgua: 'submaringer' },
    movs: [[1, 'embestida'], [1, 'brasita'], [6, 'adobe'], [11, 'chispa'], [16, 'pedrada'], [22, 'fogon'], [28, 'chapuzon'], [32, 'derrumbe'], [38, 'lavazo'], [44, 'erupcion_termal'], [44, 'furia_lanin'], [52, 'erupcion']],
    sprite: [
      ['e', 16, 30, 10, 1.5, '#3a2a2a', 's'],
      ['p', [[5, 29], [11, 10], [21, 10], [27, 29]], '#7a5a4a'],
      ['p', [[11, 10], [21, 10], [19, 14], [13, 14]], '#f86020'],
      ['p', [[13, 11], [16, 13], [19, 11]], '#f8d040', 's'],
      ['p', [[8, 26], [12, 18], [10, 26]], '#f86020', 's'], ['p', [[22, 27], [21, 20], [24, 27]], '#f86020', 's'],
      ['e', 13, 20, 1.6, 2, '#ffffff', 's'], ['e', 19, 20, 1.6, 2, '#ffffff', 's'],
      ['d', 13, 20, '#202020'], ['d', 19, 20, '#202020'],
      ['e', 13, 6, 2.5, 2, '#d8d8d8', 's'], ['e', 17, 3, 3, 2.2, '#e8e8e8', 's'], ['e', 21, 6, 2, 1.6, '#c8c8c8', 's'],
    ],
  },
  submaringer: {
    nombre: 'Submaringer', tipos: ['FUEGO', 'AGUA'], base: { ps: 90, atk: 100, def: 95, vel: 60 }, captura: 45, exp: 235,
    desc: 'el volcán submarino que escupe agua hirviendo',
    movs: [[1, 'embestida'], [1, 'brasita'], [6, 'adobe'], [11, 'chispa'], [16, 'pedrada'], [22, 'fogon'], [28, 'chapuzon'], [32, 'derrumbe'], [38, 'lavazo'], [44, 'erupcion_termal'], [44, 'furia_lanin'], [52, 'erupcion']],
    sprite: [
      ['e', 16, 30, 14, 2, '#3a6a9a', 's'],
      ['p', [[2, 30], [10, 9], [22, 9], [30, 30]], '#3a4a6a'],
      ['p', [[6, 30], [11, 18], [21, 18], [26, 30]], '#4a6a9a', 's'],
      ['p', [[10, 9], [22, 9], [20, 13], [12, 13]], '#f86020'],
      ['p', [[13, 9], [12, 1], [16, 5], [20, 0], [19, 9]], '#80d0f8', 's'], ['e', 16, 4, 2, 2, '#e0f8ff', 's'],
      ['p', [[7, 24], [10, 15], [12, 24]], '#f86020', 's'], ['p', [[21, 25], [23, 16], [25, 25]], '#f86020', 's'],
      ['e', 13, 19, 1.8, 2, '#f8d040', 's'], ['e', 19, 19, 1.8, 2, '#f8d040', 's'],
      ['d', 13, 19, '#202020'], ['d', 19, 19, '#202020'],
      ['d', 4, 22, '#a0e0ff'], ['d', 28, 18, '#a0e0ff'], ['d', 26, 12, '#a0e0ff'],
    ],
  },
  laninger: {
    nombre: 'Lanínger', tipos: ['FUEGO', 'ROCA'], base: { ps: 90, atk: 115, def: 105, vel: 45 }, captura: 45, exp: 235,
    desc: 'el volcán andante con la forma del Lanín',
    movs: [[1, 'embestida'], [1, 'brasita'], [6, 'adobe'], [11, 'chispa'], [16, 'pedrada'], [22, 'fogon'], [28, 'chapuzon'], [32, 'derrumbe'], [38, 'lavazo'], [44, 'erupcion_termal'], [44, 'furia_lanin'], [52, 'erupcion']],
    sprite: [
      ['e', 16, 30, 14, 2, '#3a2a2a', 's'],
      ['p', [[1, 30], [12, 4], [20, 4], [31, 30]], '#5a4a48'],
      ['p', [[12, 4], [20, 4], [23, 11], [9, 11]], '#f0f0f8'],
      ['p', [[13, 4], [19, 4], [18, 6], [14, 6]], '#f86020'],
      ['p', [[10, 30], [13, 16], [15, 30]], '#f86020', 's'], ['p', [[19, 30], [20, 20], [23, 30]], '#f8a030', 's'],
      ['e', 12, 17, 1.8, 1.6, '#f8d040', 's'], ['e', 20, 17, 1.8, 1.6, '#f8d040', 's'],
      ['r', 4, 22, 5, 7, '#4a3a38'], ['r', 23, 22, 5, 7, '#4a3a38'],
      ['e', 16, 1, 2, 1.5, '#f86020', 's'], ['d', 13, 0, '#f8d040'], ['d', 19, 0, '#f8d040'],
    ],
  },
  zorzaliente: {
    nombre: 'Zorzaliente', tipos: ['FUEGO', 'VOLADOR'], base: { ps: 70, atk: 105, def: 65, vel: 120 }, captura: 45, exp: 200,
    desc: 'cuando el invierno llega a las llanuras, se juntan en las copas de los árboles y las calientan con su cuerpo',
    movs: [[1, 'picotazo'], [1, 'brasita'], [6, 'rasante'], [12, 'chispa'], [18, 'fogon'], [24, 'vuelo_alto'], [32, 'lavazo'], [40, 'aletazo_igneo'], [48, 'erupcion']],
    sprite: [
      ['e', 16, 30, 7, 1.2, '#4a3020', 's'],
      ['p', [[20, 20], [31, 23], [29, 26], [21, 24]], '#d04020'], ['p', [[26, 22], [31, 18], [30, 25]], '#f8a030', 's'],
      ['p', [[15, 14], [4, 3], [7, 11], [3, 13], [11, 19]], '#c05030'], ['p', [[14, 15], [6, 7], [9, 15]], '#f8c040', 's'],
      ['p', [[18, 14], [29, 4], [27, 12], [30, 14], [22, 19]], '#c05030'], ['p', [[19, 15], [26, 8], [23, 16]], '#f8c040', 's'],
      ['r', 13, 23, 1, 6, '#5a3a20'], ['r', 18, 23, 1, 6, '#5a3a20'],
      ['e', 16, 19, 6, 6, '#a05030'],
      ['e', 15, 21, 3.5, 4, '#f8d070', 's'], ['d', 14, 20, '#a05030'], ['d', 16, 22, '#a05030'],
      ['e', 15, 10, 4.5, 4, '#a05030'],
      ['p', [[11, 10], [6, 11], [11, 12]], '#f8c040'],
      ['e', 14, 9, 1.4, 1.4, '#202020', 's'], ['d', 14, 8, '#ffffff'],
      ['p', [[15, 6], [17, 1], [18, 5], [21, 2], [19, 8]], '#f86020', 's'],
    ],
  },
  // ===== Diseños de Felipe que faltaban (presentación, diapositivas 27, 32, 40, 49 y 62) =====
  celestin: {
    nombre: 'Celestín', tipos: ['VOLADOR', 'AGUA'], base: { ps: 45, atk: 45, def: 40, vel: 60 }, captura: 120, exp: 56,
    desc: 'el pajarito celeste que sacude sus plumas para hacer llovizna', evo: { nivel: 24, a: 'azularza' },
    movs: [[1, 'picotazo'], [1, 'burbujas'], [6, 'rasante'], [12, 'chapuzon'], [18, 'vuelo_alto'], [24, 'rafaga_pluvial'], [32, 'coletazo_agua'], [40, 'torrente']],
    sprite: [
      ['e', 16, 30, 8, 1.3, '#4a7a9a', 's'],
      ['r', 12, 25, 2, 4, '#e0a020'], ['r', 18, 25, 2, 4, '#e0a020'],
      ['p', [[7, 16], [1, 13], [3, 20], [8, 22]], '#ffffff'], ['p', [[25, 16], [31, 13], [29, 20], [24, 22]], '#ffffff'],
      ['e', 16, 18, 10, 9, '#7ab8e8'],
      ['e', 16, 21, 6, 5, '#a8d4f4', 's'],
      ['e', 16, 6, 2.5, 3, '#8ad0f8', 's'], ['e', 15.5, 5, 1, 1, '#e0f8ff', 's'],
      ['e', 12, 15, 2.6, 3, '#203060', 's'], ['e', 20, 15, 2.6, 3, '#203060', 's'],
      ['d', 11, 14, '#ffffff'], ['d', 19, 14, '#ffffff'],
      ['p', [[14, 18], [18, 18], [16, 21]], '#f0a020'],
      ['e', 9, 19, 1.6, 1, '#f0a8b0', 's'], ['e', 23, 19, 1.6, 1, '#f0a8b0', 's'],
    ],
  },
  cobijoso: {
    nombre: 'Cobijoso', tipos: ['NORMAL', 'FANTASMA'], base: { ps: 75, atk: 110, def: 60, vel: 115 }, captura: 45, exp: 190,
    desc: 'la cobija embrujada que vuela con el viento y envuelve a sus rivales',
    movs: [[1, 'embestida'], [1, 'susto'], [6, 'silbido'], [12, 'pique'], [18, 'alarido'], [26, 'envoltura'], [34, 'luz_mala'], [42, 'payada']],
    sprite: [
      ['e', 16, 31, 9, 1, '#2a2040', 's'],
      ['p', [[9, 6], [17, 3], [24, 9], [31, 16], [27, 18], [30, 23], [24, 22], [26, 28], [18, 24], [16, 30], [12, 23], [5, 27], [7, 19], [1, 18], [7, 13]], '#4a2a7a'],
      ['p', [[9, 6], [17, 3], [16, 12], [10, 13]], '#3a1a60'],
      ['e', 13, 9, 2.6, 2.2, '#1a0a30', 's'],
      ['e', 12, 9, 1, 0.8, '#f8e070', 's'], ['e', 15, 9, 1, 0.8, '#f8e070', 's'],
      ['e', 20, 14, 1.6, 0.9, '#e0c050', 's'], ['e', 25, 18, 1.4, 0.8, '#e0c050', 's'], ['e', 14, 19, 1.6, 0.9, '#e0c050', 's'],
      ['e', 20, 22, 1.4, 0.8, '#e0c050', 's'], ['e', 9, 22, 1.2, 0.7, '#e0c050', 's'],
      ['d', 20, 14, '#3a1a60'], ['d', 14, 19, '#3a1a60'],
      ['p', [[7, 13], [24, 9], [24, 10], [7, 14]], '#c0a040', 's'],
    ],
  },
  yaguaraba: {
    nombre: 'Yaguarabá', tipos: ['SINIESTRO', 'FANTASMA'], base: { ps: 85, atk: 120, def: 80, vel: 105 }, captura: 45, exp: 245,
    desc: 'el yaguareté del eclipse, con manchas que cambian como la luna',
    movs: [[1, 'aranazo'], [1, 'grunido'], [6, 'mordisco'], [12, 'susto'], [18, 'emboscada'], [26, 'colmillo_niebla'], [34, 'garra_eclipse'], [42, 'luz_mala'], [50, 'noche_cerrada']],
    sprite: [
      ['e', 16, 29, 15, 2.5, '#4a2a90', 's'],
      ['p', [[2, 30], [4, 22], [7, 30]], '#7a50f0', 's'], ['p', [[25, 30], [28, 21], [31, 30]], '#7a50f0', 's'],
      ['p', [[24, 16], [31, 8], [30, 13], [27, 19]], '#14121e'],
      ['r', 7, 20, 4, 9, '#14121e'], ['r', 12, 21, 3, 8, '#14121e'], ['r', 20, 20, 4, 9, '#14121e'], ['r', 25, 19, 3, 9, '#14121e'],
      ['r', 6, 27, 5, 2, '#6a8af8', 's'], ['r', 19, 27, 5, 2, '#6a8af8', 's'],
      ['e', 17, 17, 10, 5.5, '#14121e'],
      ['e', 12, 15, 1.6, 1.6, '#a8e8f8', 's'], ['e', 17, 14, 1.6, 1.6, '#a8e8f8', 's'], ['e', 22, 15, 1.6, 1.6, '#a8e8f8', 's'],
      ['e', 12.6, 15, 1, 1.4, '#14121e', 's'], ['e', 21.4, 15, 1, 1.4, '#14121e', 's'],
      ['e', 15, 19, 1.2, 1.2, '#a8e8f8', 's'], ['e', 20, 19, 1.2, 1.2, '#a8e8f8', 's'],
      ['e', 6, 13, 5, 4.5, '#14121e'],
      ['p', [[3, 10], [3, 5], [6, 9]], '#14121e'], ['p', [[8, 9], [10, 5], [10, 10]], '#14121e'],
      ['p', [[3, 12], [6, 13], [3, 14]], '#e8f0ff', 's'], ['p', [[7, 12], [10, 13], [7, 14]], '#e8f0ff', 's'],
      ['r', 2, 16, 5, 1, '#5a3aa0', 's'],
    ],
  },
  glaciorka: {
    nombre: 'Glaciorka', tipos: ['AGUA', 'HIELO'], base: { ps: 100, atk: 115, def: 90, vel: 90 }, captura: 45, exp: 245,
    desc: 'la orca de hielo, depredadora alfa de los mares del sur',
    movs: [[1, 'embestida'], [1, 'escarcha'], [6, 'burbujas'], [12, 'mordisco'], [18, 'granizo'], [24, 'chapuzon'], [32, 'coletazo_agua'], [40, 'tajo_glacial'], [48, 'rayo_hielo'], [56, 'torrente']],
    sprite: [
      ['e', 16, 29, 15, 2, '#5a90c8', 's'],
      ['p', [[14, 12], [18, 1], [21, 4], [20, 12]], '#a8d8f8'], ['p', [[16, 11], [18, 3], [20, 10]], '#e0f4ff', 's'],
      ['p', [[25, 17], [31, 10], [30, 17], [31, 24], [26, 21]], '#14182a'],
      ['e', 15, 18, 12, 6.5, '#14182a'],
      ['p', [[3, 20], [14, 21], [24, 20], [16, 25], [6, 24]], '#f4f8fc'],
      ['e', 7, 15, 2.2, 1.6, '#f4f8fc', 's'],
      ['e', 7, 15, 1, 1, '#40c0f0', 's'],
      ['p', [[3, 19], [9, 20], [3, 21]], '#d0e8f8', 's'],
      ['p', [[11, 22], [7, 28], [14, 24]], '#14182a'],
      ['p', [[17, 13], [22, 12], [20, 15]], '#80c8f0', 's'], ['p', [[22, 15], [26, 15], [24, 17]], '#80c8f0', 's'],
      ['d', 3, 26, '#e0f8ff'], ['d', 28, 27, '#e0f8ff'], ['d', 1, 14, '#e0f8ff'],
    ],
  },
  braspuma: {
    nombre: 'Braspuma', tipos: ['FUEGO', 'LUCHA'], base: { ps: 78, atk: 125, def: 70, vel: 120 }, captura: 45, exp: 240,
    desc: 'el puma de fuego cuyo gancho hace retumbar el suelo como un volcán',
    movs: [[1, 'aranazo'], [1, 'grunido'], [6, 'brasita'], [12, 'punetazo'], [18, 'fogon'], [24, 'mordisco'], [32, 'troncazo'], [40, 'gancho_volcanico'], [48, 'lavazo'], [56, 'erupcion']],
    sprite: [
      ['e', 16, 29, 13, 2, '#4a2010', 's'],
      ['p', [[24, 16], [29, 6], [32, 3], [31, 11], [28, 18]], '#f86020'], ['p', [[28, 7], [31, 1], [30, 8]], '#f8c030', 's'],
      ['r', 8, 20, 4, 8, '#e07030'], ['r', 20, 20, 4, 8, '#e07030'], ['r', 24, 19, 3, 8, '#c86028'],
      ['r', 8, 22, 4, 2, '#2a1a10', 's'], ['r', 20, 22, 4, 2, '#2a1a10', 's'],
      ['e', 10, 28, 3, 1.6, '#f4e0c0'], ['e', 22, 28, 3, 1.6, '#f4e0c0'],
      ['e', 18, 17, 9, 5, '#e07030'],
      ['p', [[14, 14], [16, 22], [18, 14]], '#2a1a10', 's'], ['p', [[20, 13], [22, 21], [24, 14]], '#2a1a10', 's'],
      ['e', 10, 13, 6, 6, '#f4e0c0'],
      ['p', [[5, 9], [8, 2], [11, 7], [14, 1], [15, 8], [17, 5], [16, 13]], '#f86020'],
      ['p', [[8, 6], [10, 3], [12, 7]], '#f8c030', 's'],
      ['e', 8, 13, 3.5, 3, '#e07030'],
      ['p', [[3, 14], [7, 13], [7, 16], [4, 16]], '#e07030'],
      ['e', 7, 12, 1.2, 1, '#202020', 's'], ['d', 3, 14, '#3a2010'],
      ['r', 4, 16, 3, 1, '#c03030', 's'],
    ],
  },
  mimetit: {
    nombre: 'Mimetit', tipos: ['DRAGON', 'PSIQUICO'], base: { ps: 50, atk: 55, def: 48, vel: 68 }, captura: 45, exp: 70,
    desc: 'el dragoncito que se vuelve transparente', evo: { nivel: 35, a: 'espectradraco' },
    movs: [[1, 'aranazo'], [1, 'mareo'], [7, 'aliento'], [12, 'pique'], [18, 'vision'], [26, 'garra_dragon'], [38, 'furia_dragon']],
    sprite: [
      ['p', [[22, 20], [31, 26], [22, 24]], '#a8e0c8'],
      ['r', 11, 23, 3, 5, '#88c8b0'], ['r', 18, 23, 3, 5, '#88c8b0'],
      ['e', 16, 19, 8, 7, '#a8e0c8'],
      ['e', 16, 21, 4, 4, '#e0f8f0', 's'],
      ['p', [[11, 6], [9, 0], [14, 5]], '#f0e080'], ['p', [[21, 6], [23, 0], [18, 5]], '#f0e080'],
      ['e', 16, 10, 7, 6, '#a8e0c8'],
      ['e', 13, 10, 2, 2.4, '#e040a0', 's'], ['e', 19, 10, 2, 2.4, '#e040a0', 's'],
      ['d', 5, 9, '#ffffff'], ['d', 27, 13, '#ffffff'],
    ],
  },
  espectradraco: {
    nombre: 'Espectradraco', tipos: ['DRAGON', 'PSIQUICO'], base: { ps: 75, atk: 85, def: 70, vel: 110 }, captura: 45, exp: 235,
    desc: 'el dragón que cambia de forma con la luz',
    movs: [[1, 'aranazo'], [1, 'mareo'], [7, 'aliento'], [12, 'pique'], [18, 'vision'], [26, 'garra_dragon'], [38, 'furia_dragon']],
    sprite: [
      ['p', [[10, 12], [0, 2], [2, 18]], '#90d0f0'], ['p', [[22, 12], [32, 2], [30, 18]], '#d0a0f0'],
      ['p', [[20, 22], [32, 30], [20, 26]], '#80c8b0'],
      ['r', 10, 24, 4, 7, '#70b8a0'], ['r', 18, 24, 4, 7, '#70b8a0'],
      ['e', 16, 19, 9, 8, '#80c8b0'],
      ['e', 16, 8, 6, 5, '#80c8b0'],
      ['p', [[12, 4], [10, 0], [14, 3]], '#f0e080'], ['p', [[20, 4], [22, 0], [18, 3]], '#f0e080'],
      ['r', 12, 7, 3, 2, '#e040a0'], ['r', 17, 7, 3, 2, '#e040a0'],
      ['r', 9, 17, 14, 1, '#e0f8f0', 'c'],
    ],
  },
  rocori: {
    nombre: 'Rocorí', tipos: ['ROCA', 'NORMAL'], base: { ps: 50, atk: 55, def: 70, vel: 35 }, captura: 150, exp: 60,
    desc: 'el bichito que se encierra en su caparazón de piedra', evo: { nivel: 20, a: 'rocamonte' },
    movs: [[1, 'embestida'], [1, 'bolita'], [6, 'pedrada'], [11, 'adobe'], [16, 'pique'], [22, 'derrumbe'], [32, 'barrazo']],
    sprite: [
      ['e', 10, 28, 3, 1.5, '#8a7050'], ['e', 22, 28, 3, 1.5, '#8a7050'],
      ['e', 16, 20, 11, 8, '#9a8a78'],
      ['e', 11, 15, 3, 2.5, '#b0a090'], ['e', 18, 13, 3.5, 3, '#8a7a68'], ['e', 23, 17, 3, 2.5, '#b0a090'],
      ['e', 6, 23, 4, 3.5, '#d8b890'],
      ['r', 4, 22, 2, 2, '#201010'],
    ],
  },
  rocamonte: {
    nombre: 'Rocamonte', tipos: ['ROCA', 'NORMAL'], base: { ps: 70, atk: 78, def: 95, vel: 45 }, captura: 90, exp: 140,
    desc: 'lleva pequeñas montañas en el lomo', evo: { nivel: 39, a: 'rocantour' },
    movs: [[1, 'embestida'], [1, 'bolita'], [6, 'pedrada'], [11, 'adobe'], [16, 'pique'], [22, 'derrumbe'], [32, 'barrazo']],
    sprite: [
      ['r', 7, 24, 4, 6, '#6a5a40'],
      ['r', 21, 24, 4, 6, '#6a5a40'],
      ['e', 16, 21, 12, 7, '#8a7a68'],
      ['p', [[7, 18], [12, 5], [17, 18]], '#b85a3a'],
      ['p', [[14, 18], [20, 2], [27, 18]], '#c89a4a'],
      ['r', 4, 7, 26, 2, '#7aa060', 'c'],
      ['r', 4, 10, 26, 2, '#e07a50', 'c'],
      ['r', 4, 13, 26, 1, '#f0d080', 'c'],
      ['e', 5, 21, 5, 4.5, '#a08a70'],
      ['p', [[3, 17.5], [4, 14], [6, 17.5]], '#e8e0d0'],
      ['r', 3, 20, 2, 2, '#201010'],
      ['r', 1, 24, 3, 1, '#4a3a2a'],
      ['e', 12, 26, 2, 1.2, '#6a8a50', 's'],
      ['e', 20, 27, 2.5, 1.2, '#6a8a50', 's'],
    ],
  },
  rocantour: {
    nombre: 'Rocantour', tipos: ['ROCA', 'NORMAL'], base: { ps: 95, atk: 105, def: 120, vel: 50 }, captura: 45, exp: 225,
    desc: 'el guardián de las montañas',
    movs: [[1, 'embestida'], [1, 'bolita'], [6, 'pedrada'], [11, 'adobe'], [16, 'pique'], [22, 'derrumbe'], [32, 'barrazo']],
    sprite: [
      ['r', 5, 25, 5, 6, '#5a4a30'],
      ['r', 22, 25, 5, 6, '#5a4a30'],
      ['e', 16, 21, 14, 8, '#6a5a48'],
      ['p', [[3, 18], [9, 6], [15, 18]], '#7a6a58'],
      ['p', [[11, 18], [19, 0], [28, 18]], '#5a4a38'],
      ['p', [[22, 18], [27, 8], [32, 18]], '#7a6a58'],
      ['p', [[7.5, 9.5], [9, 6], [10.5, 9.5]], '#ffffff'],
      ['p', [[16.5, 5], [19, 0], [21.5, 5]], '#ffffff'],
      ['p', [[26, 10], [27, 8], [28, 10]], '#ffffff'],
      ['e', 23, 9, 4, 1.8, '#f0f4ff', 's'],
      ['e', 26, 8, 3, 1.5, '#ffffff', 's'],
      ['r', 6, 16, 22, 1, '#4a3a28', 'c'],
      ['e', 4, 22, 4.5, 4, '#c8a880'],
      ['p', [[2, 18], [2.5, 14], [4.5, 18]], '#e8e0d0'],
      ['r', 2, 21, 2, 2, '#f0c030'],
      ['r', 0, 25, 3, 1, '#4a3a2a'],
    ],
  },
  garkol: {
    nombre: 'Garkol', tipos: ['ROCA', 'FANTASMA'], base: { ps: 55, atk: 70, def: 75, vel: 45 }, captura: 90, exp: 70,
    desc: 'la gárgola de las casas abandonadas', evoPiedra: { piedraNoche: 'gargorrupt' }, // idea de Felipe: evoluciona con la PIEDRA NOCHE
    movs: [[1, 'aranazo'], [1, 'susto'], [6, 'pedrada'], [12, 'silbido'], [17, 'alarido'], [23, 'derrumbe'], [32, 'payada']],
    sprite: [
      ['p', [[10, 12], [1, 6], [4, 20]], '#6a6878'], ['p', [[22, 12], [31, 6], [28, 20]], '#6a6878'],
      ['r', 10, 24, 4, 6, '#5a5868'], ['r', 18, 24, 4, 6, '#5a5868'],
      ['e', 16, 20, 8, 7, '#7a7888'],
      ['e', 16, 10, 7, 6, '#7a7888'],
      ['p', [[10, 6], [9, 0], [13, 4]], '#5a5868'], ['p', [[22, 6], [23, 0], [19, 4]], '#5a5868'],
      ['r', 12, 9, 3, 2, '#a060f0'], ['r', 17, 9, 3, 2, '#a060f0'],
      ['r', 13, 13, 6, 1, '#3a3848'],
    ],
  },
  gargorrupt: {
    nombre: 'Gargorrupt', tipos: ['ROCA', 'FANTASMA'], base: { ps: 80, atk: 105, def: 100, vel: 60 }, captura: 45, exp: 215,
    desc: 'la gárgola maldita que cobra vida de noche',
    movs: [[1, 'aranazo'], [1, 'susto'], [6, 'pedrada'], [12, 'silbido'], [17, 'alarido'], [23, 'derrumbe'], [32, 'payada']],
    sprite: [
      ['r', 5, 28, 22, 4, '#3a3848'],
      ['r', 5, 28, 22, 1, '#5a5868'],
      ['p', [[11, 15], [0, 1], [2, 7], [0, 12], [3, 18], [1, 23], [9, 21]], '#3a3050'],
      ['p', [[21, 15], [32, 1], [30, 7], [32, 12], [29, 18], [31, 23], [23, 21]], '#3a3050'],
      ['r', 3, 8, 6, 1, '#5a4878'],
      ['r', 2, 15, 6, 1, '#5a4878'],
      ['r', 23, 8, 6, 1, '#5a4878'],
      ['r', 24, 15, 6, 1, '#5a4878'],
      ['e', 10.5, 25, 3.5, 3, '#3a3848'],
      ['e', 21.5, 25, 3.5, 3, '#3a3848'],
      ['e', 16, 19, 8, 8, '#4a4858'],
      ['r', 13, 14, 1, 7, '#c040ff', 'c'],
      ['r', 19, 17, 1, 6, '#c040ff', 'c'],
      ['r', 13, 21, 5, 1, '#c040ff', 'c'],
      ['r', 16, 14, 4, 1, '#c040ff', 'c'],
      ['e', 16, 9, 6.5, 5.5, '#5a5868'],
      ['p', [[11, 6], [5, 0], [8, 0], [13, 4]], '#2a2838'],
      ['p', [[21, 6], [27, 0], [24, 0], [19, 4]], '#2a2838'],
      ['r', 12, 8, 3, 2, '#ff40ff'],
      ['r', 17, 8, 3, 2, '#ff40ff'],
      ['p', [[12, 12], [20, 12], [16, 14.5]], '#f0f0f0'],
      ['r', 15, 4, 2, 2, '#c040ff'],
    ],
  },
  venomin: {
    nombre: 'Venomin', tipos: ['VENENO', 'HIELO'], base: { ps: 45, atk: 55, def: 45, vel: 55 }, captura: 120, exp: 62,
    desc: 'la viborita de veneno helado', evo: { nivel: 16, a: 'glacivenom' },
    movs: [[1, 'acido'], [1, 'escarcha'], [8, 'mordisco'], [14, 'granizo'], [20, 'toxibomba'], [28, 'rayo_hielo'], [38, 'estallido']],
    sprite: [
      ['e', 18, 25, 11, 4, '#8050b0'],
      ['e', 22, 25, 5, 2, '#a0e0ff', 'c'],
      ['e', 10, 18, 4, 7, '#8050b0'],
      ['e', 11, 10, 6, 5, '#9060c0'],
      ['r', 8, 9, 2, 2, '#a0e0ff'], ['r', 13, 9, 2, 2, '#a0e0ff'],
      ['r', 11, 14, 1, 3, '#f0f0f0'],
      ['p', [[28, 23], [31, 20], [30, 26]], '#a0e0ff'],
    ],
  },
  glacivenom: {
    nombre: 'Glacivénom', tipos: ['VENENO', 'HIELO'], base: { ps: 65, atk: 78, def: 62, vel: 75 }, captura: 60, exp: 150,
    desc: 'el depredador de veneno que congela', evo: { nivel: 36, a: 'glacivenom_supremo' },
    movs: [[1, 'acido'], [1, 'escarcha'], [8, 'mordisco'], [14, 'granizo'], [20, 'toxibomba'], [28, 'rayo_hielo'], [38, 'estallido']],
    sprite: [
      ['e', 18, 27.5, 13, 3.5, '#5a2a8a'],
      ['e', 21, 23.5, 9, 3, '#6a3a9a'],
      ['p', [[14, 24], [16, 19], [18, 24]], '#a0e0ff'],
      ['p', [[21, 21], [23, 16], [25, 21]], '#a0e0ff'],
      ['p', [[27, 25], [29, 20], [31, 26]], '#a0e0ff'],
      ['e', 12, 18, 4, 8, '#6a3a9a'],
      ['p', [[3, 5], [12, 0], [21, 5], [22, 14], [16, 20], [8, 20], [2, 14]], '#a0e0ff'],
      ['e', 12, 12, 6.5, 7, '#60b0e0'],
      ['r', 9, 13, 6, 1, '#a0e0ff', 'c'],
      ['r', 10, 16, 4, 1, '#a0e0ff', 'c'],
      ['e', 12, 8.5, 5, 4, '#7a4aaa'],
      ['r', 9, 7, 2, 2, '#60f0a0'],
      ['r', 14, 7, 2, 2, '#60f0a0'],
      ['r', 10, 11, 1, 2, '#f0f0f0'],
      ['r', 14, 11, 1, 2, '#f0f0f0'],
      ['p', [[12, 12], [11, 15.5], [12, 14.5], [13, 15.5]], '#ff4060'],
    ],
  },
  glacivenom_supremo: {
    nombre: 'Glacivénom Supremo', tipos: ['VENENO', 'HIELO'], base: { ps: 85, atk: 105, def: 80, vel: 95 }, captura: 45, exp: 235,
    desc: 'el rey de las montañas heladas',
    movs: [[1, 'acido'], [1, 'escarcha'], [8, 'mordisco'], [14, 'granizo'], [20, 'toxibomba'], [28, 'rayo_hielo'], [38, 'estallido']],
    sprite: [
      ['e', 16, 28, 15, 3.5, '#3a1a6a'],
      ['e', 16, 24, 11, 3, '#4a2a7a'],
      ['p', [[3, 27], [5, 22], [7, 27]], '#c0f0ff'],
      ['p', [[25, 27], [27, 22], [29, 27]], '#c0f0ff'],
      ['p', [[13, 25], [15, 20], [17, 25]], '#c0f0ff'],
      ['e', 7, 16, 3, 8, '#4a2a7a'],
      ['e', 25, 16, 3, 8, '#4a2a7a'],
      ['e', 16, 14, 3.5, 10, '#4a2a7a'],
      ['e', 6, 9, 4, 3.5, '#5a3a8a'],
      ['e', 26, 9, 4, 3.5, '#5a3a8a'],
      ['e', 16, 6.5, 5, 4, '#5a3a8a'],
      ['r', 4, 8, 2, 1, '#60f0a0'],
      ['r', 7, 8, 2, 1, '#60f0a0'],
      ['r', 24, 8, 2, 1, '#60f0a0'],
      ['r', 27, 8, 2, 1, '#60f0a0'],
      ['r', 13, 6, 2, 2, '#60f0a0'],
      ['r', 17, 6, 2, 2, '#60f0a0'],
      ['r', 14, 9, 1, 2, '#f0f0f0'],
      ['r', 17, 9, 1, 2, '#f0f0f0'],
      ['p', [[11, 3], [12, 0], [13.5, 2], [16, 0], [18.5, 2], [20, 0], [21, 3]], '#c0f0ff'],
    ],
  },
  pumita: {
    nombre: 'Pumita', tipos: ['PSIQUICO', 'LUCHA'], base: { ps: 50, atk: 62, def: 45, vel: 62 }, captura: 60, exp: 66,
    desc: 'el pumita que medita antes de pelear', evo: { nivel: 30, a: 'pumentor' },
    movs: [[1, 'aranazo'], [1, 'mareo'], [6, 'punetazo'], [11, 'pique'], [16, 'vision'], [22, 'troncazo'], [30, 'mordisco']],
    sprite: [
      ['e', 26, 26, 5, 2, '#c89050'],
      ['e', 16, 24, 10, 6, '#d8a060'],
      ['e', 16, 18, 7, 7, '#d8a060'],
      ['e', 16, 20, 4, 4, '#f4e0c0', 's'],
      ['e', 9, 6, 2.5, 3, '#d8a060'], ['e', 23, 6, 2.5, 3, '#d8a060'],
      ['e', 16, 10, 7, 6, '#d8a060'],
      ['r', 9, 6, 14, 2, '#c83a2a'], ['p', [[23, 6], [28, 4], [27, 9]], '#c83a2a'],
      ['r', 12, 10, 3, 1, '#201010'], ['r', 17, 10, 3, 1, '#201010'],
      ['e', 16, 13, 2, 1.5, '#f4e0c0', 's'], ['d', 16, 12, '#5a3020'],
      ['d', 3, 10, '#f85888'], ['d', 29, 14, '#f85888'], ['d', 5, 22, '#f85888'],
    ],
  },
  pumentor: {
    nombre: 'Pumentor', tipos: ['PSIQUICO', 'LUCHA'], base: { ps: 75, atk: 100, def: 70, vel: 90 }, captura: 45, exp: 200,
    desc: 'el maestro puma de la cordillera',
    movs: [[1, 'aranazo'], [1, 'mareo'], [6, 'punetazo'], [11, 'pique'], [16, 'vision'], [22, 'troncazo'], [30, 'mordisco']],
    sprite: [
      ['r', 10, 23, 4, 8, '#c08848'], ['r', 18, 23, 4, 8, '#c08848'],
      ['e', 16, 18, 8, 9, '#c89050'],
      ['r', 9, 19, 14, 2, '#f0f0f0', 'c'],
      ['e', 5, 15, 3, 4, '#c89050'], ['e', 27, 15, 3, 4, '#c89050'],
      ['e', 4, 12, 3, 3, '#f0f0f0'], ['e', 28, 12, 3, 3, '#f0f0f0'],
      ['e', 10, 3, 2.5, 3, '#c89050'], ['e', 22, 3, 2.5, 3, '#c89050'],
      ['e', 16, 8, 7, 6, '#c89050'],
      ['r', 9, 4, 14, 2, '#7a3aa8'], ['p', [[9, 4], [3, 2], [4, 7]], '#7a3aa8'],
      ['r', 12, 8, 3, 2, '#f85888'], ['r', 17, 8, 3, 2, '#f85888'],
      ['e', 16, 11, 2, 1.5, '#f4e0c0', 's'],
    ],
  },
  // --- Rara de la Ruta 1 ---
  condorito: {
    nombre: 'Condorito', tipos: ['VOLADOR', 'PSIQUICO'], base: { ps: 45, atk: 48, def: 40, vel: 70 }, captura: 45, exp: 70,
    desc: 'el pichón de cóndor que baja de los riscos',
    movs: [[1, 'picotazo'], [1, 'chillido'], [7, 'mareo'], [11, 'rasante'], [18, 'vision'], [26, 'vuelo_alto']],
    sprite: [
      ['p', [[16, 12], [31, 6], [28, 20], [18, 22]], '#2a2a30'],
      ['p', [[22, 14], [31, 9], [29, 15]], '#f0f0f0', 'c'],
      ['r', 13, 25, 2, 5, '#8a8a8a'], ['r', 18, 25, 2, 5, '#8a8a8a'],
      ['e', 16, 20, 8, 7, '#2a2a30'],
      ['e', 11, 13, 6, 2.5, '#f8f8f8'],
      ['e', 9, 9, 4.5, 4, '#c89090'],
      ['p', [[5, 8], [1, 10], [5, 11]], '#e8d8c0'],
      ['d', 1, 10, '#3a3a3a'],
      ['r', 7, 7, 2, 2, '#201010'], ['d', 7, 7, '#f85888'],
      ['e', 10, 5, 1.5, 1.5, '#f85888', 's'],
    ],
  },
  // ================= REGIÓN 8 (Cuyo y el Aconcagua): dragones de Felipe =================
  // --- Pebbleby → Ironboulder (diapositivas 135-137) ---
  pebbleby: {
    nombre: 'Pebbleby', tipos: ['DRAGON'], base: { ps: 55, atk: 55, def: 65, vel: 30 }, captura: 45, exp: 62,
    desc: 'el dragoncito que lame piedras', evo: { nivel: 30, a: 'ironboulder' },
    movs: [[1, 'embestida'], [1, 'bolita'], [6, 'pedrada'], [11, 'aliento'], [16, 'adobe'], [21, 'derrumbe'], [26, 'garra_dragon']],
    sprite: [
      ['e', 23, 10, 4.5, 3, '#e8dcc8', 's'], ['e', 25, 13, 3.5, 2, '#d8ccb8', 's'],
      ['p', [[22, 21], [31, 25], [29, 27], [21, 27]], '#988870'],
      ['e', 11, 28, 3.5, 2.5, '#7a6a52'], ['e', 21, 28, 3.5, 2.5, '#7a6a52'],
      ['e', 16, 20, 9, 8.5, '#a89880'],
      ['e', 14, 22, 5.5, 5.5, '#ecdfc2', 's'],
      ['e', 20, 15, 1.6, 1.1, '#887860', 'c'], ['e', 23, 19, 1.4, 1, '#887860', 'c'], ['e', 21, 24, 1.4, 1, '#887860', 'c'],
      ['e', 12, 12, 7, 6, '#b4a48a'],
      ['p', [[10, 7], [11, 3], [14, 7]], '#e8e0c8'], ['p', [[15, 8], [18, 5], [18, 10]], '#e8e0c8'],
      ['e', 9, 11, 2, 2.3, '#201810'], ['d', 9, 10, '#ffffff'],
      ['e', 9, 21, 2, 2.5, '#988870'],
      ['r', 4, 14, 3, 1, '#d86070'],
      ['e', 3, 17, 2.5, 2, '#78808a'], ['d', 2, 16, '#a8b0b8'],
    ],
  },
  ironboulder: {
    nombre: 'Ironboulder', tipos: ['DRAGON', 'ROCA'], base: { ps: 85, atk: 100, def: 120, vel: 45 }, captura: 45, exp: 232,
    desc: 'el dragón horno de las montañas',
    movs: [[1, 'embestida'], [1, 'bolita'], [6, 'pedrada'], [11, 'aliento'], [16, 'adobe'], [21, 'derrumbe'], [26, 'garra_dragon'], [30, 'erupcion_geoda'], [36, 'lavazo'], [42, 'filo_mica'], [48, 'furia_dragon'], [54, 'terremoto']],
    sprite: [
      ['e', 19, 6, 6.5, 3, '#d4dce4', 's'], ['e', 24, 9, 5, 2.2, '#b8c2cc', 's'], ['e', 18, 6, 4, 1.5, '#f0f4f8', 's'],
      ['p', [[22, 21], [28, 19], [29, 24], [22, 27]], '#6a5a4a'],
      ['e', 28, 21, 3.2, 3.2, '#4a4444'],
      ['p', [[27, 18], [28, 15], [29.5, 18]], '#e0d8c8'], ['p', [[30, 20], [32, 21], [30.5, 22.5]], '#e0d8c8'], ['p', [[27, 24], [28, 26.5], [29.5, 24]], '#e0d8c8'],
      ['r', 8, 26, 6, 5, '#5a4a3a'], ['r', 19, 26, 6, 5, '#5a4a3a'],
      ['r', 7, 30, 7, 2, '#3e3228'], ['r', 18, 30, 7, 2, '#3e3228'],
      ['e', 16, 19, 12, 9, '#7a6a5a'],
      ['e', 14, 23, 4.5, 3.4, '#4a3428', 'c'], ['e', 14, 23, 3.2, 2.2, '#c04a18', 'c'], ['e', 14, 23.4, 2, 1.2, '#f8b040', 's'],
      ['r', 19, 18, 3, 1, '#e07028', 'c'], ['r', 21, 19, 1, 2, '#e07028', 'c'], ['r', 9, 19, 2, 1, '#e07028', 'c'],
      ['e', 19, 13, 2.2, 1.6, '#9a8a78', 'c'], ['e', 24, 16, 2, 1.5, '#9a8a78', 'c'], ['e', 22, 21, 2, 1.5, '#9a8a78', 'c'], ['e', 14, 12, 1.8, 1.4, '#9a8a78', 'c'],
      ['e', 7, 15, 6.5, 5.5, '#8a7a68'],
      ['r', 1, 16, 9, 4, '#7a6a5a'],
      ['r', 1, 18, 7, 1.5, '#f8a040'], ['d', 2, 20, '#f06020'], ['d', 5, 20, '#f06020'],
      ['r', 3, 11, 8, 2, '#4a3a2c'], ['e', 4, 10, 1.6, 1.4, '#9a8a78'],
      ['r', 6, 13, 2, 1, '#f8d040'],
      ['e', 6, 22, 2.2, 2.6, '#6a5a4a'],
    ],
  },
  // --- Filodrac → Espadónix → Latigácer (diapositivas 157-161) ---
  filodrac: {
    nombre: 'Filodrac', tipos: ['DRAGON', 'ACERO'], base: { ps: 50, atk: 62, def: 62, vel: 56 }, captura: 45, exp: 64,
    desc: 'el dragoncito de armadura pulida', evo: { nivel: 34, a: 'espadonix' },
    movs: [[1, 'aranazo'], [1, 'coletazo'], [6, 'garra_metal'], [11, 'aliento'], [16, 'tajo_espejo'], [22, 'danza_espada'], [28, 'garra_dragon']],
    sprite: [
      ['p', [[20, 21], [29, 17], [31, 19], [22, 26]], '#8a96aa'],
      ['p', [[28, 14], [31.5, 16], [30, 20]], '#eef2f8'],
      ['r', 9, 24, 3, 6, '#5a6478'], ['r', 18, 24, 3, 6, '#5a6478'],
      ['r', 8, 29, 5, 2, '#3e4656'], ['r', 17, 29, 5, 2, '#3e4656'],
      ['e', 15, 21, 8, 5, '#a8b4c8'],
      ['e', 14, 24, 6, 2, '#e6ecf4', 's'],
      ['r', 11, 18, 5, 1, '#ffffff', 'c'],
      ['p', [[13, 19], [23, 11], [22, 20]], '#6a8ad0'],
      ['p', [[16, 18], [23, 11], [21, 15]], '#9ab4ec', 'c'],
      ['e', 8, 15, 4.5, 4, '#b8c4d8'],
      ['p', [[1, 16], [6, 12.5], [7, 18]], '#b8c4d8'],
      ['p', [[7, 11], [13, 7], [11, 13]], '#6a8ad0'],
      ['r', 5, 14, 2, 1.2, '#201030'], ['d', 5, 13, '#ffffff'],
      ['r', 2, 17, 4, 1, '#5a6478'],
    ],
  },
  espadonix: {
    nombre: 'Espadónix', tipos: ['DRAGON', 'ACERO'], base: { ps: 62, atk: 82, def: 80, vel: 74 }, captura: 45, exp: 150,
    desc: 'el dragón de alas de navaja', evo: { nivel: 52, a: 'latigacer' },
    movs: [[1, 'aranazo'], [1, 'coletazo'], [6, 'garra_metal'], [11, 'aliento'], [16, 'tajo_espejo'], [22, 'danza_espada'], [28, 'garra_dragon'], [34, 'cabeza_hierro'], [40, 'pulso_dragon'], [46, 'garra_eclipse']],
    sprite: [
      ['p', [[14, 16], [21, 1], [25, 5], [30, 1], [26, 17]], '#4a68b0'],
      ['p', [[21, 1], [25, 5], [23, 6]], '#eef2fa'], ['p', [[25, 5], [30, 1], [27, 7]], '#eef2fa'],
      ['p', [[17, 15], [21, 5], [24, 9], [24, 15]], '#7a98dc', 'c'],
      ['p', [[20, 23], [30, 25], [30, 28], [20, 27]], '#8a96aa'],
      ['r', 23, 24, 1, 4, '#4a5468', 'c'], ['r', 26, 24, 1, 4, '#4a5468', 'c'], ['r', 29, 25, 1, 3, '#4a5468', 'c'],
      ['p', [[29, 23], [31.8, 26.5], [29, 30]], '#eef2fa'],
      ['r', 10, 25, 3, 6, '#4a5468'], ['r', 18, 25, 3, 6, '#4a5468'],
      ['p', [[8, 31], [10, 29], [14, 29], [14, 31]], '#30384a'], ['p', [[16, 31], [18, 29], [22, 29], [22, 31]], '#30384a'],
      ['e', 15, 22, 8, 5.5, '#a0acc0'],
      ['e', 14, 25, 6, 2, '#e6ecf4', 's'],
      ['p', [[7, 20], [9, 9], [13, 9], [15, 20]], '#a8b4c8'],
      ['r', 9, 12, 4, 1, '#6a7488', 'c'], ['r', 9, 15, 5, 1, '#6a7488', 'c'],
      ['e', 8, 8, 4, 3.5, '#b8c4d8'],
      ['p', [[0, 9.5], [5, 6], [6, 11]], '#b8c4d8'],
      ['p', [[8, 5], [11, 0], [12, 6]], '#6a8ad0'], ['p', [[11, 6], [15, 3], [13, 8]], '#6a8ad0'],
      ['r', 5, 7, 2, 1.2, '#201030'], ['d', 5, 6, '#9ad0ff'],
      ['p', [[7, 18], [3, 22], [5, 23], [8, 20]], '#8a96aa'],
    ],
  },
  latigacer: {
    nombre: 'Latigácer', tipos: ['DRAGON', 'ACERO'], base: { ps: 76, atk: 110, def: 95, vel: 92 }, captura: 45, exp: 262,
    desc: 'el dragón de la cola de látigo',
    movs: [[1, 'aranazo'], [1, 'coletazo'], [6, 'garra_metal'], [11, 'aliento'], [16, 'tajo_espejo'], [22, 'danza_espada'], [28, 'garra_dragon'], [34, 'cabeza_hierro'], [40, 'pulso_dragon'], [46, 'garra_eclipse'], [52, 'latigo_metalico'], [58, 'furia_dragon']],
    sprite: [
      ['p', [[13, 15], [16, 3], [21, 7], [26, 2], [23, 17]], '#2e3c6a'],
      ['p', [[16, 3], [21, 7], [19, 7]], '#e4eaf4'], ['p', [[21, 7], [26, 2], [24, 8]], '#e4eaf4'],
      ['p', [[16, 13], [17, 6], [21, 9], [22, 15]], '#4a5c9a', 'c'],
      ['e', 22, 27, 3.2, 2.2, '#b8c2d2'], ['e', 25.5, 25, 2.8, 2, '#c4ccda'], ['e', 28, 21.5, 2.4, 2, '#b8c2d2'],
      ['e', 29, 17, 2.2, 2, '#c4ccda'], ['e', 28.5, 12.5, 2, 1.8, '#b8c2d2'], ['e', 27, 9, 1.7, 1.6, '#c4ccda'],
      ['p', [[25, 8], [24, 3], [31, 4], [28, 6], [27, 9]], '#f4f8fc'], ['d', 25, 4, '#8a94a8'],
      ['r', 12, 24, 3, 6, '#6a7488'], ['r', 17, 24, 3, 6, '#6a7488'],
      ['p', [[9, 31], [11, 29], [15, 29], [15, 31]], '#3e4656'], ['p', [[15, 31], [17, 29], [21, 29], [21, 31]], '#3e4656'],
      ['e', 16, 21, 5.5, 6.5, '#d0d8e4'],
      ['r', 13, 17, 6, 1, '#8a94a8', 'c'], ['r', 13, 20, 6, 1, '#8a94a8', 'c'], ['r', 13, 23, 6, 1, '#8a94a8', 'c'],
      ['r', 17, 16, 2, 8, '#ffffff', 'c'],
      ['p', [[12, 17], [7, 21], [9, 23], [13, 20]], '#a8b2c4'], ['p', [[7, 21], [5, 23], [8, 23]], '#f4f8fc'],
      ['p', [[12, 15], [8, 6], [11, 5], [16, 14]], '#c0c8d6'],
      ['p', [[10, 8], [13, 6], [12, 10]], '#8a94a8'], ['p', [[11, 11], [15, 9], [13, 13]], '#8a94a8'],
      ['e', 8.5, 5, 3.5, 2.8, '#d8e0ea'],
      ['p', [[1, 6], [7, 3], [8, 7.5]], '#d8e0ea'],
      ['p', [[8, 3], [9, 0], [11, 3]], '#8a94a8'], ['p', [[10, 3.5], [14, 1], [12, 5]], '#8a94a8'],
      ['r', 5, 4, 2, 1.2, '#e03030'],
      ['r', 2, 6.5, 5, 0.8, '#4a5468'],
    ],
  },
  // --- Dracotox → Noxidragón (tabla de dragones, diapositiva 220) ---
  dracotox: {
    nombre: 'Dracotox', tipos: ['VENENO', 'DRAGON'], base: { ps: 55, atk: 62, def: 55, vel: 58 }, captura: 45, exp: 66,
    desc: 'el dragoncito de colmillos tóxicos', evo: { nivel: 40, a: 'noxidragon' },
    movs: [[1, 'embestida'], [1, 'chillido'], [6, 'acido'], [11, 'aliento'], [16, 'mordisco'], [22, 'polvo_toxico'], [28, 'garra_dragon'], [34, 'toxibomba']],
    sprite: [
      ['p', [[17, 15], [25, 9], [27, 16], [21, 19]], '#6a3098'],
      ['p', [[19, 16], [25, 11], [25, 15]], '#a070d8', 'c'],
      ['e', 26, 26, 4, 3, '#7a40b0'], ['e', 26, 26, 1.8, 1.2, '#e8dca8', 's'],
      ['r', 10, 25, 3, 5, '#4a2070'], ['r', 18, 25, 3, 5, '#4a2070'],
      ['e', 16, 22, 8, 5.5, '#7a40b0'],
      ['e', 15, 25, 6, 2.2, '#e8dca8', 's'],
      ['e', 18, 19, 1.4, 1, '#c8f060', 'c'], ['e', 21, 22, 1.2, 0.9, '#c8f060', 'c'], ['e', 13, 20, 1.2, 0.9, '#4a2070', 'c'],
      ['e', 9, 15, 5.5, 4.5, '#8a50c0'],
      ['p', [[1, 15], [6, 12], [7, 18]], '#8a50c0'],
      ['r', 2, 17, 5, 1, '#d03040'], ['d', 3, 17, '#ffffff'], ['d', 5, 17, '#ffffff'],
      ['d', 3, 19, '#b8f050'], ['d', 3, 20, '#88d030'],
      ['p', [[9, 11], [12, 7], [12, 12]], '#4a2070'], ['p', [[11, 12], [15, 9], [14, 14]], '#4a2070'],
      ['r', 6, 13, 2, 1.2, '#f8d040'], ['d', 6, 13, '#201010'],
    ],
  },
  noxidragon: {
    nombre: 'Noxidragón', tipos: ['VENENO', 'DRAGON'], base: { ps: 85, atk: 102, def: 80, vel: 90 }, captura: 45, exp: 240,
    desc: 'el dragón serpiente del veneno',
    movs: [[1, 'embestida'], [1, 'chillido'], [6, 'acido'], [11, 'aliento'], [16, 'mordisco'], [22, 'polvo_toxico'], [28, 'garra_dragon'], [34, 'toxibomba'], [40, 'aliento_toxico'], [46, 'pulso_dragon'], [52, 'estallido'], [58, 'furia_dragon']],
    sprite: [
      ['p', [[16, 13], [23, 2], [31, 5], [30, 14], [23, 15]], '#6a34a8'],
      ['p', [[19, 12], [23, 4], [29, 7], [28, 13]], '#a478dc', 'c'],
      ['r', 23, 4, 1, 10, '#5a2890', 'c'], ['r', 26, 6, 1, 7, '#5a2890', 'c'],
      ['e', 27, 25, 4, 3.6, '#6a30a0'], ['e', 27, 25, 1.9, 1.5, '#f0ecf6', 's'],
      ['p', [[20, 27], [25, 22], [27, 24], [22, 29]], '#6a30a0'],
      ['r', 12, 27, 3, 4, '#4a1c78'], ['r', 20, 27, 3, 4, '#4a1c78'],
      ['e', 17, 25, 7.5, 4.6, '#7a40b8'],
      ['e', 16, 26.5, 5.5, 2.4, '#f2eef6', 's'],
      ['p', [[9, 19], [10, 9], [16, 8], [18, 21]], '#7a40b8'],
      ['p', [[10, 19], [11, 11], [13.5, 11], [14, 20]], '#f2eef6'],
      ['e', 16, 15, 1.4, 1, '#4a1c78', 'c'], ['e', 17, 19, 1.2, 0.9, '#4a1c78', 'c'], ['e', 21, 23, 1.4, 1, '#4a1c78', 'c'],
      ['d', 15, 12, '#f2eef6'], ['d', 22, 25, '#f2eef6'],
      ['e', 10, 7, 5, 3.5, '#8a50c8'],
      ['p', [[1, 5], [8, 3], [9, 7]], '#8a50c8'],
      ['p', [[1, 7], [9, 7], [4, 10]], '#d03040'],
      ['p', [[3, 10.5], [9, 8], [9, 11]], '#8a50c8'],
      ['d', 3, 7, '#ffffff'], ['d', 6, 7, '#ffffff'], ['d', 5, 9, '#ffffff'],
      ['p', [[12, 4], [16, 0], [15, 5]], '#4a1c78'], ['p', [[13, 6], [18, 3], [16, 8]], '#4a1c78'],
      ['r', 8, 5, 2, 1.2, '#f8d040'], ['d', 8, 5, '#201010'],
      ['p', [[9, 17], [5, 21], [7, 22], [10, 19]], '#6a34a8'],
    ],
  },
  // --- Patagón → Estepasaurio → Pampadón (diapositivas 121-125); Pampadón con forma de tiburón martillo (pedido de Poly) ---
  patagon: {
    nombre: 'Patagón', tipos: ['DRAGON'], base: { ps: 58, atk: 70, def: 50, vel: 45 }, captura: 45, exp: 60,
    desc: 'la cría de dragón de la estepa', evo: { nivel: 25, a: 'estepasaurio' },
    movs: [[1, 'embestida'], [1, 'grunido'], [6, 'revolcon'], [11, 'aliento'], [16, 'mordisco'], [21, 'barrazo']],
    sprite: [
      ['p', [[22, 22], [29, 18], [28, 23], [30, 28], [22, 26]], '#3e5a7a'],
      ['p', [[14, 14], [19, 6], [21, 15]], '#2a405a'], ['p', [[18, 8], [19, 6], [20, 11]], '#e2cf98'],
      ['e', 11, 28, 3.5, 2.5, '#2a405a'], ['e', 21, 28, 3.5, 2.5, '#2a405a'],
      ['e', 16, 21, 9, 7, '#4a6a8c'],
      ['e', 13, 24, 6, 4, '#e2cf98', 's'],
      ['r', 18, 17, 1, 4, '#8a6a3a', 'c'], ['r', 21, 18, 1, 4, '#8a6a3a', 'c'],
      ['e', 8, 16, 7, 5, '#4a6a8c'],
      ['p', [[0, 17], [4, 13], [6, 19]], '#4a6a8c'],
      ['r', 1, 18, 9, 1.5, '#5a1818'], ['d', 2, 18, '#ffffff'], ['d', 4, 18, '#ffffff'], ['d', 6, 18, '#ffffff'], ['d', 8, 18, '#ffffff'],
      ['e', 7, 20, 4, 1.6, '#e2cf98', 's'],
      ['r', 6, 14, 2, 2, '#f8e060'], ['d', 6, 15, '#101010'],
      ['p', [[9, 21], [5, 25], [9, 24]], '#2a405a'],
    ],
  },
  estepasaurio: {
    nombre: 'Estepasaurio', tipos: ['DRAGON', 'TIERRA'], base: { ps: 72, atk: 88, def: 68, vel: 62 }, captura: 45, exp: 144,
    desc: 'el saurio que corre por la estepa', evo: { nivel: 38, a: 'pampadon' },
    movs: [[1, 'embestida'], [1, 'grunido'], [6, 'revolcon'], [11, 'aliento'], [16, 'mordisco'], [21, 'barrazo'], [25, 'remolino'], [30, 'garra_dragon']],
    sprite: [
      ['p', [[20, 22], [28, 17], [27, 23], [30, 30], [21, 27]], '#34506e'],
      ['p', [[14, 13], [22, 2], [23, 14]], '#26405a'], ['p', [[20, 5], [22, 2], [22.5, 9]], '#e2cf98'],
      ['r', 10, 24, 4, 6, '#26405a'], ['r', 17, 24, 4, 6, '#26405a'],
      ['r', 9, 29, 6, 2, '#1c2e42'], ['r', 16, 29, 6, 2, '#1c2e42'],
      ['e', 15, 19, 7, 7, '#42628a'],
      ['e', 13, 21, 4.5, 4.5, '#e2cf98', 's'],
      ['r', 17, 14, 1, 6, '#8a6a3a', 'c'], ['r', 20, 16, 1, 5, '#8a6a3a', 'c'], ['r', 15, 13, 1, 3, '#8a6a3a', 'c'],
      ['p', [[9, 17], [3, 21], [5, 23], [10, 20]], '#42628a'], ['p', [[4, 19], [1, 25], [6, 22]], '#26405a'],
      ['e', 9, 11, 7, 3.6, '#4c6e96'],
      ['e', 3, 10.5, 2.2, 2.4, '#4c6e96'], ['e', 15, 10.5, 2.2, 2.4, '#4c6e96'],
      ['r', 2, 10, 2, 1.5, '#f8e060'], ['r', 14.5, 10, 2, 1.5, '#f8e060'],
      ['e', 9, 14, 3.5, 2, '#4c6e96'],
      ['r', 6, 14.5, 6, 1, '#5a1818'], ['d', 7, 14, '#ffffff'], ['d', 9, 14, '#ffffff'], ['d', 11, 14, '#ffffff'],
      ['r', 4, 9, 10, 1, '#6a90b8', 'c'],
    ],
  },
  pampadon: {
    nombre: 'Pampadón', tipos: ['DRAGON', 'TIERRA'], base: { ps: 105, atk: 125, def: 90, vel: 80 }, captura: 45, exp: 270,
    desc: 'el dragón martillo que hace temblar la pampa',
    movs: [[1, 'embestida'], [1, 'grunido'], [6, 'revolcon'], [11, 'aliento'], [16, 'mordisco'], [21, 'barrazo'], [25, 'remolino'], [30, 'garra_dragon'], [38, 'martillazo'], [44, 'terremoto'], [50, 'pulso_dragon'], [56, 'furia_dragon']],
    sprite: [
      ['p', [[21, 21], [27, 18], [31, 11], [29.5, 21], [31.5, 31], [27, 26], [21, 27]], '#2a405a'],
      ['p', [[29, 13], [31, 11], [30, 17]], '#e2cf98'], ['p', [[29.5, 27], [31.5, 31], [29, 30]], '#e2cf98'],
      ['p', [[15, 13], [21, 2], [23, 15]], '#2a405a'], ['p', [[19.5, 5], [21, 2], [21.5, 8]], '#e2cf98'],
      ['r', 9, 25, 5, 5, '#2a405a'], ['r', 17, 25, 5, 5, '#2a405a'],
      ['p', [[7, 31], [8, 29], [15, 29], [15, 31]], '#1c2e42'], ['p', [[16, 31], [17, 29], [23, 29], [23, 31]], '#1c2e42'],
      ['d', 7, 31, '#e2cf98'], ['d', 16, 31, '#e2cf98'],
      ['e', 15, 20, 8, 7.5, '#3e5a7a'],
      ['e', 14, 22, 5, 5, '#e2cf98', 's'],
      ['r', 18, 14, 1, 7, '#7a5a30', 'c'], ['r', 21, 16, 1, 6, '#7a5a30', 'c'], ['r', 16, 13, 1, 3, '#7a5a30', 'c'],
      ['p', [[8, 16], [3, 21], [5, 23], [9, 20]], '#3e5a7a'],
      ['p', [[4, 18], [0, 25], [5, 22]], '#2a405a'], ['p', [[2, 22], [0, 25], [3, 23]], '#e2cf98'],
      ['r', 3, 21, 3, 2, '#e8e0d0'],
      ['e', 12, 12, 4, 3.5, '#3e5a7a'],
      ['r', 3, 5, 18, 4.6, '#4a6a8c'],
      ['e', 3, 7.2, 2.6, 2.6, '#4a6a8c'], ['e', 21, 7.2, 2.6, 2.6, '#4a6a8c'],
      ['r', 3, 5, 18, 1, '#6a8aac', 'c'],
      ['r', 0.5, 6, 2.5, 2, '#f8e060'], ['r', 21, 6, 2.5, 2, '#f8e060'], ['d', 1, 7, '#101010'], ['d', 22, 7, '#101010'],
      ['e', 12, 11, 4.5, 2.4, '#4a6a8c'],
      ['r', 8.5, 11.5, 7, 1.2, '#5a1818'], ['d', 9, 11, '#ffffff'], ['d', 11, 11, '#ffffff'], ['d', 13, 11, '#ffffff'], ['d', 15, 11, '#ffffff'],
      ['e', 12, 13.5, 3.5, 1.2, '#e2cf98', 's'],
    ],
  },
  // ===== REGIOHM, el titán primigenio (diapositivas 196-204 de Felipe). Corona del Infinito: cambia de tipo cada turno =====
  regiohm: {
    nombre: 'Regiohm', tipos: ['PSIQUICO', 'NORMAL'], base: { ps: 125, atk: 120, def: 110, vel: 90 }, captura: 25, exp: 300,
    desc: 'el titán primigenio, origen de las seis gemas',
    movs: [[1, 'embestida'], [1, 'mareo'], [20, 'vision'], [40, 'resplandor'], [50, 'tajo_abisal'], [60, 'trueno'], [70, 'cabeza_hierro'], [75, 'troncazo'], [80, 'rugido_titan']],
    sprite: [
      // piernas de mármol
      ['r', 9, 23, 5, 8, '#e4ded2'], ['r', 18, 23, 5, 8, '#e4ded2'],
      ['r', 8, 29, 7, 2, '#c8a040'], ['r', 17, 29, 7, 2, '#c8a040'],
      // brazos y puños enormes
      ['e', 5, 16, 4, 6, '#ece6da'], ['e', 27, 16, 4, 6, '#ece6da'],
      ['e', 4.5, 23, 3.5, 3, '#ddd6c8'], ['e', 27.5, 23, 3.5, 3, '#ddd6c8'],
      ['r', 2, 14, 6, 1.5, '#d8a830', 'c'], ['r', 24, 14, 6, 1.5, '#d8a830', 'c'],
      // torso con relieves dorados
      ['e', 16, 16, 10, 9, '#f2ede4'],
      ['r', 6, 11, 20, 1.5, '#d8a830', 'c'], ['r', 6, 21, 20, 1.5, '#d8a830', 'c'],
      // portal cósmico del pecho
      ['e', 16, 16, 4.8, 4.8, '#3a1a6a', 's'], ['e', 16, 16, 3, 3, '#8a4ae0', 's'], ['e', 16, 16, 1.3, 1.3, '#f0d8ff', 's'],
      // las seis gemas
      ['d', 16, 10, '#f070c0'], ['d', 21, 13, '#a060f0'], ['d', 21, 19, '#e03030'],
      ['d', 16, 22, '#f8d040'], ['d', 11, 19, '#3a8af0'], ['d', 11, 13, '#40d080'],
      // cabeza con corona dorada
      ['e', 16, 6, 4.5, 4, '#f2ede4'],
      ['p', [[11, 4], [12, 0], [14, 3], [16, 0], [18, 3], [20, 0], [21, 4]], '#d8a830'],
      ['r', 13, 6, 2, 1, '#ff3030', 's'], ['r', 17, 6, 2, 1, '#ff3030', 's'],
    ],
  },
};

// ===== Criaturas individuales =====
// Niveles hasta 500 (pedido de Felipe, 05/12/2026: la Liga de las Malvinas llega al nivel 500).
// Hasta el 100 es como siempre (nivel al cubo). Después, cada nivel cuesta 4.000 puntos más: así se puede subir.
const NIVEL_MAX = 500;
function expPara(nivel) { return nivel <= 100 ? nivel * nivel * nivel : 1000000 + (nivel - 100) * 4000; }
function recalcular(m) {
  const b = ESPECIES[m.id].base, L = m.nivel;
  m.psMax = Math.floor(2 * b.ps * L / 100) + L + 10;
  m.atk = Math.floor(2 * b.atk * L / 100) + 5;
  m.def = Math.floor(2 * b.def * L / 100) + 5;
  m.vel = Math.floor(2 * b.vel * L / 100) + 5;
}
function crearCriatura(id, nivel) {
  const m = { id, nivel, exp: expPara(nivel), movs: [], habSlot: sortearHab(id) };
  recalcular(m);
  m.ps = m.psMax;
  for (const [nv, mv] of ESPECIES[id].movs) {
    if (nv > nivel || m.movs.some(x => x.id === mv)) continue;
    m.movs.push({ id: mv, pp: MOVS[mv].pp });
    if (m.movs.length > 4) m.movs.shift();
  }
  if (esAmuletron(m)) armarAmuletron(m);
  return m;
}
function curarCriatura(m) {
  m.ps = m.psMax;
  for (const mv of [...m.movs, ...(m.otroSet || [])]) mv.pp = MOVS[mv.id].pp;
}
function nombreDe(m) { return m.apodo || ESPECIES[m.id].nombre.toUpperCase(); }
function tiposDe(m) { return (m.et && m.et.tipos) || ESPECIES[m.id].tipos; } // Regiohm cambia de tipo en batalla (m.et.tipos)


// ===== Criaturas de la presentación de Felipe que faltaban (agregadas el 24/11/2026) =====
// Datos sacados de la presentación ("tabla de dragones", Nahuelito, Ciberco, Flambrik y las formas de Faeve).
// Estadísticas, movimientos y niveles que la presentación no dice: elegidos por Claude (Felipe los puede cambiar).
Object.assign(MOVS, {
  gel_igneo: { nombre: 'Gel Ígneo', tipo: 'FUEGO', pot: 85, prec: 100, pp: 15 },
  dardo_paralizante: { nombre: 'Dardo Paralizante', tipo: 'AGUA', pot: 80, prec: 100, pp: 15, prio: 1 },
  chorro_escaldante: { nombre: 'Chorro Escaldante', tipo: 'AGUA', pot: 90, prec: 100, pp: 10 },
  tunel_susurrante: { nombre: 'Túnel Susurrante', tipo: 'TIERRA', pot: 90, prec: 100, pp: 10 },
  rafaga_escarcha: { nombre: 'Ráfaga Escarcha', tipo: 'HIELO', pot: 85, prec: 100, pp: 15 },
  ventisca_huapi: { nombre: 'Ventisca del Huapi', tipo: 'HIELO', pot: 100, prec: 95, pp: 5 },
  laser_tension: { nombre: 'Láser de Alta Tensión', tipo: 'ELECTRICO', pot: 90, prec: 100, pp: 10 },
  llama_mistica: { nombre: 'Llama Mística', tipo: 'FUEGO', pot: 75, prec: 100, pp: 15 },
  aguijon_dragon: { nombre: 'Aguijón Dragón', tipo: 'BICHO', pot: 85, prec: 100, pp: 15, critAlto: true },
  doble_cabeza: { nombre: 'Doble Cabeza', tipo: 'VENENO', pot: 85, prec: 95, pp: 10 },
  lluvia_puas: { nombre: 'Lluvia de Púas', tipo: 'VOLADOR', pot: 85, prec: 95, pp: 10, critAlto: true },
});

Object.assign(OBJETOS, {
  metalDuro: { nombre: 'METAL DURO', precio: 3000, piedra: true, desc: 'Un pedazo de hierro de la cordillera. Hace evolucionar a PATAGÓN en METASAURIO.' },
  rocaDura: { nombre: 'ROCA DURA', precio: 3000, piedra: true, desc: 'Granito volcánico de los Andes. Hace evolucionar a PATAGÓN en LITODÓN.' },
  piedraFuego: { nombre: 'PIEDRA FUEGO', precio: 2500, piedra: true, desc: 'Una piedra tibia con una brasa adentro. Hace evolucionar a FAEVE en PYREFAE.' },
  piedraHoja: { nombre: 'PIEDRA HOJA', precio: 2500, piedra: true, desc: 'Una piedra verde con una hoja de ceibo marcada. Hace evolucionar a FAEVE en SYLVAFAE.' },
  farolLuz: { nombre: 'FAROL DE LUCIÉRNAGA', precio: 2500, piedra: true, desc: 'Un farolito lleno de bichitos de luz. Hace evolucionar a FAEVE en SPRITEFAE.' },
  escamaLuz: { nombre: 'ESCAMA DE LUZ', precio: 3000, piedra: true, desc: 'Una escama que brilla sola. Hace evolucionar a SPARKNIGHT en LUMISPRITE.' },
});
// Piedras nuevas que también se compran en el ALMACÉN
TIENDA.push('piedraFuego', 'piedraHoja');

// Evoluciones nuevas para criaturas que ya existían
ESPECIES.patagon.evoPiedra = { metalDuro: 'metasaurio', rocaDura: 'litodon' };
ESPECIES.faeve.evoPiedra = Object.assign({}, ESPECIES.faeve.evoPiedra, { piedraFuego: 'pyrefae', piedraAgua: 'coralfae', piedraHoja: 'sylvafae', farolLuz: 'spritefae' });
ESPECIES.mythfae.evo = { nivel: 50, a: 'grandfae' };
// Sparknight: los machos evolucionan en UMBRATAIL y las hembras en LUMISPRITE (o con la ESCAMA DE LUZ)
ESPECIES.sparknight.evo = Object.assign({}, ESPECIES.sparknight.evo, { hembra: 'lumisprite' });
ESPECIES.sparknight.evoPiedra = { escamaLuz: 'lumisprite' };

Object.assign(ESPECIES, {
  // --- Ramas de Patagón: Metasaurio → Ferradón (Acero) y Litodón → Andidón (Roca) ---
  metasaurio: {
    nombre: 'Metasaurio', tipos: ['DRAGON', 'ACERO'], base: { ps: 62, atk: 78, def: 82, vel: 55 }, captura: 45, exp: 145,
    desc: 'el saurio de armadura a medio hacer', evo: { nivel: 38, a: 'ferradon' },
    movs: [[1, 'aranazo'], [1, 'grunido'], [6, 'garra_metal'], [11, 'aliento'], [16, 'barrazo'], [22, 'cabeza_hierro'], [28, 'garra_dragon'], [34, 'latigo_metalico']],
    sprite: [
      ['p', [[20, 20], [30, 24], [29, 27], [20, 25]], '#5a7a5a'],
      ['r', 13, 22, 3, 8, '#4a6a4a'], ['r', 19, 22, 3, 8, '#4a6a4a'],
      ['r', 12, 29, 5, 2, '#8a96a8'], ['r', 18, 29, 5, 2, '#8a96a8'],
      ['e', 17, 18, 6, 7, '#6a8a62'],
      ['e', 16, 21, 3.5, 4, '#c8d0a0', 's'],
      ['e', 20, 14, 3.5, 2.5, '#a8b4c4'], ['e', 13, 14, 3, 2.2, '#a8b4c4'],
      ['p', [[20, 12], [22, 8], [24, 12]], '#c8d2e0'], ['p', [[16, 10], [18, 6], [20, 10]], '#c8d2e0'],
      ['e', 10, 10, 5, 4, '#6a8a62'],
      ['p', [[3, 11], [8, 8], [9, 13]], '#6a8a62'],
      ['p', [[8, 6], [13, 3], [12, 8]], '#c8d2e0'],
      ['r', 6, 9, 2, 1.4, '#201010'], ['d', 6, 8, '#ffffff'],
      ['p', [[10, 16], [6, 20], [9, 21]], '#c8d2e0'],
      ['r', 3, 12, 4, 1, '#f0f0f0'],
    ],
  },
  ferradon: {
    nombre: 'Ferradón', tipos: ['DRAGON', 'ACERO'], base: { ps: 88, atk: 105, def: 125, vel: 60 }, captura: 45, exp: 238,
    desc: 'el dragón acorazado de hierro andino',
    movs: [[1, 'aranazo'], [1, 'grunido'], [6, 'garra_metal'], [11, 'aliento'], [16, 'barrazo'], [22, 'cabeza_hierro'], [28, 'garra_dragon'], [34, 'latigo_metalico'], [38, 'reflejo'], [46, 'furia_dragon'], [54, 'terremoto']],
    sprite: [
      ['p', [[19, 18], [31, 22], [31, 26], [19, 25]], '#5a6a7a'],
      ['p', [[28, 20], [31, 17], [31, 22]], '#d0d8e4'],
      ['r', 9, 23, 5, 7, '#4a5868'], ['r', 19, 23, 5, 7, '#4a5868'],
      ['r', 8, 29, 7, 2, '#2e3846'], ['r', 18, 29, 7, 2, '#2e3846'],
      ['e', 16, 19, 11, 8, '#7a8a9a'],
      ['r', 8, 14, 17, 3, '#a8b4c4'], ['r', 8, 18, 17, 2, '#a8b4c4'],
      ['p', [[11, 13], [13, 7], [15, 13]], '#e0e6f0'], ['p', [[16, 13], [18, 6], [20, 13]], '#e0e6f0'], ['p', [[21, 13], [23, 8], [25, 13]], '#e0e6f0'],
      ['e', 16, 23, 6, 3, '#c8c8a8', 's'],
      ['e', 7, 14, 6, 5, '#6a7a8a'],
      ['p', [[0, 15], [5, 12], [6, 18]], '#8a96a8'],
      ['p', [[4, 9], [9, 4], [9, 11]], '#d0d8e4'],
      ['r', 3, 13, 3, 1.5, '#f04020'], ['d', 3, 12, '#ffffff'],
      ['r', 0, 16, 5, 1, '#f0f0f0'],
    ],
  },
  litodon: {
    nombre: 'Litodón', tipos: ['DRAGON', 'ROCA'], base: { ps: 72, atk: 70, def: 92, vel: 38 }, captura: 45, exp: 145,
    desc: 'el saurio que se queda quieto al sol', evo: { nivel: 38, a: 'andidon' },
    movs: [[1, 'embestida'], [1, 'grunido'], [6, 'pedrada'], [11, 'aliento'], [16, 'adobe'], [22, 'derrumbe'], [28, 'garra_dragon'], [34, 'filo_mica']],
    sprite: [
      ['p', [[20, 22], [29, 24], [28, 27], [20, 27]], '#8a7a5a'],
      ['e', 30, 25, 2.5, 2.5, '#8a8a8a'],
      ['r', 9, 25, 4, 5, '#6a5a42'], ['r', 19, 25, 4, 5, '#6a5a42'],
      ['e', 16, 21, 10, 7, '#9a8a6a'],
      ['e', 16, 25, 7, 2.5, '#d8c8a0', 's'],
      ['e', 12, 15, 3, 2.5, '#9a9a9a'], ['e', 17, 14, 3.5, 3, '#8a8a8a'], ['e', 22, 16, 3, 2.5, '#aaaaaa'],
      ['e', 7, 18, 5, 4, '#9a8a6a'],
      ['e', 7, 14, 2.5, 2, '#aaaaaa'],
      ['r', 4, 17, 2, 1.4, '#201010'], ['d', 4, 16, '#ffffff'],
      ['r', 2, 20, 4, 1, '#5a4a32'],
    ],
  },
  andidon: {
    nombre: 'Andidón', tipos: ['DRAGON', 'ROCA'], base: { ps: 95, atk: 95, def: 140, vel: 40 }, captura: 45, exp: 238,
    desc: 'la muralla de granito de la cordillera',
    movs: [[1, 'embestida'], [1, 'grunido'], [6, 'pedrada'], [11, 'aliento'], [16, 'adobe'], [22, 'derrumbe'], [28, 'garra_dragon'], [34, 'filo_mica'], [38, 'erupcion_geoda'], [46, 'furia_dragon'], [54, 'terremoto']],
    sprite: [
      ['p', [[22, 22], [30, 22], [31, 26], [22, 27]], '#6a6a6a'],
      ['e', 30, 23, 3, 3, '#7a7a7a'], ['p', [[29, 19], [30, 16], [31.5, 20]], '#d8d8d8'],
      ['r', 7, 24, 6, 6, '#5a4a3a'], ['r', 20, 24, 6, 6, '#5a4a3a'],
      ['r', 6, 29, 8, 2, '#3a3028'], ['r', 19, 29, 8, 2, '#3a3028'],
      ['e', 16, 21, 13, 7, '#7a6a5a'],
      ['e', 9, 15, 4, 3.5, '#8a8a8a'], ['e', 15, 13, 4.5, 4, '#9a9a9a'], ['e', 21, 14, 4, 3.5, '#7a7a7a'], ['e', 26, 17, 3, 3, '#8a8a8a'],
      ['p', [[13, 11], [15, 5], [17, 11]], '#f0f0f0'], ['p', [[19, 11], [21, 7], [23, 11]], '#f0f0f0'],
      ['e', 16, 25, 9, 2.5, '#c8b890', 's'],
      ['e', 4, 20, 4.5, 4, '#7a6a5a'],
      ['e', 4, 16, 3, 2, '#9a9a9a'],
      ['r', 1, 19, 2, 1.4, '#f8c040'],
      ['r', 0, 22, 5, 1, '#4a3a2a'],
    ],
  },
  // --- Sparknight hembra: Lumisprite (Dragón/Hada) ---
  lumisprite: {
    nombre: 'Lumisprite', tipos: ['DRAGON', 'HADA'], base: { ps: 72, atk: 80, def: 72, vel: 100 }, captura: 45, exp: 230,
    desc: 'la furia luminosa de escamas espejo',
    movs: [[1, 'aranazo'], [1, 'brillo'], [8, 'aliento'], [14, 'encanto'], [20, 'polvo_lunar'], [28, 'garra_dragon'], [36, 'resplandor'], [44, 'pulso_dragon'], [52, 'furia_dragon']],
    sprite: [
      ['p', [[19, 20], [31, 14], [30, 18], [20, 25]], '#e0d8f8'],
      ['p', [[28, 12], [31, 10], [31, 15]], '#f8a8d8'],
      ['p', [[14, 14], [28, 2], [24, 16]], '#f8d8f0'], ['p', [[16, 15], [27, 5], [23, 15]], '#ffffff', 'c'],
      ['r', 11, 23, 3, 7, '#c8b8e8'], ['r', 18, 23, 3, 7, '#c8b8e8'],
      ['e', 15, 20, 8, 6, '#e8e0f8'],
      ['e', 14, 22, 4.5, 3.5, '#fff0fa', 's'],
      ['e', 8, 12, 5, 4, '#e8e0f8'],
      ['p', [[1, 13], [5, 10], [6, 15]], '#e8e0f8'],
      ['p', [[7, 8], [9, 3], [11, 8]], '#f8a8d8'],
      ['r', 5, 11, 2, 1.4, '#4080e0'], ['d', 5, 10, '#ffffff'],
      ['d', 22, 10, '#ffffff'], ['d', 26, 6, '#ffffff'], ['d', 3, 22, '#f8d040'], ['d', 28, 22, '#f8d040'],
    ],
  },
  // --- Sparkind → Pyrodrake (Dragón/Fuego) ---
  sparkind: {
    nombre: 'Sparkind', tipos: ['DRAGON', 'FUEGO'], base: { ps: 48, atk: 58, def: 45, vel: 60 }, captura: 45, exp: 62,
    desc: 'el dragoncito aceitoso que se prende fuego', evo: { nivel: 32, a: 'pyrodrake' },
    movs: [[1, 'aranazo'], [1, 'grunido'], [5, 'brasita'], [9, 'mordisco'], [14, 'aliento'], [19, 'fogon'], [25, 'garra_dragon']],
    sprite: [
      ['p', [[18, 22], [27, 20], [29, 23], [20, 26]], '#a8a040'],
      ['e', 29, 18, 2.5, 3.5, '#f88020'], ['e', 29, 17, 1.4, 2.2, '#f8e040', 's'],
      ['r', 11, 24, 3, 6, '#7a7a30'], ['r', 17, 24, 3, 6, '#7a7a30'],
      ['e', 15, 21, 8, 5, '#b8b048'],
      ['e', 14, 23, 5, 2.5, '#e8e0a0', 's'],
      ['d', 12, 19, '#f8f8c0'], ['d', 16, 18, '#f8f8c0'], ['d', 19, 20, '#f8f8c0'],
      ['e', 8, 15, 5, 4, '#b8b048'],
      ['p', [[1, 16], [5, 13], [6, 18]], '#b8b048'],
      ['r', 5, 14, 2, 1.4, '#201010'], ['d', 5, 13, '#ffffff'],
      ['r', 2, 17, 4, 1, '#ffffff'], ['d', 1, 18, '#f8c020'], ['d', 0, 17, '#f88020'],
    ],
  },
  pyrodrake: {
    nombre: 'Pyrodrake', tipos: ['DRAGON', 'FUEGO'], base: { ps: 80, atk: 110, def: 78, vel: 92 }, captura: 45, exp: 235,
    desc: 'el proyectil viviente de alas-patas',
    movs: [[1, 'aranazo'], [1, 'grunido'], [5, 'brasita'], [9, 'mordisco'], [14, 'aliento'], [19, 'fogon'], [25, 'garra_dragon'], [32, 'gel_igneo'], [40, 'lavazo'], [48, 'furia_dragon'], [56, 'erupcion']],
    sprite: [
      ['p', [[20, 18], [31, 22], [30, 26], [20, 24]], '#b03020'],
      ['e', 30, 21, 2.5, 3.5, '#f8a020'],
      ['p', [[10, 18], [4, 30], [9, 30], [14, 21]], '#902818'], ['p', [[20, 18], [17, 30], [22, 30], [24, 20]], '#902818'],
      ['p', [[11, 16], [25, 2], [27, 12], [20, 18]], '#d84a28'], ['p', [[14, 16], [24, 5], [24, 12]], '#f8a040', 'c'],
      ['e', 16, 20, 9, 6, '#c83a24'],
      ['e', 15, 23, 5.5, 2.5, '#f8c870', 's'],
      ['e', 7, 13, 5, 4, '#c83a24'],
      ['p', [[0, 14], [5, 11], [6, 16]], '#c83a24'],
      ['p', [[6, 9], [7, 4], [10, 9]], '#f8d040'], ['p', [[9, 9], [12, 5], [12, 10]], '#f8d040'],
      ['e', 8, 5, 2, 2, '#f88020'],
      ['r', 4, 12, 2, 1.4, '#f8f040'], ['d', 4, 11, '#ffffff'],
      ['r', 1, 15, 4, 1, '#ffffff'],
    ],
  },
  // --- Sparklizar → Zipplecomb (Dragón → Dragón/Veneno, dos cabezas) ---
  sparklizar: {
    nombre: 'Sparklizar', tipos: ['DRAGON'], base: { ps: 45, atk: 50, def: 48, vel: 62 }, captura: 45, exp: 60,
    desc: 'el lagartito que muerde piedras y flota', evo: { nivel: 35, a: 'zipplecomb' },
    movs: [[1, 'aranazo'], [1, 'coletazo'], [5, 'acido'], [9, 'mordisco'], [14, 'aliento'], [19, 'polvo_toxico'], [25, 'garra_dragon']],
    sprite: [
      ['p', [[19, 22], [30, 24], [29, 27], [19, 26]], '#70c060'],
      ['r', 11, 24, 3, 5, '#509040'], ['r', 18, 24, 3, 5, '#509040'],
      ['e', 15, 22, 8, 4.5, '#80d070'],
      ['e', 15, 24, 5, 2, '#d8f0a0', 's'],
      ['e', 22, 17, 2, 1.5, '#e0f8e0', 's'], ['e', 25, 16, 1.5, 1.2, '#e0f8e0', 's'],
      ['p', [[7, 22], [6, 15], [10, 15], [11, 21]], '#80d070'],
      ['e', 7, 13, 4.5, 3.5, '#80d070'],
      ['p', [[1, 14], [4, 12], [5, 16]], '#80d070'],
      ['r', 5, 12, 2, 1.4, '#201010'], ['d', 5, 11, '#ffffff'],
      ['r', 2, 15, 3, 1, '#ffffff'],
    ],
  },
  zipplecomb: {
    nombre: 'Zipplecomb', tipos: ['DRAGON', 'VENENO'], base: { ps: 70, atk: 95, def: 70, vel: 105 }, captura: 45, exp: 232,
    desc: 'el dragón de dos cabezas: gas y chispa',
    movs: [[1, 'aranazo'], [1, 'coletazo'], [5, 'acido'], [9, 'mordisco'], [14, 'aliento'], [19, 'polvo_toxico'], [25, 'garra_dragon'], [35, 'doble_cabeza'], [42, 'aliento_toxico'], [50, 'fogon'], [56, 'furia_dragon']],
    sprite: [
      ['p', [[20, 22], [31, 20], [31, 24], [21, 27]], '#4a8a4a'],
      ['p', [[22, 20], [27, 14], [28, 20]], '#6a3a8a'],
      ['r', 12, 25, 3, 5, '#3a6a3a'], ['r', 19, 25, 3, 5, '#3a6a3a'],
      ['e', 16, 22, 9, 5.5, '#5a9a5a'],
      ['e', 16, 24, 6, 2.5, '#c8e8a0', 's'],
      ['p', [[9, 20], [5, 9], [9, 8], [13, 19]], '#5a9a5a'],
      ['p', [[14, 18], [14, 6], [18, 6], [18, 18]], '#5a9a5a'],
      ['e', 5, 8, 4.5, 3.5, '#5a9a5a'], ['p', [[0, 9], [3, 7], [3, 11]], '#5a9a5a'],
      ['e', 15, 5, 4.5, 3.5, '#5a9a5a'], ['p', [[10, 6], [13, 3], [13, 8]], '#5a9a5a'],
      ['r', 3, 7, 2, 1.4, '#a040e0'], ['d', 3, 6, '#ffffff'],
      ['r', 13, 4, 2, 1.4, '#f8a020'], ['d', 13, 3, '#ffffff'],
      ['e', 1, 12, 1.6, 1.2, '#b070f0', 's'], ['d', 10, 7, '#f8c020'],
    ],
  },
  // --- Spikick → Mortiswift (Dragón → Dragón/Volador) ---
  spikick: {
    nombre: 'Spikick', tipos: ['DRAGON'], base: { ps: 45, atk: 58, def: 42, vel: 68 }, captura: 45, exp: 62,
    desc: 'el pollito dragón que entrena la cola', evo: { nivel: 34, a: 'mortiswift' },
    movs: [[1, 'picotazo'], [1, 'grunido'], [5, 'pique'], [9, 'aliento'], [14, 'rasante'], [19, 'aguijon'], [25, 'garra_dragon']],
    sprite: [
      ['p', [[18, 20], [27, 16], [28, 20], [20, 24]], '#3a8ac8'],
      ['p', [[25, 15], [28, 11], [29, 17]], '#f8d040'], ['p', [[27, 18], [31, 17], [29, 21]], '#f8d040'],
      ['r', 13, 24, 2, 6, '#e0a040'], ['r', 17, 24, 2, 6, '#e0a040'],
      ['r', 11, 29, 4, 1, '#e0a040'], ['r', 15, 29, 4, 1, '#e0a040'],
      ['e', 15, 19, 6, 6, '#4a9ad8'],
      ['e', 14, 21, 3.5, 3.5, '#d8ecf8', 's'],
      ['p', [[16, 16], [22, 13], [20, 20]], '#2a6aa8'],
      ['e', 10, 12, 4.5, 4, '#4a9ad8'],
      ['p', [[3, 13], [7, 11], [7, 15]], '#f8d040'],
      ['p', [[10, 8], [11, 4], [13, 8]], '#2a6aa8'],
      ['r', 7, 11, 2, 1.6, '#201010'], ['d', 7, 10, '#ffffff'],
    ],
  },
  mortiswift: {
    nombre: 'Mortiswift', tipos: ['DRAGON', 'VOLADOR'], base: { ps: 72, atk: 100, def: 70, vel: 118 }, captura: 45, exp: 235,
    desc: 'el cazador en picada de cola de púas',
    movs: [[1, 'picotazo'], [1, 'grunido'], [5, 'pique'], [9, 'aliento'], [14, 'rasante'], [19, 'aguijon'], [25, 'garra_dragon'], [34, 'lluvia_puas'], [40, 'vuelo_alto'], [48, 'fuego_fatuo'], [56, 'furia_dragon']],
    sprite: [
      ['p', [[19, 18], [31, 22], [30, 25], [20, 23]], '#2a6aa8'],
      ['p', [[27, 19], [29, 15], [30, 20]], '#f8d040'], ['p', [[28, 22], [32, 23], [29, 25]], '#f8d040'], ['p', [[24, 21], [25, 17], [27, 21]], '#f8d040'],
      ['p', [[11, 16], [30, 3], [26, 11], [21, 18]], '#3a8ac8'], ['p', [[13, 16], [6, 3], [9, 12]], '#2a6aa8'],
      ['r', 12, 22, 2, 7, '#e0a040'], ['r', 17, 22, 2, 7, '#e0a040'],
      ['e', 15, 19, 7, 5, '#4a9ad8'],
      ['e', 14, 21, 4.5, 2.5, '#e0f0f8', 's'],
      ['e', 7, 13, 4.5, 3.5, '#4a9ad8'],
      ['p', [[0, 14], [4, 12], [5, 16]], '#f8d040'],
      ['p', [[7, 10], [5, 5], [10, 9]], '#f8d040'], ['p', [[10, 10], [11, 5], [13, 10]], '#f8d040'],
      ['r', 4, 12, 2, 1.4, '#c02020'], ['d', 4, 11, '#ffffff'],
    ],
  },
  // --- Staticub → Voltdrake (Dragón → Dragón/Eléctrico) ---
  staticub: {
    nombre: 'Staticub', tipos: ['DRAGON'], base: { ps: 50, atk: 52, def: 52, vel: 55 }, captura: 45, exp: 62,
    desc: 'el cachorro dragón de piel estática', evo: { nivel: 38, a: 'voltdrake' },
    movs: [[1, 'embestida'], [1, 'grunido'], [5, 'chispazo'], [9, 'mordisco'], [14, 'aliento'], [20, 'pique'], [26, 'garra_dragon'], [32, 'rayo']],
    sprite: [
      ['p', [[19, 22], [28, 19], [29, 22], [21, 26]], '#5a5a7a'],
      ['r', 10, 25, 3, 5, '#3a3a5a'], ['r', 19, 25, 3, 5, '#3a3a5a'],
      ['e', 16, 22, 9, 6, '#6a6a8a'],
      ['e', 15, 25, 6, 2.2, '#b8b8d0', 's'],
      ['p', [[13, 17], [14, 13], [16, 17]], '#f8e040'], ['p', [[17, 17], [18, 12], [20, 17]], '#f8e040'], ['p', [[21, 18], [23, 14], [24, 19]], '#f8e040'],
      ['e', 8, 17, 5.5, 4.5, '#6a6a8a'],
      ['p', [[6, 13], [7, 9], [9, 13]], '#f8e040'],
      ['r', 5, 16, 2, 1.6, '#f8e040'], ['d', 5, 15, '#ffffff'],
      ['r', 3, 20, 4, 1, '#3a3a5a'],
    ],
  },
  voltdrake: {
    nombre: 'Voltdrake', tipos: ['DRAGON', 'ELECTRICO'], base: { ps: 82, atk: 108, def: 82, vel: 98 }, captura: 45, exp: 238,
    desc: 'el depredador que bebe los rayos de la tormenta',
    movs: [[1, 'embestida'], [1, 'grunido'], [5, 'chispazo'], [9, 'mordisco'], [14, 'aliento'], [20, 'pique'], [26, 'garra_dragon'], [32, 'rayo'], [38, 'laser_tension'], [46, 'pulso_dragon'], [54, 'trueno']],
    sprite: [
      ['p', [[20, 20], [31, 23], [30, 27], [20, 25]], '#3a3a5a'],
      ['p', [[27, 19], [31, 16], [30, 22]], '#f8e040'],
      ['p', [[12, 17], [29, 2], [28, 10], [24, 12], [26, 15], [20, 19]], '#8a96a8'], ['p', [[15, 16], [27, 5], [24, 13]], '#f8e040', 'c'],
      ['r', 9, 24, 4, 6, '#2a2a4a'], ['r', 19, 24, 4, 6, '#2a2a4a'],
      ['e', 16, 21, 10, 6, '#4a4a6a'],
      ['e', 15, 24, 6, 2.2, '#a8a8c8', 's'],
      ['e', 7, 15, 5.5, 4.5, '#4a4a6a'],
      ['p', [[0, 16], [4, 13], [5, 19]], '#4a4a6a'],
      ['p', [[5, 11], [4, 5], [8, 10]], '#f8e040'], ['p', [[9, 11], [11, 6], [11, 12]], '#f8e040'],
      ['r', 4, 14, 2, 1.6, '#80f0ff'], ['d', 4, 13, '#ffffff'],
      ['r', 1, 17, 4, 1, '#ffffff'],
    ],
  },
  // --- Stinglet → Aquastinger (Dragón → Dragón/Agua) ---
  stinglet: {
    nombre: 'Stinglet', tipos: ['DRAGON'], base: { ps: 44, atk: 55, def: 40, vel: 75 }, captura: 45, exp: 60,
    desc: 'el dragoncito que corre en círculos', evo: { nivel: 30, a: 'aquastinger' },
    movs: [[1, 'pique'], [1, 'coletazo'], [5, 'burbujas'], [9, 'aguijon'], [14, 'aliento'], [19, 'chapuzon'], [25, 'garra_dragon']],
    sprite: [
      ['p', [[18, 21], [28, 18], [29, 21], [20, 25]], '#40b0b0'],
      ['e', 29, 18, 2, 2, '#f8e040'],
      ['r', 13, 24, 2, 6, '#308080'], ['r', 17, 24, 2, 6, '#308080'],
      ['r', 11, 29, 4, 1, '#308080'], ['r', 16, 29, 4, 1, '#308080'],
      ['e', 15, 20, 6, 5, '#50c0c0'],
      ['e', 14, 22, 3.5, 2.5, '#d8f8f0', 's'],
      ['e', 9, 13, 4.5, 3.5, '#50c0c0'],
      ['p', [[2, 14], [6, 12], [6, 16]], '#50c0c0'],
      ['r', 6, 12, 2, 1.4, '#201010'], ['d', 6, 11, '#ffffff'],
      ['p', [[10, 10], [13, 7], [13, 11]], '#308080'],
    ],
  },
  aquastinger: {
    nombre: 'Aquastinger', tipos: ['DRAGON', 'AGUA'], base: { ps: 70, atk: 95, def: 65, vel: 120 }, captura: 45, exp: 228,
    desc: 'el velocista que corre sobre el mar',
    movs: [[1, 'pique'], [1, 'coletazo'], [5, 'burbujas'], [9, 'aguijon'], [14, 'aliento'], [19, 'chapuzon'], [25, 'garra_dragon'], [30, 'dardo_paralizante'], [38, 'cola_acuatica'], [46, 'pulso_dragon'], [54, 'torrente']],
    sprite: [
      ['p', [[19, 19], [31, 15], [31, 19], [21, 24]], '#2a8aa8'],
      ['p', [[29, 13], [32, 11], [31, 17]], '#f8e040'],
      ['p', [[12, 22], [9, 30], [14, 30], [15, 23]], '#1a6a88'], ['p', [[18, 22], [19, 30], [24, 30], [21, 22]], '#1a6a88'],
      ['r', 8, 29, 7, 2, '#80d8f8'], ['r', 18, 29, 7, 2, '#80d8f8'],
      ['e', 16, 19, 7, 5, '#3aa0c0'],
      ['e', 15, 21, 4.5, 2.5, '#e0f8f8', 's'],
      ['p', [[14, 16], [22, 9], [21, 17]], '#80d8f8'],
      ['e', 8, 12, 5, 3.5, '#3aa0c0'],
      ['p', [[0, 13], [5, 10], [5, 15]], '#3aa0c0'],
      ['p', [[8, 9], [12, 5], [12, 10]], '#1a6a88'],
      ['r', 4, 11, 2, 1.4, '#f8e040'], ['d', 4, 10, '#ffffff'],
    ],
  },
  // --- Boilpole → Geyserdrake (Dragón/Agua) ---
  boilpole: {
    nombre: 'Boilpole', tipos: ['DRAGON', 'AGUA'], base: { ps: 55, atk: 45, def: 50, vel: 50 }, captura: 45, exp: 62,
    desc: 'el renacuajo dragón que traga agua', evo: { nivel: 35, a: 'geyserdrake' },
    movs: [[1, 'burbujas'], [1, 'coletazo'], [6, 'bolita'], [10, 'aliento'], [15, 'chapuzon'], [21, 'relajo'], [27, 'coletazo_agua']],
    sprite: [
      ['p', [[19, 22], [31, 20], [31, 26], [20, 27]], '#4aa890'],
      ['p', [[27, 21], [31, 17], [31, 22]], '#8ad8c0'],
      ['e', 16, 23, 8, 5.5, '#5ab8a0'],
      ['e', 15, 25, 5, 2.5, '#d8f0e0', 's'],
      ['p', [[8, 22], [7, 14], [11, 14], [12, 21]], '#5ab8a0'],
      ['e', 8, 12, 4.5, 3.5, '#5ab8a0'],
      ['e', 7, 16, 3, 2.5, '#f8d8a0', 's'],
      ['r', 6, 11, 2, 1.4, '#201010'], ['d', 6, 10, '#ffffff'],
      ['e', 3, 8, 1.4, 1.4, '#c8f0ff', 's'], ['e', 1, 5, 1, 1, '#c8f0ff', 's'],
    ],
  },
  geyserdrake: {
    nombre: 'Geyserdrake', tipos: ['DRAGON', 'AGUA'], base: { ps: 105, atk: 82, def: 88, vel: 62 }, captura: 45, exp: 235,
    desc: 'el coloso de cuello largo que hierve el mar',
    movs: [[1, 'burbujas'], [1, 'coletazo'], [6, 'bolita'], [10, 'aliento'], [15, 'chapuzon'], [21, 'relajo'], [27, 'coletazo_agua'], [35, 'chorro_escaldante'], [42, 'pulso_dragon'], [50, 'erupcion_termal'], [56, 'torrente']],
    sprite: [
      ['p', [[20, 22], [32, 21], [31, 27], [20, 28]], '#2a8a7a'],
      ['e', 17, 24, 10, 6, '#3a9a8a'],
      ['e', 16, 27, 7, 2.5, '#d0e8d8', 's'],
      ['e', 18, 21, 6, 3, '#e0a070', 's'],
      ['p', [[9, 23], [5, 7], [9, 6], [13, 22]], '#3a9a8a'],
      ['e', 6, 5, 5, 3.5, '#3a9a8a'],
      ['p', [[0, 6], [3, 4], [3, 8]], '#3a9a8a'],
      ['r', 4, 4, 2, 1.4, '#f8f040'], ['d', 4, 3, '#ffffff'],
      ['e', 3, 1, 2, 1, '#e8f8ff', 's'], ['e', 9, 1, 1.5, 1, '#e8f8ff', 's'],
      ['p', [[10, 12], [13, 11], [12, 15]], '#8ad8c0'], ['p', [[10, 17], [13, 16], [12, 20]], '#8ad8c0'],
    ],
  },
  // --- Grindslow → Sibilantor (Dragón/Tierra) ---
  grindslow: {
    nombre: 'Grindslow', tipos: ['DRAGON', 'TIERRA'], base: { ps: 55, atk: 62, def: 55, vel: 40 }, captura: 45, exp: 62,
    desc: 'la víbora dragón de dientes tintineantes', evo: { nivel: 34, a: 'sibilantor' },
    movs: [[1, 'mordisco'], [1, 'revolcon'], [6, 'disparo_lodo'], [11, 'aliento'], [16, 'barrazo'], [22, 'remolino'], [28, 'garra_dragon']],
    sprite: [
      ['e', 22, 26, 8, 3.5, '#a08050'], ['e', 26, 22, 4, 3, '#a08050'], ['e', 28, 18, 2.5, 2.5, '#a08050'],
      ['e', 15, 24, 6, 4, '#b09060'],
      ['e', 9, 18, 6.5, 5.5, '#b09060'],
      ['r', 3, 20, 8, 2, '#5a3a2a'], ['d', 4, 19, '#f0f0f0'], ['d', 6, 19, '#f0f0f0'], ['d', 8, 19, '#f0f0f0'], ['d', 5, 22, '#f0f0f0'], ['d', 7, 22, '#f0f0f0'],
      ['r', 7, 15, 2, 1.6, '#201010'], ['d', 7, 14, '#ffffff'],
      ['e', 16, 27, 6, 1.5, '#d8c090', 's'],
    ],
  },
  sibilantor: {
    nombre: 'Sibilantor', tipos: ['DRAGON', 'TIERRA'], base: { ps: 85, atk: 112, def: 85, vel: 72 }, captura: 45, exp: 235,
    desc: 'el taladro viviente bajo la arena',
    movs: [[1, 'mordisco'], [1, 'revolcon'], [6, 'disparo_lodo'], [11, 'aliento'], [16, 'barrazo'], [22, 'remolino'], [28, 'garra_dragon'], [34, 'tunel_susurrante'], [42, 'pulso_dragon'], [50, 'terremoto'], [56, 'furia_dragon']],
    sprite: [
      ['e', 22, 27, 9, 3.5, '#8a6a3a'], ['e', 27, 22, 4.5, 3.5, '#8a6a3a'], ['e', 29, 17, 3, 3, '#8a6a3a'], ['e', 29, 13, 2, 2, '#8a6a3a'],
      ['p', [[20, 24], [21, 20], [23, 24]], '#e0d0a0'], ['p', [[25, 20], [27, 16], [28, 20]], '#e0d0a0'], ['p', [[27, 14], [30, 10], [31, 14]], '#e0d0a0'],
      ['e', 14, 23, 7, 5, '#9a7a4a'],
      ['e', 9, 14, 7.5, 7, '#9a7a4a'],
      ['e', 5, 15, 4.5, 5, '#4a2a1a'], ['e', 5, 15, 3, 3.5, '#c8b8a0'], ['e', 5, 15, 1.6, 2, '#4a2a1a'],
      ['r', 10, 9, 2, 1.6, '#f8c020'], ['d', 10, 8, '#ffffff'],
      ['p', [[11, 7], [14, 2], [15, 8]], '#e0d0a0'],
    ],
  },
  // --- Frostail → Blizzwraith (Dragón/Hielo) ---
  frostail: {
    nombre: 'Frostail', tipos: ['DRAGON', 'HIELO'], base: { ps: 50, atk: 58, def: 48, vel: 62 }, captura: 45, exp: 62,
    desc: 'el dragoncito ciego de los glaciares', evo: { nivel: 38, a: 'blizzwraith' },
    movs: [[1, 'aranazo'], [1, 'nevada'], [5, 'escarcha'], [10, 'aliento'], [15, 'granizo'], [21, 'puno_hielo'], [27, 'garra_dragon'], [33, 'rayo_hielo']],
    sprite: [
      ['p', [[18, 22], [28, 21], [28, 24], [19, 26]], '#e0e8f0'],
      ['r', 10, 24, 3, 6, '#c8d4e0'], ['r', 18, 24, 3, 6, '#c8d4e0'],
      ['p', [[9, 29], [7, 31], [10, 31], [12, 29]], '#7a8a9a'], ['p', [[18, 29], [17, 31], [20, 31], [21, 29]], '#7a8a9a'],
      ['e', 15, 21, 8, 5.5, '#f0f4f8'],
      ['e', 14, 23, 5, 2.5, '#ffffff', 's'],
      ['e', 8, 15, 5, 4, '#f0f4f8'],
      ['p', [[1, 16], [5, 13], [6, 18]], '#f0f4f8'],
      ['e', 3, 15, 1.2, 1, '#e0a0b0', 's'], ['e', 5, 16, 1, 0.8, '#e0a0b0', 's'],
      ['r', 6, 14, 2, 0.8, '#a8b8c8'],
      ['p', [[9, 11], [11, 7], [12, 12]], '#a0d8f8'],
    ],
  },
  blizzwraith: {
    nombre: 'Blizzwraith', tipos: ['DRAGON', 'HIELO'], base: { ps: 80, atk: 112, def: 75, vel: 100 }, captura: 45, exp: 238,
    desc: 'el espectro de la ventisca que nadie entrena',
    movs: [[1, 'aranazo'], [1, 'nevada'], [5, 'escarcha'], [10, 'aliento'], [15, 'granizo'], [21, 'puno_hielo'], [27, 'garra_dragon'], [33, 'rayo_hielo'], [38, 'rafaga_escarcha'], [46, 'tajo_glacial'], [54, 'ventisca']],
    sprite: [
      ['p', [[20, 20], [31, 26], [29, 29], [19, 25]], '#d8e4f0'],
      ['p', [[10, 18], [30, 4], [28, 14], [22, 20]], '#e8f0f8'], ['p', [[12, 18], [27, 6], [25, 13]], '#b8d8f0', 'c'],
      ['p', [[10, 20], [5, 30], [10, 30], [14, 22]], '#c8d4e0'],
      ['p', [[4, 30], [3, 32], [11, 32], [11, 30]], '#7a8a9a'],
      ['e', 16, 21, 9, 6, '#f0f4f8'],
      ['e', 15, 24, 6, 2.5, '#ffffff', 's'],
      ['e', 7, 13, 5, 4, '#f0f4f8'],
      ['p', [[0, 14], [4, 11], [5, 17]], '#f0f4f8'],
      ['p', [[6, 10], [6, 4], [9, 9]], '#80c8f0'], ['p', [[9, 10], [12, 5], [12, 11]], '#80c8f0'],
      ['r', 4, 12, 3, 1, '#40a0f0'],
      ['d', 2, 22, '#ffffff'], ['d', 28, 18, '#ffffff'], ['d', 24, 30, '#ffffff'],
    ],
  },
  // --- Strykit → Strykros (Dragón/Bicho) ---
  strykit: {
    nombre: 'Strykit', tipos: ['DRAGON', 'BICHO'], base: { ps: 50, atk: 62, def: 65, vel: 40 }, captura: 45, exp: 62,
    desc: 'el bebé dragón escorpión', evo: { nivel: 32, a: 'strykros' },
    movs: [[1, 'aguijon'], [1, 'grunido'], [5, 'picadura'], [10, 'aliento'], [15, 'acido'], [21, 'seda'], [27, 'garra_dragon']],
    sprite: [
      ['p', [[20, 23], [26, 19], [26, 12], [23, 10], [24, 16], [21, 20]], '#a03a3a'],
      ['p', [[23, 10], [20, 7], [24, 8]], '#f8d040'],
      ['r', 8, 26, 2, 4, '#702828'], ['r', 12, 26, 2, 4, '#702828'], ['r', 16, 26, 2, 4, '#702828'],
      ['e', 14, 23, 8, 4.5, '#c04a4a'],
      ['r', 9, 20, 2, 2, '#e08080'], ['r', 13, 19, 2, 2, '#e08080'], ['r', 17, 20, 2, 2, '#e08080'],
      ['e', 6, 21, 4.5, 3.5, '#c04a4a'],
      ['p', [[0, 18], [3, 16], [3, 20]], '#702828'], ['p', [[0, 24], [3, 22], [3, 26]], '#702828'],
      ['r', 4, 19, 2, 1.4, '#201010'], ['d', 4, 18, '#ffffff'],
    ],
  },
  strykros: {
    nombre: 'Strykros', tipos: ['DRAGON', 'BICHO'], base: { ps: 85, atk: 120, def: 130, vel: 60 }, captura: 45, exp: 238,
    desc: 'el dragón escorpión de coraza roja',
    movs: [[1, 'aguijon'], [1, 'grunido'], [5, 'picadura'], [10, 'aliento'], [15, 'acido'], [21, 'seda'], [27, 'garra_dragon'], [32, 'aguijon_dragon'], [40, 'toxibomba'], [48, 'cabeza_hierro'], [56, 'furia_dragon']],
    sprite: [
      ['p', [[22, 24], [30, 18], [30, 6], [25, 2], [26, 10], [25, 18], [21, 21]], '#801a1a'],
      ['p', [[25, 2], [20, 1], [23, 5]], '#f8d040'], ['p', [[24, 4], [21, 6], [25, 7]], '#f8d040'],
      ['r', 6, 26, 3, 5, '#5a1010'], ['r', 11, 26, 3, 5, '#5a1010'], ['r', 16, 26, 3, 5, '#5a1010'], ['r', 21, 26, 3, 5, '#5a1010'],
      ['e', 15, 22, 10, 6, '#a02a2a'],
      ['r', 8, 17, 3, 3, '#d86060'], ['r', 13, 16, 3, 3, '#d86060'], ['r', 18, 17, 3, 3, '#d86060'],
      ['p', [[10, 16], [12, 10], [14, 16]], '#f8d040'], ['p', [[16, 16], [18, 11], [20, 16]], '#f8d040'],
      ['e', 5, 20, 5, 4, '#a02a2a'],
      ['p', [[0, 13], [4, 12], [5, 17], [2, 17]], '#5a1010'], ['p', [[0, 27], [4, 24], [6, 28]], '#5a1010'],
      ['r', 2, 19, 2, 1.4, '#f8d040'], ['d', 2, 18, '#ffffff'],
    ],
  },
  // --- NAHUELITO: legendario del lago Nahuel Huapi (Dragón/Hielo) ---
  nahuelito: {
    nombre: 'Nahuelito', tipos: ['DRAGON', 'HIELO'], base: { ps: 110, atk: 100, def: 105, vel: 85 }, captura: 25, exp: 280,
    desc: 'el guardián ancestral del lago Nahuel Huapi',
    movs: [[1, 'burbujas'], [1, 'escarcha'], [10, 'aliento'], [20, 'granizo'], [30, 'garra_dragon'], [40, 'rayo_hielo'], [45, 'pulso_dragon'], [50, 'ventisca_huapi'], [60, 'furia_dragon']],
    sprite: [
      ['r', 0, 26, 32, 6, '#3a6aa8'], ['r', 0, 26, 32, 1, '#a8d8f8'],
      ['p', [[20, 22], [31, 24], [31, 27], [22, 27]], '#2a4a8a'],
      ['p', [[27, 24], [31, 20], [31, 25]], '#c8ecff'],
      ['e', 18, 24, 9, 5, '#2a4a8a'],
      ['p', [[12, 21], [16, 16], [20, 21]], '#c8ecff'], ['p', [[18, 21], [22, 15], [25, 22]], '#c8ecff'],
      ['p', [[10, 24], [6, 8], [10, 7], [14, 22]], '#3a5a9a'],
      ['e', 8, 23, 3, 2, '#c8ecff', 's'],
      ['e', 6, 6, 5, 3.5, '#3a5a9a'],
      ['p', [[0, 7], [3, 5], [3, 9]], '#3a5a9a'],
      ['p', [[7, 3], [9, 0], [10, 4]], '#c8ecff'], ['p', [[10, 4], [13, 1], [12, 6]], '#c8ecff'],
      ['r', 3, 5, 2, 1.4, '#ffffff'],
      ['d', 1, 24, '#ffffff'], ['d', 15, 28, '#ffffff'], ['d', 26, 29, '#ffffff'],
    ],
  },
  // --- Ciberco → Androideño (Acero → Eléctrico/Acero) ---
  ciberco: {
    nombre: 'Ciberco', tipos: ['ACERO'], base: { ps: 48, atk: 50, def: 70, vel: 45 }, captura: 45, exp: 62,
    desc: 'el muñequito robot de ojos pixelados', evo: { nivel: 30, a: 'androideno' },
    movs: [[1, 'embestida'], [1, 'chillido'], [5, 'garra_metal'], [10, 'chispazo'], [15, 'adobe'], [21, 'reflejo'], [27, 'rayo']],
    sprite: [
      ['e', 16, 28, 6, 1.5, '#606878', 's'],
      ['e', 16, 17, 10, 10, '#a8b4c4'],
      ['e', 13, 13, 4, 3, '#d8e0ec', 's'],
      ['r', 9, 13, 14, 8, '#203028'],
      ['r', 11, 15, 3, 3, '#40f080'], ['r', 18, 15, 3, 3, '#40f080'],
      ['r', 13, 19, 6, 1, '#40f080'],
      ['r', 15, 4, 2, 4, '#606878'], ['e', 16, 3, 2, 2, '#f84040', 's'],
      ['r', 4, 18, 3, 2, '#e0a040'], ['r', 25, 18, 3, 2, '#e0a040'],
    ],
  },
  androideno: {
    nombre: 'Androideño', tipos: ['ELECTRICO', 'ACERO'], base: { ps: 75, atk: 100, def: 105, vel: 80 }, captura: 45, exp: 232,
    desc: 'el cíborg de titanio con cañón de plasma',
    movs: [[1, 'embestida'], [1, 'chillido'], [5, 'garra_metal'], [10, 'chispazo'], [15, 'adobe'], [21, 'reflejo'], [27, 'rayo'], [30, 'laser_tension'], [38, 'cabeza_hierro'], [46, 'turbo_plasma'], [54, 'trueno']],
    sprite: [
      ['r', 11, 22, 4, 8, '#7a8698'], ['r', 18, 22, 4, 8, '#7a8698'],
      ['r', 10, 29, 6, 2, '#3a4252'], ['r', 17, 29, 6, 2, '#3a4252'],
      ['r', 10, 11, 13, 12, '#a8b4c4'],
      ['r', 12, 13, 9, 5, '#d8e0ec'],
      ['e', 16, 16, 2, 2, '#40e0f0', 's'],
      ['r', 22, 12, 4, 8, '#8a96a8'], ['r', 23, 19, 3, 4, '#a8b4c4'],
      ['r', 3, 13, 8, 4, '#5a6478'], ['r', 1, 14, 3, 2, '#40e0f0'], ['d', 0, 14, '#ffffff'],
      ['r', 11, 3, 11, 8, '#a8b4c4'],
      ['r', 12, 5, 9, 4, '#203028'],
      ['r', 13, 6, 2, 2, '#40e0f0'], ['r', 18, 6, 2, 2, '#40e0f0'],
      ['r', 16, 0, 1, 3, '#606878'],
      ['r', 11, 21, 11, 1, '#40e0f0'],
    ],
  },
  // --- Flambrik → Flambrill (Hada/Fuego), el duende de la varita ---
  flambrik: {
    nombre: 'Flambrik', tipos: ['HADA', 'FUEGO'], base: { ps: 45, atk: 50, def: 45, vel: 60 }, captura: 45, exp: 64,
    desc: 'el duende travieso de la varita de fuego', evo: { nivel: 16, a: 'flambrill' },
    movs: [[1, 'brillo'], [1, 'brasita'], [5, 'encanto'], [9, 'chispa'], [13, 'fogon']],
    sprite: [
      ['r', 13, 24, 3, 6, '#7a3a1a'], ['r', 18, 24, 3, 6, '#7a3a1a'],
      ['e', 17, 21, 6, 5, '#d84a2a'],
      ['e', 17, 13, 6, 5.5, '#f8d0a8'],
      ['p', [[11, 10], [17, 0], [23, 10]], '#d84a2a'], ['e', 17, 1, 1.5, 1.5, '#f8e040', 's'],
      ['p', [[10, 13], [6, 9], [11, 11]], '#f8d0a8'], ['p', [[24, 13], [28, 9], [23, 11]], '#f8d0a8'],
      ['r', 14, 13, 1.6, 2, '#201010'], ['r', 19, 13, 1.6, 2, '#201010'],
      ['r', 16, 16, 3, 1, '#c03030'],
      ['r', 6, 18, 1, 9, '#8a5a2a'], ['e', 6.5, 16, 2, 2.5, '#f88020'], ['e', 6.5, 15.5, 1, 1.4, '#f8e040', 's'],
    ],
  },
  flambrill: {
    nombre: 'Flambrill', tipos: ['HADA', 'FUEGO'], base: { ps: 65, atk: 55, def: 50, vel: 80 }, captura: 45, exp: 165,
    desc: 'el duende mágico de la llama eterna',
    movs: [[1, 'brillo'], [1, 'brasita'], [5, 'encanto'], [9, 'chispa'], [13, 'fogon'], [16, 'llama_mistica'], [22, 'polvo_lunar'], [28, 'fuego_fatuo'], [34, 'resplandor'], [40, 'lavazo']],
    sprite: [
      ['p', [[11, 30], [14, 18], [21, 18], [24, 30]], '#a02a3a'],
      ['r', 13, 18, 9, 3, '#f8d040'],
      ['e', 17, 12, 6, 5.5, '#f8d0a8'],
      ['p', [[9, 9], [17, -1], [25, 9]], '#7a1a4a'], ['r', 9, 8, 16, 2, '#f8d040'],
      ['p', [[10, 12], [5, 7], [11, 10]], '#f8d0a8'], ['p', [[24, 12], [29, 7], [23, 10]], '#f8d0a8'],
      ['r', 14, 12, 1.6, 2, '#201010'], ['r', 19, 12, 1.6, 2, '#201010'],
      ['r', 4, 14, 1, 13, '#d8b070'], ['e', 4.5, 12, 3, 3.5, '#f860a0'], ['e', 4.5, 11.5, 1.6, 2, '#f8e040', 's'],
      ['d', 1, 8, '#f8e040'], ['d', 8, 6, '#f8a0d0'], ['d', 2, 18, '#f8a0d0'],
    ],
  },
  // --- Formas nuevas de FAEVE ---
  pyrefae: {
    nombre: 'Pyrefae', tipos: ['HADA', 'FUEGO'], base: { ps: 68, atk: 80, def: 62, vel: 88 }, captura: 45, exp: 165,
    desc: 'el zorro fuego fatuo de melena rosa',
    movs: [[1, 'aranazo'], [1, 'encanto'], [6, 'brillo'], [12, 'brasita'], [18, 'fuego_fatuo'], [24, 'polvo_lunar'], [32, 'llama_mistica'], [40, 'resplandor']],
    sprite: [
      ['p', [[20, 20], [30, 12], [31, 18], [23, 24]], '#f86090'], ['p', [[26, 14], [31, 9], [30, 15]], '#f8c0e0'],
      ['r', 10, 23, 3, 7, '#c02a3a'], ['r', 18, 23, 3, 7, '#c02a3a'],
      ['e', 15, 21, 8, 5, '#d83a4a'],
      ['e', 14, 23, 5, 2.5, '#ffffff', 's'],
      ['e', 9, 15, 5, 4.5, '#f870a0'], ['e', 7, 14, 4, 3.5, '#c080f0', 'c'],
      ['e', 7, 13, 4, 3.5, '#d83a4a'],
      ['p', [[0, 14], [4, 12], [4, 16]], '#d83a4a'],
      ['p', [[6, 9], [7, 4], [10, 9]], '#d83a4a'],
      ['r', 4, 12, 2, 1.4, '#f8c020'], ['d', 4, 11, '#ffffff'],
      ['e', 11, 30, 1.5, 1, '#f8a0d0', 's'], ['e', 19, 30, 1.5, 1, '#f8a0d0', 's'],
    ],
  },
  coralfae: {
    nombre: 'Coralfae', tipos: ['HADA', 'AGUA'], base: { ps: 85, atk: 58, def: 70, vel: 75 }, captura: 45, exp: 165,
    desc: 'la ninfa marina de cola de pez beta',
    movs: [[1, 'aranazo'], [1, 'encanto'], [6, 'brillo'], [12, 'burbujas'], [18, 'chapuzon'], [24, 'polvo_lunar'], [32, 'rafaga_pluvial'], [40, 'resplandor']],
    sprite: [
      ['p', [[20, 22], [31, 14], [29, 22], [31, 30], [22, 26]], '#80b8f8'], ['p', [[22, 22], [29, 17], [28, 22]], '#c8e8ff', 'c'],
      ['r', 10, 24, 3, 6, '#4a8ad0'], ['r', 17, 24, 3, 6, '#4a8ad0'],
      ['e', 15, 21, 7, 5, '#6aa8e8'],
      ['e', 14, 23, 4.5, 2.5, '#f0f8ff', 's'],
      ['e', 8, 14, 5, 4.5, '#6aa8e8'],
      ['p', [[4, 12], [2, 5], [8, 10]], '#c8e8ff'], ['p', [[10, 11], [13, 4], [13, 12]], '#c8e8ff'],
      ['p', [[1, 15], [4, 13], [4, 17]], '#6aa8e8'],
      ['r', 5, 13, 2, 1.4, '#f0f0ff'], ['d', 5, 12, '#2040a0'],
      ['d', 26, 10, '#ffffff'], ['d', 3, 22, '#ffffff'],
    ],
  },
  sylvafae: {
    nombre: 'Sylvafae', tipos: ['HADA', 'PLANTA'], base: { ps: 72, atk: 70, def: 78, vel: 72 }, captura: 45, exp: 165,
    desc: 'el guardián del bosque de alas de hojas',
    movs: [[1, 'aranazo'], [1, 'encanto'], [6, 'brillo'], [12, 'yerbazo'], [18, 'hojarasca'], [24, 'polvo_lunar'], [32, 'semillazo'], [40, 'resplandor']],
    sprite: [
      ['p', [[20, 22], [26, 16], [30, 20], [27, 26], [22, 26]], '#5aa040'], ['e', 28, 18, 2, 2, '#f8a0c0', 's'], ['e', 26, 25, 1.6, 1.6, '#f8f8f8', 's'],
      ['p', [[12, 17], [20, 5], [24, 14]], '#70c050'], ['p', [[14, 17], [14, 6], [19, 12]], '#90d870'],
      ['r', 10, 24, 3, 6, '#8a7a50'], ['r', 17, 24, 3, 6, '#8a7a50'],
      ['e', 15, 21, 7, 5, '#c8d8a0'],
      ['e', 14, 23, 4.5, 2.5, '#f8f8e0', 's'],
      ['e', 8, 14, 5, 4.5, '#b8d090'],
      ['p', [[5, 11], [4, 5], [9, 10]], '#70c050'],
      ['p', [[1, 15], [4, 13], [4, 17]], '#b8d090'],
      ['r', 5, 13, 2, 1.4, '#205020'], ['d', 5, 12, '#ffffff'],
      ['e', 9, 9, 1.4, 1.4, '#f8a0c0', 's'],
    ],
  },
  spritefae: {
    nombre: 'Spritefae', tipos: ['HADA', 'BICHO'], base: { ps: 62, atk: 72, def: 68, vel: 95 }, captura: 45, exp: 165,
    desc: 'el escarabajo de luz de cuatro alas',
    movs: [[1, 'aranazo'], [1, 'encanto'], [6, 'brillo'], [12, 'aguijon'], [18, 'zumbido'], [24, 'polvo_lunar'], [32, 'picadura'], [40, 'resplandor']],
    sprite: [
      ['p', [[16, 16], [26, 2], [30, 8]], '#d8f8f8'], ['p', [[16, 18], [30, 12], [29, 19]], '#d8f8f8'],
      ['p', [[18, 16], [25, 5], [28, 9]], '#a0f0e0', 'c'],
      ['r', 11, 24, 2, 6, '#2a6a4a'], ['r', 17, 24, 2, 6, '#2a6a4a'],
      ['e', 15, 21, 7, 5, '#2aa870'],
      ['e', 15, 19, 5, 2.5, '#e040c0', 's'],
      ['e', 8, 15, 4.5, 4, '#2aa870'],
      ['r', 6, 6, 1, 6, '#2a6a4a'], ['r', 10, 6, 1, 6, '#2a6a4a'], ['e', 6.5, 5, 1.4, 1.4, '#f8f040', 's'], ['e', 10.5, 5, 1.4, 1.4, '#f8f040', 's'],
      ['r', 5, 14, 2, 1.6, '#f8f040'], ['d', 5, 13, '#ffffff'],
      ['d', 2, 20, '#f8f040'], ['d', 24, 26, '#f8f040'],
    ],
  },
  grandfae: {
    nombre: 'Grandfae', tipos: ['HADA'], base: { ps: 100, atk: 85, def: 95, vel: 90 }, captura: 30, exp: 250,
    desc: 'el monarca fae de la corona de cristales',
    movs: [[1, 'aranazo'], [1, 'encanto'], [6, 'brillo'], [12, 'mareo'], [18, 'polvo_lunar'], [24, 'vision'], [50, 'resplandor'], [56, 'relajo']],
    sprite: [
      ['p', [[20, 20], [31, 10], [31, 22], [24, 27]], '#f8f8ff'], ['p', [[22, 21], [30, 13], [30, 21]], '#e8d8ff', 'c'],
      ['p', [[12, 12], [26, 30], [8, 30]], '#c8a8f8'], ['p', [[14, 14], [23, 30], [11, 30]], '#e0d0ff', 'c'],
      ['r', 10, 24, 3, 6, '#d8d0e8'], ['r', 18, 24, 3, 6, '#d8d0e8'],
      ['e', 15, 20, 8, 6, '#ffffff'],
      ['e', 8, 13, 5.5, 5, '#ffffff'],
      ['p', [[3, 10], [2, 2], [8, 8]], '#ffffff'], ['p', [[10, 9], [13, 1], [13, 10]], '#ffffff'],
      ['p', [[1, 14], [4, 12], [4, 17]], '#ffffff'],
      ['r', 4, 13, 2, 1.4, '#6040c0'], ['d', 4, 12, '#ffffff'],
      ['p', [[5, 6], [6, 3], [7, 6]], '#80e0f8'], ['p', [[8, 5], [9, 1], [10, 5]], '#f8a0e0'], ['p', [[11, 6], [12, 3], [13, 6]], '#80e0f8'],
    ],
  },
});


// ===== Los SEIS GUARDIANES de las gemas (diapositivas 190-195 de Felipe) =====
// Tipos y movimiento de firma de la presentación; cuerpo de piedra con su gema (dibujo hecho con figuras, Felipe lo puede cambiar).
Object.assign(MOVS, {
  red_neuronal: { nombre: 'Red Neuronal', tipo: 'PSIQUICO', pot: 100, prec: 95, pp: 5 },
  aura_espiritual: { nombre: 'Aura Espiritual', tipo: 'HADA', pot: 100, prec: 95, pp: 5 },
  fuerza_absoluta: { nombre: 'Fuerza Absoluta', tipo: 'LUCHA', pot: 100, prec: 95, pp: 5 },
  falla_realidad: { nombre: 'Falla en la Realidad', tipo: 'SINIESTRO', pot: 100, prec: 95, pp: 5 },
  salto_espacial: { nombre: 'Salto Espacial', tipo: 'ELECTRICO', pot: 100, prec: 95, pp: 5 },
  bucle_temporal: { nombre: 'Bucle Temporal', tipo: 'ACERO', pot: 100, prec: 95, pp: 5 },
});
Object.assign(ESPECIES, {
  regimento: {
    nombre: 'Regimento', tipos: ['PSIQUICO'], base: { ps: 95, atk: 100, def: 105, vel: 80 }, captura: 20, exp: 270,
    desc: 'el guardián de la Gema de la Mente',
    movs: [[1, 'embestida'], [1, 'mareo'], [15, 'mareo'], [30, 'vision'], [45, 'rugido_titan'], [55, 'resplandor'], [60, 'red_neuronal']],
    sprite: [
      ['r', 9, 23, 5, 8, '#8a78a8'], ['r', 18, 23, 5, 8, '#8a78a8'], ['r', 8, 29, 7, 3, '#8a78a8'], ['r', 17, 29, 7, 3, '#8a78a8'],
      ['r', 2, 12, 5, 12, '#8a78a8'], ['r', 25, 12, 5, 12, '#8a78a8'],
      ['r', 7, 9, 18, 16, '#c8b8d8'], ['r', 6, 10, 20, 3, '#c8b8d8'],
      ['r', 8, 24, 16, 1, '#8a78a8'], ['r', 13, 9, 1, 15, '#8a78a8'], ['r', 18, 9, 1, 15, '#8a78a8'],
      ['e', 16, 15, 3.5, 3.5, '#f070c0'], ['e', 15, 14, 1.4, 1.4, '#ffffff', 's'],
      ['r', 10, 2, 12, 8, '#c8b8d8'], ['r', 11, 5, 3, 2, '#f070c0'], ['r', 18, 5, 3, 2, '#f070c0'],
      ['r', 10, 2, 12, 1, '#8a78a8'],
      ['e', 16, 4, 6, 3, '#e8a8e0', 's'], ['r', 11, 3, 1, 3, '#f070c0'], ['r', 20, 3, 1, 3, '#f070c0'], ['r', 15, 1, 2, 2, '#f070c0'],
    ],
  },
  regianima: {
    nombre: 'Regianima', tipos: ['PSIQUICO', 'HADA'], base: { ps: 95, atk: 100, def: 105, vel: 80 }, captura: 20, exp: 270,
    desc: 'el guardián de la Gema del Alma',
    movs: [[1, 'embestida'], [1, 'mareo'], [15, 'vision'], [30, 'polvo_lunar'], [45, 'resplandor'], [55, 'luz_mala'], [60, 'aura_espiritual']],
    sprite: [
      ['r', 9, 23, 5, 8, '#b8a0d8'], ['r', 18, 23, 5, 8, '#b8a0d8'], ['r', 8, 29, 7, 3, '#b8a0d8'], ['r', 17, 29, 7, 3, '#b8a0d8'],
      ['r', 2, 12, 5, 12, '#b8a0d8'], ['r', 25, 12, 5, 12, '#b8a0d8'],
      ['r', 7, 9, 18, 16, '#f0e8f8'], ['r', 6, 10, 20, 3, '#f0e8f8'],
      ['r', 8, 24, 16, 1, '#b8a0d8'], ['r', 13, 9, 1, 15, '#b8a0d8'], ['r', 18, 9, 1, 15, '#b8a0d8'],
      ['e', 16, 15, 3.5, 3.5, '#a060f0'], ['e', 15, 14, 1.4, 1.4, '#ffffff', 's'],
      ['r', 10, 2, 12, 8, '#f0e8f8'], ['r', 11, 5, 3, 2, '#a060f0'], ['r', 18, 5, 3, 2, '#a060f0'],
      ['r', 10, 2, 12, 1, '#b8a0d8'],
      ['p', [[3, 12], [0, 4], [6, 9]], '#e0c8ff'], ['p', [[29, 12], [32, 4], [26, 9]], '#e0c8ff'], ['d', 2, 18, '#f8f0ff'], ['d', 30, 20, '#f8f0ff'],
    ],
  },
  regipulso: {
    nombre: 'Regipulso', tipos: ['PSIQUICO', 'LUCHA'], base: { ps: 95, atk: 100, def: 105, vel: 80 }, captura: 20, exp: 270,
    desc: 'el guardián de la Gema del Poder',
    movs: [[1, 'embestida'], [1, 'mareo'], [15, 'punetazo'], [30, 'troncazo'], [45, 'terremoto'], [55, 'vision'], [60, 'fuerza_absoluta']],
    sprite: [
      ['r', 9, 23, 5, 8, '#9a5a3a'], ['r', 18, 23, 5, 8, '#9a5a3a'], ['r', 8, 29, 7, 3, '#9a5a3a'], ['r', 17, 29, 7, 3, '#9a5a3a'],
      ['r', 2, 12, 5, 12, '#9a5a3a'], ['r', 25, 12, 5, 12, '#9a5a3a'],
      ['r', 7, 9, 18, 16, '#d89070'], ['r', 6, 10, 20, 3, '#d89070'],
      ['r', 8, 24, 16, 1, '#9a5a3a'], ['r', 13, 9, 1, 15, '#9a5a3a'], ['r', 18, 9, 1, 15, '#9a5a3a'],
      ['e', 16, 15, 3.5, 3.5, '#e03030'], ['e', 15, 14, 1.4, 1.4, '#ffffff', 's'],
      ['r', 10, 2, 12, 8, '#d89070'], ['r', 11, 5, 3, 2, '#e03030'], ['r', 18, 5, 3, 2, '#e03030'],
      ['r', 10, 2, 12, 1, '#9a5a3a'],
      ['e', 4, 21, 4, 4, '#9a5a3a'], ['e', 28, 21, 4, 4, '#9a5a3a'], ['r', 1, 20, 6, 1, '#f8d040'], ['r', 25, 20, 6, 1, '#f8d040'],
    ],
  },
  regifracto: {
    nombre: 'Regifracto', tipos: ['PSIQUICO', 'SINIESTRO'], base: { ps: 95, atk: 100, def: 105, vel: 80 }, captura: 20, exp: 270,
    desc: 'el guardián de la Gema de la Realidad',
    movs: [[1, 'embestida'], [1, 'mareo'], [15, 'vision'], [30, 'noche_cerrada'], [45, 'mareo'], [55, 'tajo_abisal'], [60, 'falla_realidad']],
    sprite: [
      ['r', 9, 23, 5, 8, '#2a2030'], ['r', 18, 23, 5, 8, '#2a2030'], ['r', 8, 29, 7, 3, '#2a2030'], ['r', 17, 29, 7, 3, '#2a2030'],
      ['r', 2, 12, 5, 12, '#2a2030'], ['r', 25, 12, 5, 12, '#2a2030'],
      ['r', 7, 9, 18, 16, '#5a5060'], ['r', 6, 10, 20, 3, '#5a5060'],
      ['r', 8, 24, 16, 1, '#2a2030'], ['r', 13, 9, 1, 15, '#2a2030'], ['r', 18, 9, 1, 15, '#2a2030'],
      ['e', 16, 15, 3.5, 3.5, '#e03030'], ['e', 15, 14, 1.4, 1.4, '#ffffff', 's'],
      ['r', 10, 2, 12, 8, '#5a5060'], ['r', 11, 5, 3, 2, '#e03030'], ['r', 18, 5, 3, 2, '#e03030'],
      ['r', 10, 2, 12, 1, '#2a2030'],
      ['p', [[9, 10], [13, 15], [10, 20], [14, 26]], '#e03030'], ['p', [[23, 9], [19, 14], [22, 19]], '#e03030'], ['d', 3, 6, '#e03030'], ['d', 28, 27, '#e03030'],
    ],
  },
  regiorbita: {
    nombre: 'Regiórbita', tipos: ['PSIQUICO', 'ELECTRICO'], base: { ps: 95, atk: 100, def: 105, vel: 80 }, captura: 20, exp: 270,
    desc: 'el guardián de la Gema del Espacio',
    movs: [[1, 'embestida'], [1, 'mareo'], [15, 'vision'], [30, 'rayo'], [45, 'chispazo'], [55, 'trueno'], [60, 'salto_espacial']],
    sprite: [
      ['r', 9, 23, 5, 8, '#1a2a5a'], ['r', 18, 23, 5, 8, '#1a2a5a'], ['r', 8, 29, 7, 3, '#1a2a5a'], ['r', 17, 29, 7, 3, '#1a2a5a'],
      ['r', 2, 12, 5, 12, '#1a2a5a'], ['r', 25, 12, 5, 12, '#1a2a5a'],
      ['r', 7, 9, 18, 16, '#3a4a8a'], ['r', 6, 10, 20, 3, '#3a4a8a'],
      ['r', 8, 24, 16, 1, '#1a2a5a'], ['r', 13, 9, 1, 15, '#1a2a5a'], ['r', 18, 9, 1, 15, '#1a2a5a'],
      ['e', 16, 15, 3.5, 3.5, '#f8d040'], ['e', 15, 14, 1.4, 1.4, '#ffffff', 's'],
      ['r', 10, 2, 12, 8, '#3a4a8a'], ['r', 11, 5, 3, 2, '#f8d040'], ['r', 18, 5, 3, 2, '#f8d040'],
      ['r', 10, 2, 12, 1, '#1a2a5a'],
      ['e', 16, 15, 15, 3, '#80a0f0', 'c'], ['d', 2, 4, '#ffffff'], ['d', 29, 7, '#ffffff'], ['d', 5, 27, '#ffffff'], ['d', 27, 25, '#f8d040'], ['e', 28, 4, 2, 2, '#f8d040', 's'],
    ],
  },
  regicrono: {
    nombre: 'Regicrono', tipos: ['PSIQUICO', 'ACERO'], base: { ps: 95, atk: 100, def: 105, vel: 80 }, captura: 20, exp: 270,
    desc: 'el guardián de la Gema del Tiempo',
    movs: [[1, 'embestida'], [1, 'mareo'], [15, 'vision'], [30, 'cabeza_hierro'], [45, 'latigo_metalico'], [55, 'reflejo'], [60, 'bucle_temporal']],
    sprite: [
      ['r', 9, 23, 5, 8, '#6a7480'], ['r', 18, 23, 5, 8, '#6a7480'], ['r', 8, 29, 7, 3, '#6a7480'], ['r', 17, 29, 7, 3, '#6a7480'],
      ['r', 2, 12, 5, 12, '#6a7480'], ['r', 25, 12, 5, 12, '#6a7480'],
      ['r', 7, 9, 18, 16, '#a8b0b8'], ['r', 6, 10, 20, 3, '#a8b0b8'],
      ['r', 8, 24, 16, 1, '#6a7480'], ['r', 13, 9, 1, 15, '#6a7480'], ['r', 18, 9, 1, 15, '#6a7480'],
      ['e', 16, 15, 3.5, 3.5, '#40d080'], ['e', 15, 14, 1.4, 1.4, '#ffffff', 's'],
      ['r', 10, 2, 12, 8, '#a8b0b8'], ['r', 11, 5, 3, 2, '#40d080'], ['r', 18, 5, 3, 2, '#40d080'],
      ['r', 10, 2, 12, 1, '#6a7480'],
      ['e', 16, 15, 5, 5, '#f0f0e0', 's'], ['r', 15.5, 11, 1, 4, '#2a2a2a'], ['r', 16, 14.5, 3, 1, '#2a2a2a'], ['p', [[2, 2], [8, 2], [5, 6]], '#c8a040'], ['p', [[2, 10], [8, 10], [5, 6]], '#c8a040'],
    ],
  },
});

// ===== OMBROTO → PAMPOMBÚ → OMBUASTIÓN (diseño de Felipe, diapositivas 63-65, 24/11/2026) =====
// Tipos, habilidades y diseño de Felipe. Niveles de evolución, estadísticas y movimientos: elegidos por Claude.
Object.assign(MOVS, {
  latigo_alambre: { nombre: 'Látigo de Alambre', tipo: 'ACERO', pot: 90, prec: 95, pp: 10 },
});
Object.assign(ESPECIES, {
  ombroto: {
    nombre: 'Ombroto', tipos: ['PLANTA'], base: { ps: 55, atk: 48, def: 62, vel: 35 }, captura: 45, exp: 64,
    desc: 'el brote pampeano de penacho brillante', evo: { nivel: 18, a: 'pampombu' },
    movs: [[1, 'embestida'], [1, 'grunido'], [4, 'yerbazo'], [8, 'bolita'], [12, 'hojarasca'], [16, 'garra_metal'], [20, 'espinas'], [24, 'matecito']],
    sprite: [
      ['e', 16, 29, 9, 2, '#7a8a6a', 's'],
      ['r', 10, 25, 4, 5, '#7a8070'], ['r', 18, 25, 4, 5, '#7a8070'],
      ['e', 16, 21, 9, 8, '#9aa088'],
      ['e', 15, 23, 6, 4, '#c8ccb0', 's'],
      ['p', [[13, 15], [16, 13], [19, 15], [16, 17]], '#7a8070'],
      ['p', [[16, 14], [8, 3], [6, 9]], '#40b040'], ['p', [[16, 14], [24, 3], [26, 9]], '#38a838'], ['p', [[16, 14], [14, 1], [19, 1]], '#58c848'],
      ['p', [[16, 14], [10, 6], [12, 4]], '#80e060', 'c'],
      ['r', 11, 19, 2, 2, '#201810'], ['r', 18, 19, 2, 2, '#201810'], ['d', 11, 19, '#ffffff'], ['d', 18, 19, '#ffffff'],
      ['r', 14, 23, 3, 1, '#504838'],
    ],
  },
  pampombu: {
    nombre: 'Pampombú', tipos: ['PLANTA', 'ACERO'], base: { ps: 75, atk: 70, def: 90, vel: 40 }, captura: 45, exp: 150,
    desc: 'el ombú caminante de coraza de hierro', evo: { nivel: 36, a: 'ombuastion' },
    movs: [[1, 'embestida'], [1, 'grunido'], [4, 'yerbazo'], [8, 'bolita'], [12, 'hojarasca'], [16, 'garra_metal'], [20, 'espinas'], [24, 'matecito'], [28, 'semillazo'], [32, 'cabeza_hierro']],
    // Árbol de OMBÚ con forma de persona: brazos de ramas, pies de raíces, coraza de hierro y hojas de plata y hierro
    sprite: [
      ['p', [[9, 31], [11, 26], [13, 26], [12, 31]], '#6a5a48'], ['p', [[5, 31], [10, 27], [11, 29], [7, 31]], '#6a5a48'],
      ['p', [[20, 31], [19, 26], [21, 26], [23, 31]], '#6a5a48'], ['p', [[26, 31], [21, 27], [21, 29], [25, 31]], '#6a5a48'],
      ['e', 16, 22, 7, 7, '#7a6a58'],
      ['p', [[10, 18], [22, 18], [21, 25], [11, 25]], '#a8b0b8'], ['p', [[11, 19], [21, 19], [20, 22], [12, 22]], '#d0d8e0', 'c'],
      ['d', 12, 19, '#606870'], ['d', 20, 19, '#606870'], ['d', 12, 24, '#606870'], ['d', 20, 24, '#606870'],
      ['p', [[10, 18], [3, 12], [2, 13], [9, 20]], '#6a5a48'], ['p', [[22, 18], [29, 12], [30, 13], [23, 20]], '#6a5a48'],
      ['e', 2, 11, 2.5, 1.8, '#c8d0d8'], ['e', 4, 10, 1.8, 1.4, '#3a9a3a'], ['e', 30, 11, 2.5, 1.8, '#c8d0d8'], ['e', 28, 10, 1.8, 1.4, '#3a9a3a'],
      ['e', 16, 9, 11, 7, '#2e8a32'], ['e', 10, 8, 5, 4, '#c8d0d8'], ['e', 22, 7, 5, 4, '#8a96a0'], ['e', 16, 4, 6, 3.5, '#48a840'],
      ['d', 9, 7, '#ffffff'], ['d', 23, 6, '#ffffff'], ['d', 14, 3, '#d8e8d0'],
      ['e', 16, 15, 5, 3, '#7a6a58'],
      ['r', 13, 14, 2, 2, '#201810'], ['r', 18, 14, 2, 2, '#201810'], ['d', 13, 14, '#f8f080'], ['d', 18, 14, '#f8f080'],
    ],
  },
  ombuastion: {
    nombre: 'Ombuastión', tipos: ['PLANTA', 'ACERO'], base: { ps: 100, atk: 100, def: 120, vel: 50 }, captura: 45, exp: 240,
    desc: 'el ombú guardián de hojas de plata y molino en la copa',
    movs: [[1, 'embestida'], [1, 'grunido'], [4, 'yerbazo'], [8, 'bolita'], [12, 'hojarasca'], [16, 'garra_metal'], [20, 'espinas'], [24, 'matecito'], [28, 'semillazo'], [32, 'cabeza_hierro'], [36, 'latigo_alambre'], [44, 'raizon'], [52, 'terremoto']],
    // OMBÚ gigante con forma de guardián: raíces en arco, coraza de hierro remachada, brazos de ramas, copa de hojas de plata y hierro y el MOLINO arriba
    sprite: [
      ['p', [[3, 31], [8, 25], [11, 26], [7, 31]], '#5a4a3a'], ['p', [[10, 31], [12, 25], [14, 25], [14, 31]], '#5a4a3a'],
      ['p', [[18, 31], [18, 25], [20, 25], [22, 31]], '#5a4a3a'], ['p', [[29, 31], [24, 25], [21, 26], [25, 31]], '#5a4a3a'],
      ['e', 16, 22, 10, 7, '#6e5e4c'],
      ['p', [[8, 17], [24, 17], [23, 26], [9, 26]], '#8a96a0'], ['p', [[9, 18], [23, 18], [22, 21], [10, 21]], '#c8d0d8', 'c'],
      ['r', 9, 22, 14, 1, '#606870'],
      ['d', 10, 18, '#404850'], ['d', 22, 18, '#404850'], ['d', 10, 25, '#404850'], ['d', 22, 25, '#404850'], ['d', 16, 24, '#404850'],
      ['p', [[8, 17], [1, 10], [0, 12], [7, 20]], '#5a4a3a'], ['p', [[24, 17], [31, 10], [32, 12], [25, 20]], '#5a4a3a'],
      ['p', [[3, 12], [0, 15], [2, 16]], '#a8b0b8'], ['p', [[29, 12], [32, 15], [30, 16]], '#a8b0b8'],
      ['e', 1, 9, 2.5, 2, '#c8d0d8'], ['e', 31, 9, 2.5, 2, '#c8d0d8'],
      ['e', 16, 11.5, 14, 6.5, '#256f28'], ['e', 7, 11, 6, 4.5, '#c8d0d8'], ['e', 25, 10, 6, 4.5, '#8a96a0'], ['e', 12, 8, 5, 3.5, '#3a9a3a'], ['e', 21, 7.5, 5, 3.5, '#b8c4cc'],
      ['d', 6, 10, '#ffffff'], ['d', 26, 9, '#ffffff'], ['d', 20, 6, '#ffffff'], ['d', 10, 14, '#d8e8d0'],
      ['r', 15.4, 3, 1.4, 5, '#4a525a'],
      ['p', [[16, 3], [10, 0.5], [10.5, 2]], '#e8c060'], ['p', [[16, 3], [22, 5.5], [21.5, 4]], '#e8c060'], ['p', [[16, 3], [17.5, -1], [18.8, 0]], '#e8c060'], ['p', [[16, 3], [14.5, 7], [13.2, 6]], '#e8c060'],
      ['e', 16, 3, 1.4, 1.4, '#303840'],
      ['e', 16, 15, 6, 3, '#6e5e4c'],
      ['r', 12, 14, 2.5, 2, '#201810'], ['r', 18, 14, 2.5, 2, '#201810'], ['d', 12, 14, '#f8c020'], ['d', 18, 14, '#f8c020'],
    ],
  },
});

// ===== Habilidades =====
// Sacadas de la presentación de Felipe (las que no tenían, elegidas parecidas).
// ef = qué hace en la batalla (lo maneja juego.js)
const HABILIDADES = {
  coronaInfinito: { nombre: 'Corona del Infinito', ef: 'corona', desc: 'Cada turno las seis gemas giran: cambia su segundo tipo y le borra las mejoras al rival.' },
  obrero: { nombre: 'Obrero', ef: 'obrero', desc: 'Cada vez que acierta un golpe, le sube el ATAQUE.' },
  rocaSolida: { nombre: 'Roca Sólida', ef: 'filtro', desc: 'Los ataques muy eficaces le hacen menos daño.' },
  filtro: { nombre: 'Filtro', ef: 'filtro', desc: 'Los ataques muy eficaces le hacen menos daño.' },
  cromolente: { nombre: 'Cromolente', ef: 'cromolente', desc: 'Sus ataques poco eficaces pegan el doble.' },
  robustez: { nombre: 'Robustez', ef: 'robustez', desc: 'Con la vida llena, aguanta cualquier golpe con 1 PS.' },
  cuerpoPuro: { nombre: 'Cuerpo Puro', ef: 'cuerpoPuro', desc: 'Nadie le puede bajar el ATAQUE ni la DEFENSA.' },
  espejoMagico: { nombre: 'Espejo Mágico', ef: 'espejo', desc: 'Si el rival le quiere bajar algo, se lo devuelve.' },
  pielTosca: { nombre: 'Piel Tosca', ef: 'contacto', desc: 'El que lo golpea se lastima un poco.' },
  cuerpoLlama: { nombre: 'Cuerpo Llama', ef: 'contacto', desc: 'Quema un poco al que lo golpea.' },
  pielToxica: { nombre: 'Piel Tóxica', ef: 'contacto', desc: 'Su veneno helado lastima al que lo golpea.' },
  cuerpoMaldito: { nombre: 'Cuerpo Maldito', ef: 'contacto', desc: 'El que lo golpea pierde un poco de vida.' },
  gelido: { nombre: 'Gélido', ef: 'regenera', desc: 'Recupera un poco de PS en cada turno.' },
  descansoRegio: { nombre: 'Descanso Regio', ef: 'regenera', desc: 'Tranquilo como un carpincho: recupera PS cada turno.' },
  absorbeFuego: { nombre: 'Absorbe Fuego', ef: 'absorbeFuego', desc: 'Los ataques de Fuego lo curan en vez de lastimarlo.' },
  colector: { nombre: 'Colector', ef: 'colector', desc: 'Los ataques de Agua no lo lastiman y le suben el ATAQUE.' },
  hervor: { nombre: 'Hervor', ef: 'hervor', desc: 'Si le pegan con Fuego o Agua, se vuelve mucho más rápido.' },
  cobardia: { nombre: 'Cobardía', ef: 'cobardia', desc: 'Si le pegan con Bicho, Fantasma o Siniestro, se vuelve más rápido.' },
  mandibulaFuerte: { nombre: 'Mandíbula Fuerte', ef: 'fuerza', desc: 'Sus mordiscos son tremendos: pega más fuerte.' },
  adaptable: { nombre: 'Adaptable', ef: 'adaptable', desc: 'Los ataques de su mismo tipo pegan todavía más.' },
  intimidacion: { nombre: 'Intimidación', ef: 'intimidacion', desc: 'Al entrar asusta al rival y le baja el ATAQUE.' },
  legadoGlaciar: { nombre: 'Legado Glaciar', ef: 'legado', desc: 'Al debilitarse deja un escudo de hielo: el que entra después tiene más DEFENSA.' },
  humidogenesis: { nombre: 'Humidogénesis', ef: 'humedal', desc: 'Al entrar inunda el campo: arma un CAMPO DE HUMEDAL.' },
  alasVentisca: { nombre: 'Alas de Ventisca', ef: 'alas', desc: 'Con la vida llena, sus ataques Volador salen primero.' },
  nadoRapido: { nombre: 'Nado Rápido', ef: 'veloz', desc: 'Al entrar a pelear se vuelve más rápido.' },
  clorofila: { nombre: 'Clorofila', ef: 'veloz', desc: 'Con el sol se apura: al entrar se vuelve más rápido.' },
  pasoLigero: { nombre: 'Paso Ligero', ef: 'veloz', desc: 'Al entrar a pelear se vuelve más rápido.' },
  cortinaNieve: { nombre: 'Cortina Nieve', ef: 'veloz', desc: 'Se escurre entre la nieve: al entrar se vuelve más rápido.' },
  veloEspejismo: { nombre: 'Velo Espejismo', ef: 'veloz', desc: 'Distorsiona la luz: al entrar se vuelve más rápido.' },
  garraAfilada: { nombre: 'Garra Afilada', ef: 'critico', desc: 'Hace golpes críticos mucho más seguido.' },
  ojoNocturno: { nombre: 'Ojo Nocturno', ef: 'critico', desc: 'Ve los puntos débiles: hace más golpes críticos.' },
  caparazon: { nombre: 'Caparazón', ef: 'sinCritico', desc: 'Su caparazón lo protege: no recibe golpes críticos.' },
  ilusion: { nombre: 'Ilusión', ef: 'ilusion', desc: 'Se vuelve transparente: el primer golpe que recibe le hace la mitad.' },
  impulso: { nombre: 'Impulso', ef: 'impulso', desc: 'Se emociona con el fuego: es más rápido en cada turno.' },
  garraDura: { nombre: 'Garra Dura', ef: 'garra', desc: 'Ataca con sus garras enormes: sus ataques pegan un 30% más.' },
  poderSolar: { nombre: 'Poder Solar', ef: 'poderSolar', desc: 'Con sol fuerte sus ataques pegan un 50% más, pero pierde un poco de PS cada turno.' },
  maestroFuego: { nombre: 'Maestro de Fuego', ef: 'maestroFuego', desc: 'Inmune a Planta, Acero, Bicho y Hielo. Lo demás: mitad de daño (muy eficaz: -30%).' },
  sequia: { nombre: 'Sequía', ef: 'sequia', desc: 'Al entrar sale un sol fuerte: los ataques de Fuego, Tierra y Roca pegan más.' },
  crisolMagma: { nombre: 'Crisol de Magma', ef: 'crisol', desc: 'Sus ataques de Fuego y Roca pegan más.' },
  monteBravo: { nombre: 'Monte Bravo', ef: 'apuro', tipo: 'PLANTA', desc: 'Con poca vida, sus ataques de Planta pegan mucho más.' },
  fogonInterior: { nombre: 'Fogón Interior', ef: 'apuro', tipo: 'FUEGO', desc: 'Con poca vida, sus ataques de Fuego pegan mucho más.' },
  correntada: { nombre: 'Correntada', ef: 'apuro', tipo: 'AGUA', desc: 'Con poca vida, sus ataques de Agua pegan mucho más.' },
  competitivo: { nombre: 'Competitivo', ef: 'competitivo', desc: 'Si el rival le baja algo, se enoja y le sube mucho el ATAQUE.' },
  animaGlacial: { nombre: 'Ánima Glacial', ef: 'animaGlacial', desc: 'Con la vida llena recibe la mitad de daño. No le bajan nada y se apura cada turno.' },
  espadaRuinosa: { nombre: 'Espada Ruinosa', ef: 'espadaRuinosa', desc: 'Al entrar muestra su espada: le baja la DEFENSA al rival.' },
  furiaAndina: { nombre: 'Furia Andina', ef: 'furiaAndina', desc: 'Cada vez que debilita a una criatura, le sube el ATAQUE.' },
  filoRecio: { nombre: 'Filo Recio', ef: 'filoRecio', desc: 'Sus ataques de corte (tajos) pegan un 50% más.' },
  justiciero: { nombre: 'Justiciero', ef: 'justiciero', desc: 'Si le pegan con Siniestro, le sube el ATAQUE.' },
  llovizna: { nombre: 'Llovizna', ef: 'llovizna', desc: 'Al entrar se larga a llover: el Agua pega más y el Fuego menos.' },
  vientoAfin: { nombre: 'Viento Afín', ef: 'veloz', desc: 'Llama al viento a su favor: al entrar se vuelve más rápido.' },
  terruno: { nombre: 'Terruño', ef: 'terruno', desc: 'Los ataques de Tierra no lo lastiman: absorbe el barro y se cura.' },
  electromotor: { nombre: 'Electromotor', ef: 'electromotor', desc: 'Los ataques Eléctricos no lo lastiman: lo aceleran.' },
  sobrecarga: { nombre: 'Sobrecarga', ef: 'sobrecarga', desc: 'Sus ataques pegan un 30% más, pero pierde PS cada vez que golpea.' },
  geotermica: { nombre: 'Energía Geotérmica', ef: 'geotermica', desc: 'Si lo debilitan con un golpe, explota y se lleva al rival con él.' },
  cuerpoHumo: { nombre: 'Cuerpo Humo', ef: 'cuerpoPuro', desc: 'Su humo blanco lo protege: nadie le puede bajar nada.' },
  acoso: { nombre: 'Acoso', ef: 'acoso', desc: 'Al entrar persigue al rival y le baja la VELOCIDAD.' },
  sigiloSombrio: { nombre: 'Sigilo Sombrío', ef: 'veloz', desc: 'Se mueve con el viento: al entrar se vuelve más rápido.' },
  colectorAlmas: { nombre: 'Colector de Almas', ef: 'colectorAlmas', desc: 'Al golpear, le roba energía al rival y recupera PS.' },
  hidratacion: { nombre: 'Hidratación', ef: 'regenera', desc: 'Se baña en los charcos: recupera un poco de PS cada turno.' },
  intangible: { nombre: 'Intangible', ef: 'intangible', desc: 'Flota apenas: los ataques de Tierra no lo tocan.' },
  mendicidad: { nombre: 'Mendicidad', ef: 'nevada', desc: 'Al entrar desata una tormenta de nieve: los ataques de Hielo pegan más.' },
  pielHelada: { nombre: 'Piel Helada', ef: 'pielHelada', desc: 'Sus ataques de Hielo pegan más y los golpes le hacen menos daño.' },
  marLlamas: { nombre: 'Mar Llamas', ef: 'apuro', tipo: 'FUEGO', desc: 'Con poca vida, sus ataques de Fuego pegan mucho más.' },
  punoFerreo: { nombre: 'Puño Férreo', ef: 'punoFerreo', desc: 'Sus puñetazos y ganchos pegan un 30% más.' },
  audaz: { nombre: 'Audaz', ef: 'audaz', desc: 'Sus ataques Normal y Lucha también le pegan a los Fantasma.' },
  gula: { nombre: 'Gula', ef: 'regenera', desc: 'Lame piedras llenas de minerales: recupera un poco de PS cada turno.' },
  ignifugo: { nombre: 'Ignífugo', ef: 'ignifugo', desc: 'Su panza aguanta el calor: los ataques de Fuego le hacen la mitad.' },
  cabezaRoca: { nombre: 'Cabeza Roca', ef: 'cabezaRoca', desc: 'Nunca se lastima al golpear y sus ataques de Roca pegan un 20% más.' },
  cortante: { nombre: 'Cortante', ef: 'filoRecio', desc: 'Sus ataques de corte (tajos y látigos) pegan un 50% más.' },
  impasible: { nombre: 'Impasible', ef: 'impasible', desc: 'Nada lo asusta: si le pegan un golpe muy eficaz, se vuelve más rápido.' },
  aceroTemplado: { nombre: 'Acero Templado', ef: 'templado', desc: 'Sus ataques de Acero pegan un 50% más.' },
  maldicionLunar: { nombre: 'Maldición Lunar', ef: 'maldicion', desc: 'Sus mordiscos le devuelven la mitad del daño que hacen como PS.' },
};
const HAB_ESPECIE = {
  cuisito: 'monteBravo', cuison: 'monteBravo', zorrito: 'fogonInterior', zorrazo: 'fogonInterior',
  carpinchu: 'descansoRegio', carpinchon: 'descansoRegio', terito: 'intimidacion', peludin: 'caparazon',
  vizcachita: 'pasoLigero', hornerito: 'obrero', arquineo: 'obrero', arquitemplillo: 'obrero',
  ramoa: 'monteBravo', lianaco: 'monteBravo', carayarbore: 'monteBravo',
  // Con varias: [normal 1, normal 2] y 'o' = oculta
  flamartija: { n: ['fogonInterior', 'sequia'], o: 'impulso' },
  dracobrasa: { n: ['fogonInterior', 'sequia'], o: 'impulso' },
  ignidraxx: { n: ['garraDura', 'poderSolar'], o: 'maestroFuego' }, // elegidas por Felipe
  // Habilidad oculta de la familia de Ajolodo (idea de Felipe, 24/11/2026)
  ajolodo: { n: ['correntada'], o: 'toqueToxico' }, branquiotox: { n: ['correntada'], o: 'toqueToxico' }, iberaxolot: { n: ['correntada'], o: 'toxicoAbsorbente' },
  piquibrote: 'clorofila', piquibrasa: 'clorofila', piquillonco: 'clorofila',
  chispuna: 'absorbeFuego', volcarin: 'crisolMagma', andragon: 'impulso',
  yacarelito: 'mandibulaFuerte', yacarextro: 'mandibulaFuerte', iberadraco: 'mandibulaFuerte',
  junquito: 'nadoRapido', totorarca: 'humidogenesis', ceibito: 'cuerpoPuro', anahisa: 'filtro',
  larvin: 'adaptable', mosquillon: 'obrero', peluchin: 'pielTosca', capullon: 'pielTosca', polillaca: 'cromolente',
  piedrin: 'robustez', micalonco: 'espejoMagico', geodin: 'robustez', wandacoloso: 'obrero',
  cardito: 'clorofila', rodcardo: 'colector',
  farolito: 'cuerpoLlama', candilejo: 'cuerpoLlama', animaura: 'cuerpoLlama',
  lechucita: 'ojoNocturno', lechuzonte: 'ojoNocturno', condorito: 'garraAfilada',
  pinguinoide: 'gelido', vientuino: 'gelido', glaciperador: 'alasVentisca',
  glaciolito: 'robustez', morenacoloso: 'legadoGlaciar',
  nevuki: 'cortinaNieve', nevulon: 'cortinaNieve', nevukhan: 'cortinaNieve',
  espejito: 'espejoMagico', espejon: 'espejoMagico', espejonte: 'espejoMagico',
  faeve: 'veloEspejismo', mythfae: 'veloEspejismo', mimetit: 'ilusion', espectradraco: 'ilusion',
  rocori: 'rocaSolida', rocamonte: 'rocaSolida', rocantour: 'rocaSolida',
  garkol: 'cuerpoMaldito', gargorrupt: 'cuerpoMaldito',
  venomin: 'pielToxica', glacivenom: 'pielToxica', glacivenom_supremo: 'pielToxica',
  pumita: 'intimidacion', pumentor: 'intimidacion',
  howlup: { n: ['intimidacion', 'cuerpoMaldito'], o: 'maldicionLunar' }, phantolycan: { n: ['intimidacion', 'cuerpoMaldito'], o: 'maldicionLunar' },
  sparknight: { n: ['intimidacion', 'ojoNocturno'] }, umbratail: { n: ['intimidacion', 'ojoNocturno'] },
  motorb: { n: ['electromotor', 'cuerpoLlama'], o: 'sobrecarga' }, dynacore: { n: ['electromotor', 'cuerpoLlama'], o: 'sobrecarga' },
  turborush: { n: ['electromotor', 'cuerpoLlama'], o: 'sobrecarga' },
  calderito: { n: ['robustez', 'cuerpoHumo'], o: 'absorbeFuego' }, submaringer: { n: ['llovizna', 'cuerpoHumo'], o: 'geotermica' },
  laninger: { n: ['rocaSolida', 'cuerpoHumo'], o: 'geotermica' },
  zorzaliente: { n: ['impulso'], o: 'corrienteTermica' }, // de la ficha de Felipe (diapositiva 26)
  celestin: { n: ['colector', 'hidratacion'], o: 'llovizna' }, cobijoso: { n: ['acoso', 'sigiloSombrio'], o: 'colectorAlmas' },
  yaguaraba: { n: ['cuerpoMaldito', 'intangible'], o: 'colectorAlmas' }, // oculta elegida por Claude (25/11)
  glaciorka: { n: ['mendicidad', 'nadoRapido'], o: 'pielHelada' },
  braspuma: { n: ['marLlamas', 'punoFerreo'], o: 'audaz' },
  carpibarro: { n: ['descansoRegio', 'caparazon'], o: 'terruno' }, glyptopampa: { n: ['descansoRegio', 'caparazon'], o: 'terruno' },
  azularza: { n: ['nadoRapido', 'vientoAfin'], o: 'llovizna' },
  escarchin: { n: ['cortinaNieve', 'cuerpoPuro'], o: 'animaGlacial' }, glaciar: { n: ['cuerpoPuro', 'competitivo'], o: 'animaGlacial' },
  andespectro: { n: ['espadaRuinosa', 'competitivo'], o: 'furiaAndina' }, umbracor: { n: ['intimidacion', 'filoRecio'], o: 'justiciero' },
  // Región 8: las de Pebbleby, Ironboulder y la línea de Filodrac son de Felipe; las de Dracotox y Patagón, elegidas por Claude (Felipe las puede cambiar)
  pebbleby: { n: ['gula', 'robustez'], o: 'ignifugo' }, ironboulder: { n: ['cabezaRoca', 'robustez'], o: 'crisolMagma' },
  filodrac: { n: ['cuerpoPuro', 'garraDura'], o: 'espejoMagico' }, espadonix: { n: ['cortante', 'garraDura'], o: 'espejoMagico' },
  latigacer: { n: ['cortante', 'impasible'], o: 'aceroTemplado' },
  dracotox: { n: ['pielToxica', 'intimidacion'] }, noxidragon: { n: ['pielToxica', 'intimidacion'] },
  patagon: { n: ['intimidacion', 'garraAfilada'], o: 'furiaAndina' }, estepasaurio: { n: ['intimidacion', 'garraAfilada'], o: 'furiaAndina' },
  pampadon: { n: ['intimidacion', 'garraAfilada'], o: 'furiaAndina' },
  regiohm: 'coronaInfinito',
  duskfae: { n: ['veloEspejismo', 'cuerpoMaldito'] }, wraithfae: { n: ['cuerpoMaldito', 'veloEspejismo'] },
};
Object.assign(HABILIDADES, {
  curaNatural: { nombre: 'Cura Natural', ef: 'curaNatural', desc: 'Sus hojas lo curan: nunca queda envenenado.' },
  puntaAcero: { nombre: 'Punta Acero', ef: 'templado', desc: 'Sus ataques de tipo Acero pegan ×1,5.' },
  antibalas: { nombre: 'Antibalas', ef: 'antibalas', desc: 'No le hacen nada las bolas, bombas, semillas, piedras ni burbujas.' },
  toqueToxico: { nombre: 'Toque Tóxico', ef: 'toqueToxico', desc: 'Cuando pega, a veces envenena al rival: pierde vida cada turno.' },
  toxicoAbsorbente: { nombre: 'Tóxico Absorbente', ef: 'toxicoAbsorbente', desc: 'Envenena al pegar, nada le baja las estadísticas y neutraliza lo Eléctrico.' },
  capaGlaciar: { nombre: 'Capa Glaciar', ef: 'capaGlaciar', desc: 'Su hielo milenario lo protege: sin golpes críticos y Fuego y Planta le hacen la mitad.' },
});
Object.assign(HAB_ESPECIE, {
  metasaurio: { n: ['garraDura', 'aceroTemplado'], o: 'furiaAndina' }, ferradon: { n: ['aceroTemplado', 'garraDura'], o: 'furiaAndina' },
  litodon: { n: ['robustez', 'rocaSolida'], o: 'cabezaRoca' }, andidon: { n: ['rocaSolida', 'robustez'], o: 'cabezaRoca' },
  lumisprite: { n: ['cuerpoPuro', 'espejoMagico'], o: 'veloEspejismo' },
  sparkind: { n: ['absorbeFuego', 'pielTosca'], o: 'impulso' }, pyrodrake: { n: ['cuerpoLlama', 'garraDura'], o: 'impulso' },
  sparklizar: { n: ['cuerpoHumo', 'pasoLigero'] }, zipplecomb: { n: ['pielToxica', 'cuerpoHumo'], o: 'adaptable' },
  spikick: { n: ['garraAfilada', 'pasoLigero'] }, mortiswift: { n: ['garraAfilada', 'ojoNocturno'], o: 'pielToxica' },
  staticub: { n: ['electromotor', 'pielTosca'] }, voltdrake: { n: ['electromotor', 'sobrecarga'], o: 'sobrecarga' },
  stinglet: { n: ['pasoLigero', 'nadoRapido'] }, aquastinger: { n: ['pasoLigero', 'nadoRapido'], o: 'garraAfilada' },
  boilpole: { n: ['hidratacion', 'colector'], o: 'hervor' }, geyserdrake: { n: ['hidratacion', 'colector'], o: 'hervor' },
  grindslow: { n: ['mandibulaFuerte', 'terruno'] }, sibilantor: { n: ['mandibulaFuerte', 'terruno'], o: 'furiaAndina' },
  frostail: { n: ['gelido', 'ojoNocturno'] }, blizzwraith: { n: ['cortinaNieve', 'gelido'], o: 'pielHelada' },
  strykit: { n: ['pielTosca', 'cromolente'], o: 'pielToxica' }, strykros: { n: ['pielTosca', 'cromolente'], o: 'pielToxica' },
  nahuelito: 'capaGlaciar',
  ciberco: { n: ['robustez', 'cuerpoPuro'], o: 'hervor' }, androideno: { n: ['obrero', 'electromotor'], o: 'competitivo' },
  flambrik: { n: ['cuerpoLlama', 'veloEspejismo'] }, flambrill: { n: ['cuerpoLlama', 'veloEspejismo'], o: 'competitivo' },
  pyrefae: { n: ['veloEspejismo', 'absorbeFuego'] }, coralfae: { n: ['veloEspejismo', 'hidratacion'] },
  sylvafae: { n: ['veloEspejismo', 'clorofila'] }, spritefae: { n: ['veloEspejismo', 'cromolente'] },
  grandfae: { n: ['veloEspejismo', 'filtro'], o: 'competitivo' },
});
Object.assign(HAB_ESPECIE, {
  regimento: { n: ['filtro', 'espejoMagico'] },
  regianima: { n: ['colectorAlmas', 'veloEspejismo'] },
  regipulso: { n: ['garraDura', 'punoFerreo'] },
  regifracto: { n: ['ilusion', 'intimidacion'] },
  regiorbita: { n: ['electromotor', 'vientoAfin'] },
  regicrono: { n: ['impasible', 'cuerpoPuro'] },
});
Object.assign(HAB_ESPECIE, {
  ombroto: { n: ['curaNatural'], o: 'puntaAcero' }, pampombu: { n: ['curaNatural'], o: 'puntaAcero' }, ombuastion: { n: ['antibalas'], o: 'adaptable' },
});
for (const id in ESPECIES) {
  const h = HAB_ESPECIE[id] || 'pasoLigero';
  ESPECIES[id].habs = typeof h === 'string' ? [h] : h.n;
  ESPECIES[id].habOculta = typeof h === 'string' ? null : h.o || null;
}
// Cada criatura guarda qué habilidad le tocó (habSlot: 0, 1 u 'o' = oculta); al evolucionar conserva el lugar
function habClave(m) {
  if (m.habForzada) return m.habForzada;
  const e = ESPECIES[m.id];
  if (m.habSlot === 'o' && e.habOculta) return e.habOculta;
  return e.habs[m.habSlot] || e.habs[0];
}
// habDe(m): la habilidad principal, y en .efs los efectos de TODAS las que tiene activas
// (con DOBLE HABILIDAD, m.hab2 es la segunda). Las batallas preguntan con tieneEf(h, 'efecto').
function habDe(m) {
  const k1 = habClave(m), k2 = m.hab2 && HABILIDADES[m.hab2] && m.hab2 !== k1 ? m.hab2 : null;
  const fija = ESPECIES[m.id].habFija; // Amulétron: Ensamblaje Táctico, además de la de su forma
  const claves = [k1, ...(fija ? [fija] : []), ...(k2 ? [k2] : [])];
  return Object.assign({}, HABILIDADES[k1], { claves, efs: claves.map(k => HABILIDADES[k].ef), m });
}
function tieneEf(h, e) {
  const i = h.efs ? h.efs.indexOf(e) : (h.ef === e ? 0 : -1);
  if (i < 0) return false;
  if (h.m && h.claves) h.m._anuncio = HABILIDADES[h.claves[i]].nombre; // para decir cuál de las dos se activó
  return true;
}
function esHabOculta(m) { return !m.habForzada && m.habSlot === 'o' && !!ESPECIES[m.id].habOculta; }
function sortearHab(id) {
  const e = ESPECIES[id];
  if (e.habOculta && Math.random() < 0.1) return 'o';
  return Math.floor(Math.random() * e.habs.length);
}

// ===== LA LIGA CRIOLLA: criaturas de los ALTOS MANDOS (diseño de Felipe, diapositivas 44-113, 26/11/2026) =====
// Nombres, tipos, habilidades y "para qué alto mando" son de Felipe. Dibujos, niveles exactos,
// estadísticas que faltaban y movimientos: elegidos por Claude a partir de sus descripciones.
Object.assign(MOVS, {
  martillo_forja: { nombre: 'Martillo Forja', tipo: 'ACERO', pot: 130, prec: 90, pp: 5 },
  palma_corrosiva: { nombre: 'Palma Corrosiva', tipo: 'VENENO', pot: 90, prec: 100, pp: 10, punio: true },
  impacto_sismico: { nombre: 'Impacto Sísmico', tipo: 'ROCA', pot: 100, prec: 95, pp: 10 },
  puno_mas_alla: { nombre: 'Puño del Más Allá', tipo: 'FANTASMA', pot: 95, prec: 100, pp: 10, punio: true },
  embate_raices: { nombre: 'Embate de Raíces', tipo: 'PLANTA', pot: 95, prec: 100, pp: 10 },
  golpe_karate: { nombre: 'Golpe Kárate', tipo: 'LUCHA', pot: 65, prec: 100, pp: 25, punio: true, critAlto: true },
  zarpazo: { nombre: 'Zarpazo', tipo: 'LUCHA', pot: 75, prec: 100, pp: 20, corta: true },
  espada_santa: { nombre: 'Espada Santa', tipo: 'LUCHA', pot: 90, prec: 100, pp: 15, corta: true },
  patada_voltio: { nombre: 'Patada Voltio', tipo: 'ELECTRICO', pot: 80, prec: 95, pp: 15 },
  puno_voltio: { nombre: 'Puño Voltio', tipo: 'ELECTRICO', pot: 75, prec: 100, pp: 15, punio: true },
  descarga_duna: { nombre: 'Descarga de Duna', tipo: 'ELECTRICO', pot: 90, prec: 100, pp: 10 },
  tajo_umbrio: { nombre: 'Tajo Umbrío', tipo: 'SINIESTRO', pot: 70, prec: 100, pp: 15, corta: true, critAlto: true },
  taladro: { nombre: 'Taladro', tipo: 'TIERRA', pot: 80, prec: 95, pp: 20 },
  ala_acero: { nombre: 'Ala de Acero', tipo: 'ACERO', pot: 70, prec: 95, pp: 25 },
  hidropulso: { nombre: 'Hidropulso', tipo: 'AGUA', pot: 60, prec: 100, pp: 20 },
  pinza_hidraulica: { nombre: 'Pinza Hidráulica', tipo: 'AGUA', pot: 95, prec: 95, pp: 10, corta: true },
  carantona: { nombre: 'Carantoña', tipo: 'HADA', pot: 90, prec: 90, pp: 10 },
  destello_cuarzo: { nombre: 'Destello de Cuarzo', tipo: 'HADA', pot: 80, prec: 100, pp: 15 },
  colmillo_hielo: { nombre: 'Colmillo Hielo', tipo: 'HIELO', pot: 65, prec: 95, pp: 15 },
});
Object.assign(HABILIDADES, {
  agallas: { nombre: 'Agallas', ef: 'garra', desc: 'Pelea con todas sus ganas: sus ataques pegan un 30% más.' },
  fuerzaBruta: { nombre: 'Fuerza Bruta', ef: 'garra', desc: 'Pega con toda su fuerza: sus ataques pegan un 30% más.' },
  templeAcero: { nombre: 'Temple de Acero', ef: 'ignifugo', desc: 'Su acero templado aguanta el calor: el Fuego le hace la mitad.' },
  muroFerreo: { nombre: 'Muro Férreo', ef: 'filtro', desc: 'Los ataques muy eficaces le hacen menos daño.' },
  estatica: { nombre: 'Electricidad Estática', ef: 'contacto', desc: 'El que lo golpea se electrocuta un poco.' },
  punoVoltio: { nombre: 'Puño Voltio', ef: 'punoFerreo', desc: 'Sus puñetazos cargados de rayos pegan un 30% más.' },
  allanamiento: { nombre: 'Allanamiento', ef: 'critico', desc: 'Se mete por cualquier hueco: hace más golpes críticos.' },
  vistaLince: { nombre: 'Vista Lince', ef: 'critico', desc: 'Ve los puntos débiles: hace más golpes críticos.' },
  focoInterno: { nombre: 'Foco Interno', ef: 'impasible', desc: 'Nada lo distrae: si le pegan un golpe muy eficaz, se vuelve más rápido.' },
  tecnico: { nombre: 'Técnico', ef: 'garra', desc: 'Conoce todas las técnicas: sus ataques pegan un 30% más.' },
  pielSeca: { nombre: 'Piel Seca', ef: 'regenera', desc: 'Su piel húmeda lo cura: recupera un poco de PS cada turno.' },
  inmunidad: { nombre: 'Inmunidad', ef: 'curaNatural', desc: 'Nunca queda envenenado.' },
  corrosion: { nombre: 'Corrosión', ef: 'toqueToxico', desc: 'Su ácido envenena hasta el metal: a veces envenena al pegar.' },
  maestroToxico: { nombre: 'Maestro Tóxico', ef: 'toqueToxico', desc: 'Domina los puntos de presión venenosos: cuando pega, a veces envenena.' },
  armaduraRunica: { nombre: 'Armadura Rúnica', ef: 'filtro', desc: 'Sus runas lo protegen: los ataques muy eficaces le hacen menos daño.' },
  levitacion: { nombre: 'Levitación', ef: 'intangible', desc: 'Flota: los ataques de Tierra no lo tocan.' },
  espirituIndomable: { nombre: 'Espíritu Indomable', ef: 'impasible', desc: 'Nunca se rinde: si le pegan un golpe muy eficaz, se vuelve más rápido.' },
  impetuArena: { nombre: 'Ímpetu Arena', ef: 'veloz', desc: 'Corre por la arena: al entrar se vuelve más rápido.' },
  poderArena: { nombre: 'Poder Arena', ef: 'garra', desc: 'La arena lo hace fuerte: sus ataques pegan un 30% más.' },
  rompemoldes: { nombre: 'Rompemoldes', ef: 'cromolente', desc: 'Rompe cualquier defensa: sus ataques poco eficaces pegan el doble.' },
  sacapecho: { nombre: 'Sacapecho', ef: 'cuerpoPuro', desc: 'Saca pecho: nadie le puede bajar el ATAQUE ni la DEFENSA.' },
  armaduraBatalla: { nombre: 'Armadura Batalla', ef: 'sinCritico', desc: 'Su armadura lo protege: no recibe golpes críticos.' },
  armaduraFragil: { nombre: 'Armadura Frágil', ef: 'robustez', desc: 'Con la vida llena, aguanta cualquier golpe con 1 PS.' },
  muroMagico: { nombre: 'Muro Mágico', ef: 'cuerpoPuro', desc: 'Un muro mágico lo cuida: nadie le puede bajar nada.' },
  quitanieves: { nombre: 'Quitanieves', ef: 'veloz', desc: 'Corre sobre la nieve: al entrar se vuelve más rápido.' },
  mantoNiveo: { nombre: 'Manto Níveo', ef: 'ilusion', desc: 'Se esconde en la nieve: el primer golpe que recibe le hace la mitad.' },
  veloArena: { nombre: 'Velo Arena', ef: 'veloz', desc: 'Se tapa con arena: al entrar se vuelve más rápido.' },
  prismaTelurico: { nombre: 'Prisma Telúrico', ef: 'filtro', desc: 'Sus cristales absorben los golpes: los muy eficaces le hacen menos daño.' },
  regeneracion: { nombre: 'Regeneración', ef: 'regenera', desc: 'Se regenera: recupera un poco de PS cada turno.' },
  granEncanto: { nombre: 'Gran Encanto', ef: 'intimidacion', desc: 'Al entrar encanta al rival y le baja el ATAQUE.' },
  absorbeAgua: { nombre: 'Absorbe Agua', ef: 'absorbeAgua', desc: 'Los ataques de Agua no lo lastiman: se los toma y se cura.' },
  espesura: { nombre: 'Espesura', ef: 'apuro', tipo: 'PLANTA', desc: 'Con poca vida, sus ataques de Planta pegan mucho más.' },
  raicesProfundas: { nombre: 'Raíces Profundas', ef: 'regenera', desc: 'Sus raíces chupan agua de la tierra: recupera PS cada turno.' },
  tormentaEstatica: { nombre: 'Tormenta Estática', ef: 'adaptable', desc: 'Trae una tormenta de arena eléctrica: los ataques de su tipo pegan todavía más.' },
  megadisparador: { nombre: 'Megadisparador', ef: 'adaptable', desc: 'Dispara ondas de agua: los ataques de su tipo pegan todavía más.' },
});

// --- Dibujos: cada familia se dibuja una vez en grande y se achica para las etapas chicas ---
// esc(k, prims): achica el dibujo hacia el piso (16, 31). Las etapas usan k = 0.66 / 0.84 / 1.
function escDib(k, prims) {
  if (k === 1) return prims;
  const X = x => 16 + (x - 16) * k, Y = y => 31 - (31 - y) * k;
  return prims.map(p => {
    if (p[0] === 'e') return ['e', X(p[1]), Y(p[2]), p[3] * k, p[4] * k, p[5], p[6]];
    if (p[0] === 'r') return ['r', X(p[1]), Y(p[2]), Math.max(1, p[3] * k), Math.max(1, p[4] * k), p[5], p[6]];
    if (p[0] === 'p') return ['p', p[1].map(([a, b]) => [X(a), Y(b)]), p[2], p[3]];
    return ['d', Math.round(X(p[1])), Math.round(Y(p[2])), p[3], p[4]];
  });
}
const ESC_ET = [0.66, 0.84, 1];
function tonoL(h, f) {
  const n = parseInt(h.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f))));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}
const siL = (c, a) => (c ? a : []);
const OJOL = (x, y, c) => [['r', x, y, 2, 2, c || '#201818'], ['d', x, y, '#ffffff']];

const DIB_LIGA = {
  // FORJADRAKO: dragón-reptil herrero, armadura de acero con vetas al rojo y la cola-martillo
  forja: s => {
    const piel = ['#e0603a', '#c8583a', '#a04030'][s], met = ['#e0603a', '#8a929c', '#4a4e58'][s], veta = '#ff6a20';
    return [
      ['p', [[20, 25], [29, 27], [29, 29], [19, 29]], piel],
      ...siL(s > 0, [['r', 25, 19, 6, 10, met], ['r', 26, 20, 4, 2, '#c8d0d8', 'c'], ...siL(s > 1, [['r', 25, 24, 6, 1, veta]])]),
      ['r', 11, 24, 4, 6, piel], ['r', 18, 24, 4, 6, piel], ['r', 10, 29, 6, 2, '#503028'], ['r', 17, 29, 6, 2, '#503028'],
      ['e', 16, 19, 7, 8, piel], ['e', 14, 21, 4, 5, '#f0c070', 'c'],
      ...siL(s > 0, [['p', [[10, 14], [22, 14], [21, 24], [11, 24]], met], ['r', 11, 15, 10, 1, tonoL(met, 1.3), 'c']]),
      ...siL(s > 1, [['r', 15, 16, 1, 7, veta], ['r', 12, 19, 8, 1, veta], ['r', 18, 21, 1, 3, veta]]),
      ['e', 9, 19, 2.5, 4, piel], ['e', 8, 23, 3, 2.5, s > 0 ? met : '#503028'],
      ['e', 11, 10, 6, 5, piel], ['e', 6, 12, 3.5, 2.5, piel], ['r', 4, 12, 4, 1, '#502020'],
      ...siL(s > 0, [['p', [[13, 6], [18, 0], [16, 7]], met], ['p', [[7, 7], [16, 5], [17, 9], [7, 9]], met, 'c']]),
      ...siL(s === 0, [['e', 22, 12, 1.5, 2, '#ffd040', 's'], ['d', 24, 9, '#ffa030']]),
      ...OJOL(9, 9, s > 1 ? '#ff3010' : null),
    ];
  },
  // VOLTIBRAZO: luchador azul eléctrico con pico, marcas amarillas como circuitos, vendas y arco de antenas
  rayo: s => {
    const piel = ['#f0d030', '#4a7ae0', '#2a5ad0'][s], marca = '#ffe040', venda = '#f4f4f0';
    if (s === 0) return [
      ['p', [[22, 22], [30, 18], [28, 24]], '#d8b020'],
      ['r', 13, 26, 2, 5, '#c89020'], ['r', 18, 26, 2, 5, '#c89020'],
      ['e', 16, 21, 7, 6, piel], ['e', 15, 23, 4, 3, '#fff4b0', 'c'],
      ['e', 13, 13, 6, 5, piel], ['p', [[8, 13], [3, 15], [8, 16]], '#e08a20'],
      ['p', [[14, 9], [18, 2], [17, 9]], '#3a3a3a'], ['p', [[11, 9], [10, 3], [13, 8]], '#3a3a3a'],
      ['e', 9, 21, 2.5, 2, venda], ['e', 23, 21, 2.5, 2, venda],
      ...OJOL(10, 12),
    ];
    return [
      ...siL(s > 1, [['p', [[20, 4], [26, 0], [31, 6], [29, 14], [27, 13], [28, 7], [25, 4], [21, 7]], marca]]),
      ['p', [[12, 22], [10, 31], [14, 31], [15, 24]], piel], ['p', [[19, 22], [22, 31], [18, 31], [17, 24]], piel],
      ['r', 10, 27, 5, 2, venda], ['r', 18, 27, 5, 2, venda],
      ['p', [[11, 12], [21, 12], [19, 24], [13, 24]], piel], ['r', 13, 14, 6, 1, marca], ['r', 16, 15, 1, 7, marca], ['r', 13, 19, 3, 1, marca],
      ['p', [[11, 13], [4, 17], [5, 19], [12, 16]], piel], ['e', 4, 18, 3, 2.5, venda],
      ['p', [[21, 13], [26, 18], [24, 19], [20, 16]], piel], ['e', 25, 19, 2.5, 2.5, venda],
      ['e', 15, 8, 5, 4.5, piel], ['p', [[11, 8], [5, 10], [11, 11]], '#ffb020'],
      ['p', [[16, 5], [22, 1], [20, 6]], marca], ['r', 12, 6, 6, 1, venda],
      ...OJOL(12, 7),
    ];
  },
  // SOMBRAKOR: búho-ninja de las sombras con garras y bufanda roja
  sombra: s => {
    const pl = ['#4a3a5a', '#3a2a4a', '#2a1a38'][s], pecho = '#8a7898';
    if (s === 0) return [
      ['r', 13, 27, 2, 4, '#c8a040'], ['r', 17, 27, 2, 4, '#c8a040'],
      ['e', 16, 21, 8, 7, pl], ['e', 15, 23, 4, 4, pecho, 'c'],
      ['p', [[9, 15], [10, 9], [13, 14]], pl], ['p', [[23, 15], [22, 9], [19, 14]], pl],
      ['e', 12, 18, 2.5, 2.5, '#f8d040'], ['e', 19, 18, 2.5, 2.5, '#f8d040'], ['r', 12, 18, 1, 1, '#000'], ['r', 19, 18, 1, 1, '#000'],
      ['p', [[15, 20], [17, 20], [16, 23]], '#e0a030'],
    ];
    return [
      ['p', [[11, 23], [9, 31], [13, 31], [14, 25]], pl], ['p', [[20, 23], [23, 31], [19, 31], [18, 25]], pl],
      ['p', [[9, 31], [7, 31], [9, 29]], '#e8e0c8'], ['p', [[23, 31], [25, 31], [23, 29]], '#e8e0c8'],
      ['p', [[22, 12], [30, 18], [28, 26], [21, 22]], tonoL(pl, 0.8)],
      ['e', 16, 18, 7, 8, pl], ['e', 15, 20, 4, 5, pecho, 'c'],
      ['p', [[10, 16], [4, 21], [6, 22], [11, 19]], pl], ['p', [[4, 21], [1, 24], [3, 21]], '#e8e0c8'], ['p', [[5, 22], [3, 26], [5, 23]], '#e8e0c8'],
      ...siL(s > 1, [['p', [[10, 11], [22, 11], [22, 14], [10, 14]], '#c02828'], ['p', [[21, 12], [29, 9], [28, 12], [22, 14]], '#c02828']]),
      ['e', 15, 7, 6, 5, pl], ['p', [[10, 4], [11, -1], [13, 3]], pl], ['p', [[20, 4], [20, -1], [17, 3]], pl],
      ['r', 9, 6, 12, 2, '#181020'], ['r', 11, 6, 2, 2, '#ff3030'], ['r', 16, 6, 2, 2, '#ff3030'],
      ['p', [[14, 8], [16, 8], [15, 11]], '#e0a030'],
    ];
  },
  // VENENOKHAN: maestro de kung fu índigo con placas moradas y trenza con aguijón
  toxi: s => {
    const piel = ['#9a50c0', '#6a4ab0', '#3a3a9a'][s], placa = '#8a2aa8', vapor = '#c890f0';
    if (s === 0) return [
      ['e', 16, 26, 10, 5, piel], ['e', 15, 27, 6, 3, '#d8a8f0', 'c'],
      ['e', 9, 25, 3, 4, piel], ['e', 23, 25, 3, 4, piel],
      ['e', 13, 18, 6, 5, piel], ['e', 22, 20, 3, 3, '#c040e0'], ['e', 22, 20, 1.5, 1.5, '#f0a0ff', 's'],
      ...OJOL(10, 16), ...OJOL(15, 16), ['r', 10, 21, 5, 1, '#401860'],
    ];
    return [
      ['p', [[20, 7], [27, 10], [29, 18], [27, 23], [26, 18], [24, 11]], '#2a2050'], ['p', [[27, 23], [30, 27], [25, 26]], '#e040c0'],
      ['p', [[12, 22], [9, 31], [14, 31], [15, 24]], piel], ['p', [[19, 22], [23, 31], [18, 31], [17, 24]], piel],
      ['r', 11, 21, 10, 3, '#2a1a40'],
      ['p', [[10, 11], [22, 11], [20, 22], [12, 22]], piel], ['e', 16, 15, 4, 3, tonoL(piel, 1.25), 'c'],
      ['e', 10, 12, 3, 2.5, placa], ['e', 22, 12, 3, 2.5, placa],
      ['p', [[10, 13], [4, 15], [4, 18], [11, 16]], piel], ['e', 3, 16, 2.5, 2.5, tonoL(piel, 0.8)],
      ['p', [[22, 13], [26, 9], [27, 11], [22, 16]], piel], ['e', 27, 9, 2.5, 2.5, tonoL(piel, 0.8)],
      ...siL(s > 1, [['e', 2, 13, 2, 1.5, vapor, 's'], ['e', 28, 6, 2, 1.5, vapor, 's'], ['d', 1, 11, vapor], ['d', 29, 4, vapor]]),
      ['e', 15, 7, 5, 4.5, piel], ['r', 10, 4, 10, 2, '#2a2050'],
      ...OJOL(11, 7, '#f0e040'), ...OJOL(16, 7, '#f0e040'),
    ];
  },
  // GOLEMARÁN: coloso del templo, losas de basalto flotando alrededor de un núcleo dorado y runas
  roca: s => {
    const pi = ['#a09888', '#7a7268', '#3a3a44'][s], runa = '#f8c840';
    if (s === 0) return [
      ['e', 16, 24, 10, 7, pi], ['e', 13, 21, 5, 3, tonoL(pi, 1.2), 'c'], ['e', 21, 27, 3, 2, tonoL(pi, 0.8), 'c'],
      ...OJOL(11, 22), ...OJOL(17, 22), ['r', 12, 26, 5, 1, '#403830'],
      ['e', 9, 28, 3, 3, pi], ['e', 23, 28, 3, 3, pi],
    ];
    return [
      ['r', 9, 24, 6, 7, pi], ['r', 18, 24, 6, 7, pi],
      ['r', 8, 11, 16, 13, pi], ['r', 9, 12, 14, 2, tonoL(pi, 1.3), 'c'],
      ...siL(s > 1, [['e', 16, 17, 3, 3, runa], ['e', 16, 17, 1.5, 1.5, '#fff8c0', 's'], ['r', 10, 22, 12, 2, '#5a4a30'], ['r', 11, 22, 10, 1, runa]]),
      ...siL(s === 1, [['r', 11, 15, 10, 1, '#5a5048'], ['r', 15, 15, 1, 8, '#5a5048']]),
      ['r', 2, 12, 5, 10, pi], ['r', 1, 21, 7, 5, tonoL(pi, 0.85)],
      ['r', 25, 12, 5, 10, pi], ['r', 24, 21, 7, 5, tonoL(pi, 0.85)],
      ...siL(s > 1, [['r', 3, 15, 3, 1, runa], ['r', 26, 15, 3, 1, runa], ['p', [[8, 11], [5, 6], [11, 8]], pi], ['p', [[24, 11], [27, 6], [21, 8]], pi]]),
      ['r', 11, 3, 10, 8, pi], ['r', 12, 6, 8, 2, '#181820'], ['r', 13, 6, 2, 2, s > 1 ? runa : '#80c0ff'], ['r', 17, 6, 2, 2, s > 1 ? runa : '#80c0ff'],
      ...siL(s > 1, [['p', [[11, 3], [16, 0], [21, 3]], tonoL(pi, 1.3)]]),
    ];
  },
  // ONIMUSHA: shogun espectral, armadura negra con dorado y morado, llamas azules y casco con cuernos
  espiritu: s => {
    const llama = ['#70b0ff', '#5090f0', '#4070e0'][s], arm = '#1a1a24', oro = '#e0b040';
    if (s === 0) return [
      ['p', [[10, 28], [12, 16], [16, 6], [20, 16], [22, 28], [16, 31]], llama], ['p', [[12, 27], [14, 18], [16, 12], [18, 18], [20, 27], [16, 29]], '#c0e0ff', 'c'],
      ['p', [[5, 20], [8, 17], [10, 22]], llama], ['p', [[27, 20], [24, 17], [22, 22]], llama],
      ...OJOL(13, 19), ...OJOL(17, 19), ['r', 14, 23, 4, 1, '#203060'],
    ];
    return [
      ['p', [[11, 22], [8, 31], [24, 31], [21, 22]], llama], ['p', [[12, 24], [10, 31], [22, 31], [20, 24]], '#c0e0ff', 'c'],
      ['p', [[10, 12], [22, 12], [21, 24], [11, 24]], arm], ['r', 11, 15, 10, 1, oro], ['r', 11, 19, 10, 1, '#8a3ab0'], ['r', 15, 12, 2, 12, oro, 'c'],
      ['p', [[7, 11], [12, 11], [11, 16], [6, 15]], arm], ['p', [[25, 11], [20, 11], [21, 16], [26, 15]], arm],
      ['p', [[7, 15], [2, 18], [4, 20], [8, 17]], llama], ['e', 3, 19, 2.5, 2.5, arm],
      ['p', [[25, 15], [30, 18], [28, 20], [24, 17]], llama], ['e', 29, 19, 2.5, 2.5, arm],
      ...siL(s > 1, [['p', [[8, 18], [3, 24], [5, 25], [9, 21]], llama], ['e', 4, 25, 2.2, 2.2, arm], ['p', [[24, 18], [29, 24], [27, 25], [23, 21]], llama], ['e', 28, 25, 2.2, 2.2, arm]]),
      ['e', 16, 8, 5, 4.5, llama], ['p', [[10, 7], [22, 7], [21, 4], [11, 4]], arm], ['r', 11, 7, 10, 1, oro],
      ...siL(s > 1, [['p', [[11, 4], [5, 0], [8, -1], [13, 3]], oro], ['p', [[21, 4], [27, 0], [24, -1], [19, 3]], oro], ['p', [[15, 4], [16, 0], [17, 4]], '#8a3ab0']]),
      ['r', 12, 9, 3, 1, '#ffffff'], ['r', 17, 9, 3, 1, '#ffffff'],
    ];
  },
  // TERRATÚNEL: tuneladora gigante con forma de topo acorazado, bandas amarillas y brazos-taladro
  topo: s => {
    const met = ['#7a5a40', '#6a7078', '#3a4048'][s], band = '#f0c020';
    const tal = (x, y, d) => ['p', [[x, y - 3], [x, y + 3], [x + 7 * d, y]], '#b8c0c8'];
    return [
      ['e', 16, 22, 10, 8, met], ['e', 15, 24, 6, 4, s ? tonoL(met, 1.3) : '#c8a888', 'c'],
      ...siL(s > 0, [['r', 6, 19, 20, 2, band, 'c'], ['p', [[8, 19], [10, 19], [8, 21], [6, 21]], '#202020', 'c'], ['p', [[14, 19], [16, 19], [14, 21], [12, 21]], '#202020', 'c'], ['p', [[20, 19], [22, 19], [20, 21], [18, 21]], '#202020', 'c']]),
      ['e', 9, 29, 4, 2, tonoL(met, 0.7)], ['e', 23, 29, 4, 2, tonoL(met, 0.7)],
      ...(s === 0 ? [['e', 5, 22, 3, 2.5, '#f0b0a0'], ['p', [[2, 22], [0, 20], [1, 24]], '#e8e0d0'], ['p', [[25, 22], [30, 22], [27, 25]], '#e8e0d0']]
        : [tal(4, 22, -1), ['r', 3, 20, 4, 5, met], tal(28, 22, 1), ['r', 25, 20, 4, 5, met], ['r', -2, 21, 6, 1, '#808890'], ['r', 29, 21, 4, 1, '#808890']]),
      ['e', 14, 12, 7, 6, met], ['p', [[8, 12], [1, 14], [8, 16]], s ? '#b8c0c8' : '#f0a0a0'], ...siL(s > 0, [['r', 3, 14, 4, 1, '#808890']]),
      ...siL(s > 1, [['r', 10, 7, 9, 2, band], ['e', 22, 12, 2, 2, '#ff5020', 's']]),
      ['r', 10, 10, 6, 2, '#101018'], ['d', 11, 10, '#80e0ff'], ['d', 14, 10, '#80e0ff'],
    ];
  },
  // AERONAVEGA: halcón caza supersónico con alas de acero y turbinas
  halcon: s => {
    const pl = ['#b08050', '#8a929c', '#5a6470'][s], ala = ['#906038', '#a8b0b8', '#7a8490'][s];
    return [
      ['p', [[18, 16], [30, 6], [31, 10], [22, 20]], ala], ['p', [[17, 18], [29, 24], [27, 27], [18, 22]], ala],
      ...siL(s > 1, [['e', 29, 9, 2, 1.5, '#ff8030', 's'], ['e', 28, 26, 2, 1.5, '#ff8030', 's']]),
      ['p', [[20, 20], [28, 18], [27, 21], [21, 23]], tonoL(pl, 0.8)],
      ['e', 16, 19, 7, 5, pl], ['e', 14, 20, 4, 3, s ? '#d8dce0' : '#f0e0c0', 'c'],
      ['r', 13, 24, 2, 5, '#e0b020'], ['r', 17, 24, 2, 5, '#e0b020'], ['p', [[11, 29], [16, 29], [13, 31]], '#e0b020'], ['p', [[15, 29], [20, 29], [17, 31]], '#e0b020'],
      ['e', 10, 13, 5, 4, pl], ['p', [[6, 12], [1, 14], [6, 15]], '#f0c030'], ['p', [[2, 14], [6, 15], [4, 16]], '#202020'],
      ...siL(s > 0, [['p', [[8, 10], [14, 9], [12, 11]], '#202830'], ['r', 9, 11, 3, 1, '#ffffff']]),
      ...siL(s > 1, [['p', [[12, 9], [20, 7], [18, 10]], '#c02828']]),
      ...OJOL(8, 12, '#202020'),
    ];
  },
  // HIDROTITAN: ballena-submarino acorazada con periscopio y escotillas
  ballena: s => {
    const pi = ['#5a9ad8', '#6a7a90', '#3a4a64'][s], panza = '#d0e0f0';
    return [
      ['p', [[24, 18], [31, 12], [31, 24]], pi], ['p', [[27, 18], [31, 14], [31, 22]], tonoL(pi, 0.8), 'c'],
      ['e', 15, 21, 12, 8, pi], ['e', 13, 25, 9, 4, panza, 'c'],
      ...siL(s > 0, [['r', 5, 19, 20, 1, '#a8b4c0', 'c'], ['e', 15, 17, 2, 2, '#90e0ff'], ['e', 21, 17, 2, 2, '#90e0ff'], ['d', 9, 21, '#a8b4c0'], ['d', 13, 21, '#a8b4c0'], ['d', 19, 21, '#a8b4c0']]),
      ...siL(s > 0, [['r', 15, 7, 2, 7, '#8a96a0'], ['r', 12, 6, 5, 2, '#8a96a0']]),
      ...siL(s > 1, [['r', 18, 10, 6, 4, '#4a5a74'], ['r', 19, 11, 4, 1, '#f0d040']]),
      ...siL(s === 0, [['e', 16, 11, 1.5, 3, '#a0e0ff', 's'], ['e', 13, 9, 1.5, 2, '#a0e0ff', 's']]),
      ['p', [[12, 27], [8, 31], [16, 29]], tonoL(pi, 0.8)],
      ['r', 2, 22, 7, 1, '#203048'],
      ...OJOL(6, 18),
    ];
  },
  // BASTIONCERATOPS: triceratops fortaleza con escudo de hierro y cuernos de asedio
  ceratops: s => {
    const pi = ['#9a8a7a', '#7a7068', '#5a5650'][s], esc = ['#b8a088', '#9aa4b0', '#707a88'][s];
    return [
      ['p', [[23, 18], [30, 22], [29, 25], [23, 24]], pi],
      ['e', 18, 21, 9, 7, pi], ['e', 18, 18, 8, 3, tonoL(pi, 1.2), 'c'],
      ...siL(s > 1, [['p', [[13, 14], [16, 10], [19, 14]], esc], ['p', [[19, 14], [22, 10], [25, 15]], esc]]),
      ['r', 11, 25, 4, 6, pi], ['r', 21, 25, 4, 6, pi], ['r', 10, 29, 6, 2, '#3a3430'], ['r', 20, 29, 6, 2, '#3a3430'],
      ['p', [[9, 9], [16, 13], [16, 25], [9, 25]], esc], ['p', [[10, 11], [15, 14], [15, 18], [10, 17]], tonoL(esc, 1.25), 'c'],
      ...siL(s > 0, [['d', 11, 20, '#e0e8f0'], ['d', 14, 22, '#e0e8f0'], ['d', 11, 23, '#e0e8f0']]),
      ['e', 7, 19, 5, 4, pi], ['p', [[3, 19], [0, 22], [5, 22]], pi],
      ['p', [[6, 16], [s > 0 ? -2 : 1, 12], [7, 15]], '#f0e8d0'], ...siL(s > 0, [['p', [[10, 14], [6, 6], [11, 13]], '#f0e8d0']]),
      ['p', [[3, 19], [0, 17], [3, 18]], '#f0e8d0'],
      ...OJOL(7, 18),
    ];
  },
  // ESPECTROFERRO: casco errante que se vuelve caballero maldito con escudo y espada
  yelmo: s => {
    const met = ['#9aa4b0', '#7a8494', '#4a5262'][s], alma = '#9a60e0';
    if (s === 0) return [
      ['e', 16, 28, 6, 2, alma, 's'],
      ['p', [[8, 22], [9, 12], [16, 7], [23, 12], [24, 22], [20, 26], [12, 26]], met], ['p', [[10, 13], [16, 9], [18, 10], [11, 15]], '#d0d8e0', 'c'],
      ['r', 10, 16, 12, 3, '#181020'], ['r', 12, 16, 2, 2, alma], ['r', 18, 16, 2, 2, alma],
      ['p', [[16, 7], [17, 1], [20, 6]], '#c02828'],
    ];
    return [
      ['p', [[12, 24], [10, 31], [22, 31], [20, 24]], alma], ['p', [[13, 26], [12, 31], [20, 31], [19, 26]], '#c8a0ff', 'c'],
      ['p', [[10, 12], [22, 12], [21, 25], [11, 25]], met], ['r', 15, 13, 2, 11, tonoL(met, 1.3), 'c'],
      ['p', [[1, 12], [9, 11], [9, 24], [5, 27], [1, 24]], met], ['p', [[2, 14], [8, 13], [8, 22], [5, 24], [2, 22]], '#3a2a5a', 'c'], ['e', 5, 18, 1.5, 2.5, alma, 's'],
      ...siL(s > 1, [['r', 25, 3, 2, 20, '#c8d0d8'], ['r', 22, 18, 8, 2, '#e0b040'], ['p', [[25, 3], [26, 0], [27, 3]], '#c8d0d8']]),
      ['p', [[22, 14], [27, 18], [25, 20], [21, 17]], met],
      ['p', [[10, 9], [11, 3], [16, 1], [21, 3], [22, 9], [16, 12]], met], ['r', 11, 6, 10, 2, '#181020'], ['r', 12, 6, 2, 2, alma], ['r', 18, 6, 2, 2, alma],
      ['p', [[16, 1], [18, -1], [23, 2], [18, 3]], '#c02828'],
    ];
  },
  // GLACIOLOBO: lobo alfa de acero y hielo, con filos de patín en las patas
  lobo: s => {
    const pe = ['#d8eef8', '#a8c0d8', '#7a90b0'][s], hie = '#a0e8ff';
    return [
      ['p', [[22, 17], [30, 10], [31, 14], [24, 21]], pe], ...siL(s > 1, [['p', [[26, 13], [30, 8], [29, 13]], hie]]),
      ['e', 18, 19, 9, 6, pe], ['e', 17, 22, 6, 3, '#f8fcff', 'c'],
      ...siL(s > 0, [['p', [[13, 14], [16, 10], [19, 14]], '#c8d0d8'], ['p', [[18, 14], [21, 10], [24, 14]], '#c8d0d8']]),
      ['r', 10, 23, 3, 7, pe], ['r', 14, 24, 3, 6, pe], ['r', 20, 23, 3, 7, pe], ['r', 24, 22, 3, 8, pe],
      ...siL(s > 0, [['r', 8, 30, 7, 1, '#e0e8f0'], ['r', 19, 30, 9, 1, '#e0e8f0']]),
      ['e', 9, 13, 6, 5, pe], ['p', [[5, 13], [0, 15], [5, 17]], pe], ['r', 0, 15, 2, 1, '#202838'],
      ['p', [[8, 9], [9, 3], [12, 8]], pe], ['p', [[12, 9], [14, 3], [15, 9]], pe],
      ...siL(s > 1, [['p', [[8, 9], [9, 1], [10, 9]], hie, 'c'], ['p', [[3, 16], [5, 18], [6, 16]], '#ffffff']]),
      ...OJOL(6, 12, s > 1 ? '#2080ff' : '#202838'),
    ];
  },
  // TERRALUNA → TERRANELLA: la princesa de la tierra (cristales rosas) que se vuelve reina con corona
  terraluna: s => {
    const pe = ['#d8a878', '#c89060'][s], cris = '#f8a0c8';
    return [
      ['p', [[22, 22], [29, 19], [30, 23]], pe], ['p', [[29, 19], [31, 16], [30, 21]], cris],
      ['e', 17, 23, 8, 5, pe], ['e', 16, 25, 5, 3, '#f0d8b8', 'c'],
      ['r', 11, 26, 3, 5, pe], ['r', 20, 26, 3, 5, pe], ['e', 12, 30, 2, 1, cris], ['e', 21, 30, 2, 1, cris],
      ['e', 11, 15, 6, 5.5, pe], ['e', 9, 18, 3, 2, '#f0d8b8'],
      ['p', [[9, 11], [7, 4], [12, 9]], pe], ['p', [[14, 10], [16, 4], [16, 11]], pe],
      ...(s === 0 ? [['p', [[11, 10], [12, 7], [13, 10]], cris]] :
        [['p', [[8, 10], [9, 5], [11, 8], [12, 3], [14, 8], [16, 5], [16, 10]], '#f0c040'], ['e', 12, 7, 1.2, 1.2, cris, 's'], ['e', 9, 7, 0.8, 0.8, cris, 's'],
          ['p', [[18, 20], [17, 17], [20, 19]], cris], ['p', [[21, 19], [22, 16], [23, 20]], cris], ['p', [[24, 21], [26, 18], [26, 22]], cris]]),
      ...OJOL(9, 14, '#6a2050'), ...OJOL(13, 14, '#6a2050'), ['r', 9, 19, 2, 1, '#a05040'],
    ];
  },
  // SANTUATUGA: tortuga santuario, caparazón-geoda de cuarzo rosa con monolitos y un manantial
  tortuga: s => {
    const pi = ['#d8b890', '#c87a5a', '#b86a4a'][s], cap = ['#a88a68', '#c8708a', '#e0a0a8'][s];
    return [
      ['e', 10, 27, 3.5, 3, pi], ['e', 23, 27, 3.5, 3, pi], ['e', 19, 28, 3, 2.5, tonoL(pi, 0.85)],
      ['e', 17, 22, 11, 7, cap], ['e', 17, 26, 11, 2.5, tonoL(cap, 0.7), 'c'],
      ...(s === 0 ? [['e', 14, 19, 1.5, 1.5, '#f8b8d0', 's'], ['e', 20, 18, 1.2, 1.2, '#f8b8d0', 's'], ['d', 17, 21, '#ffffff']]
        : [['e', 17, 16, 7, 3, '#7a3a6a'], ['p', [[12, 16], [13, 11], [15, 16]], '#f8c0e0'], ['p', [[16, 15], [17, 9], [19, 15]], '#d8a0ff'], ['p', [[20, 16], [22, 12], [23, 16]], '#f8c0e0']]),
      ...siL(s > 1, [['r', 9, 14, 2, 5, '#f8f0ff'], ['r', 24, 14, 2, 5, '#f8f0ff'], ['e', 17, 16, 2.5, 1.2, '#80e0ff', 's'], ['p', [[6, 20], [28, 20], [27, 22], [7, 22]], '#e0b040', 'c']]),
      ['e', 5, 21, 4, 3.5, pi], ['p', [[3, 23], [5, 27], [7, 23]], s > 1 ? '#e8f0ff' : pi],
      ...OJOL(3, 20, '#302018'),
    ];
  },
  // VALQUIRIALUZ: paladín de las estrellas, hada esgrimista con alas, casco alado y espada de luz
  pluma: s => {
    const pl = ['#f8f0f8', '#f0d0e8', '#e8b8e0'][s], oro = '#f0c840';
    if (s === 0) return [
      ['r', 13, 27, 2, 4, oro], ['r', 18, 27, 2, 4, oro],
      ['e', 16, 22, 7, 6, pl], ['p', [[22, 20], [29, 15], [27, 24]], '#f8c8e8'],
      ['e', 13, 14, 6, 5, pl], ['p', [[8, 14], [4, 16], [8, 17]], oro],
      ['p', [[13, 9], [12, 3], [16, 8]], '#f8a8d8'], ['e', 15, 6, 1, 1, '#fff8a0', 's'],
      ...OJOL(10, 13, '#4a2a6a'),
    ];
    return [
      ['p', [[19, 12], [31, 4], [29, 16], [22, 20]], '#fff0fa'], ['p', [[21, 14], [29, 8], [28, 15]], '#f8c0e8', 'c'],
      ['p', [[12, 22], [10, 31], [14, 31], [15, 24]], pl], ['p', [[19, 22], [22, 31], [18, 31], [17, 24]], pl],
      ['p', [[11, 12], [21, 12], [22, 24], [10, 24]], pl], ['p', [[11, 12], [21, 12], [20, 18], [12, 18]], '#c8d0e8', 'c'], ['e', 16, 15, 1.5, 1.5, oro, 's'],
      ['p', [[11, 14], [6, 18], [7, 19], [12, 16]], pl],
      ['r', 2, s > 1 ? 1 : 6, 2, s > 1 ? 18 : 13, '#f8f8ff'], ['r', 0, 18, 6, 2, oro], ['e', 3, s > 1 ? 1 : 6, 1.5, 1.5, '#fff8c0', 's'],
      ['e', 15, 7, 5, 4.5, pl], ['p', [[10, 5], [20, 5], [20, 7], [10, 7]], '#c8d0e8'],
      ['p', [[20, 5], [25, 1], [23, 6]], oro], ['p', [[10, 5], [7, 1], [11, 4]], oro],
      ...siL(s > 1, [['d', 27, 2, '#fff8a0'], ['d', 30, 11, '#fff8a0'], ['d', 24, 3, '#ffffff']]),
      ...OJOL(12, 7, '#4a2a6a'),
    ];
  },
  // TERRABAOBAB: titán baobab con rostro en el tronco, brazos de raíces y copa con flores naranjas
  baobab: s => {
    const tr = ['#a07a50', '#8a6a48', '#7a5a40'][s], hoja = '#4aa040', flor = '#f08a30';
    return [
      ['p', [[10, 31], [11, 26], [14, 26], [12, 31]], tr], ['p', [[6, 31], [11, 27], [12, 29], [8, 31]], tr],
      ['p', [[22, 31], [20, 26], [23, 26], [25, 31]], tr], ['p', [[27, 31], [22, 27], [21, 29], [25, 31]], tr],
      ['r', 9, 12, 14, 15, tr], ['r', 10, 13, 3, 13, tonoL(tr, 1.2), 'c'], ['r', 19, 14, 1, 10, tonoL(tr, 0.8), 'c'],
      ['r', 11, 16, 3, 2, '#2a1a10'], ['r', 17, 16, 3, 2, '#2a1a10'], ['d', 12, 16, '#f8e080'], ['d', 18, 16, '#f8e080'], ['r', 13, 21, 6, 1, '#3a2a18'],
      ...siL(s > 0, [['p', [[9, 15], [3, 19], [2, 26], [5, 26], [6, 21], [10, 19]], tr], ['p', [[23, 15], [29, 19], [30, 26], [27, 26], [26, 21], [22, 19]], tr]]),
      ...siL(s > 1, [['e', 3, 26, 3, 2.5, '#8a8070'], ['e', 29, 26, 3, 2.5, '#8a8070']]),
      ['e', 16, 8, s > 0 ? 12 : 8, 5, hoja], ['e', 12, 6, 5, 3, tonoL(hoja, 1.25), 'c'],
      ...siL(s > 0, [['e', 8, 7, 1.5, 1.5, flor, 's'], ['e', 20, 5, 1.5, 1.5, flor, 's'], ['e', 25, 9, 1.5, 1.5, flor, 's']]),
      ...siL(s > 1, [['r', 6, 10, 1, 4, '#5a8a40'], ['r', 25, 10, 1, 5, '#5a8a40'], ['e', 14, 3, 1.5, 1.5, flor, 's']]),
      ...siL(s === 0, [['e', 16, 4, 2, 2, '#90d870']]),
    ];
  },
  // VOLTARRAYA: mantarraya del desierto que flota con remolinos de arena electrificada
  raya: s => {
    const pi = ['#d8a850', '#8a5a38', '#5a4a40'][s], neon = ['#f8e040', '#f8e040', '#60c0ff'][s];
    return [
      ...siL(s > 1, [['e', 16, 29, 12, 2, '#d8b870', 's'], ['p', [[6, 28], [8, 25], [9, 28]], '#f8e040'], ['p', [[25, 28], [27, 25], [28, 28]], '#f8e040']]),
      ['p', [[16, 10], [1, s > 0 ? 14 : 19], [6, 22], [16, 24], [26, 22], [31, s > 0 ? 14 : 19]], pi],
      ['p', [[16, 12], [5, 17], [16, 21], [27, 17]], tonoL(pi, 1.2), 'c'],
      ['r', 9, 16, 2, 2, neon, 'c'], ['r', 21, 16, 2, 2, neon, 'c'], ...siL(s > 0, [['r', 13, 14, 6, 1, neon, 'c'], ['r', 6, 19, 3, 1, '#4080ff', 'c'], ['r', 23, 19, 3, 1, '#4080ff', 'c']]),
      ['p', [[16, 23], [18, 31], [17, 31], [15, 25]], tonoL(pi, 0.8)], ['e', 18, 31, 1, 1, neon, 's'],
      ['e', 16, 13, 4, 3, pi], ...OJOL(13, 12), ...OJOL(17, 12),
      ...siL(s > 1, [['d', 2, 11, '#f8e040'], ['d', 30, 11, '#f8e040'], ['d', 1, 13, '#60c0ff'], ['d', 31, 13, '#60c0ff']]),
    ];
  },
  // URSOTECTÓN: tejón melero que se vuelve un titán del cañón, peleador con garras
  tejon: s => {
    const pe = ['#5a4030', '#4a3428', '#3a2a22'][s], crema = '#e8d8b0';
    return [
      ['p', [[22, 22], [29, 22], [27, 25]], pe],
      ['e', 17, 21, 9, s > 0 ? 8 : 6, pe], ['p', [[10, 14], [24, 15], [25, 18], [10, 17]], crema, 'c'],
      ['r', 10, 25, 4, 6, pe], ['r', 20, 25, 4, 6, pe],
      ['p', [[9, 30], [6, 31], [9, 29]], '#f0f0e8'], ['p', [[19, 30], [16, 31], [19, 29]], '#f0f0e8'],
      ...siL(s > 0, [['e', 8, 20, 3.5, 4, pe], ['p', [[5, 23], [2, 26], [5, 25], [4, 27], [7, 25]], '#f0f0e8'], ['r', 6, 20, 5, 2, '#c03030']]),
      ['e', 9, 14, 6, 5, pe], ['p', [[5, 11], [14, 11], [14, 13], [5, 13]], crema], ['p', [[4, 14], [0, 16], [4, 17]], pe], ['d', 0, 16, '#101010'],
      ['r', 5, 13, 7, 2, '#101010'], ['d', 6, 13, '#ffffff'], ['d', 10, 13, '#ffffff'],
      ['e', 13, 9, 1.5, 1.5, pe],
      ...siL(s > 1, [['r', 14, 17, 2, 6, '#c8a060'], ['r', 19, 18, 2, 5, '#c8a060']]),
    ];
  },
  // ABISMANTIS: insecto de agua que se vuelve un emperador abisal con pinzas hidráulicas
  ninfa: s => {
    const ca = ['#5ab8b0', '#2a4a8a', '#1a2a5a'][s], neon = '#f0e040';
    return [
      ['p', [[20, 22], [29, 24], [30, 26], [20, 26]], ca], ['r', 28, 21, 1, 4, '#a0c0d0'],
      ['e', 17, 22, 8, 5, ca], ['e', 17, 20, 7, 2.5, tonoL(ca, 1.3), 'c'],
      ...siL(s > 0, [['r', 13, 22, 1, 4, neon, 'c'], ['r', 18, 22, 1, 4, neon, 'c'], ['r', 22, 21, 1, 4, '#101020', 'c']]),
      ['p', [[12, 25], [9, 31], [11, 31], [14, 26]], tonoL(ca, 0.7)], ['p', [[18, 26], [17, 31], [19, 31], [20, 26]], tonoL(ca, 0.7)], ['p', [[22, 25], [25, 31], [26, 30], [24, 25]], tonoL(ca, 0.7)],
      ['e', 9, 17, 4.5, 4, ca], ['e', 7, 15, 1.8, 1.8, '#202020'], ['d', 7, 14, '#a0f0ff'], ['e', 11, 14, 1.8, 1.8, '#202020'], ['d', 11, 13, '#a0f0ff'],
      ...(s === 0 ? [['e', 4, 20, 2, 1.5, '#f0b060'], ['e', 12, 22, 2, 1.5, '#f0b060']]
        : [['p', [[8, 20], [3, 24], [1, 19], [4, 18], [5, 21]], s > 1 ? '#3a6ab0' : '#4a6aa8'], ['p', [[1, 19], [-1, 14], [3, 17]], neon], ['p', [[4, 18], [5, 13], [5, 18]], neon],
          ['p', [[12, 21], [9, 27], [6, 24], [9, 22]], s > 1 ? '#3a6ab0' : '#4a6aa8']]),
      ...siL(s > 1, [['p', [[14, 16], [20, 10], [26, 14], [22, 18]], '#a0d8ff'], ['p', [[16, 16], [22, 11], [24, 14]], '#e0f4ff', 'c'], ['p', [[6, 12], [3, 6], [8, 11]], ca], ['p', [[10, 11], [11, 5], [12, 11]], ca]]),
    ];
  },
};

// [id, nombre, tipos, desc, base]  ·  cada familia: [dibujo, nivel 1→2, nivel 2→3, captura, [etapas], movimientos]
const FAMILIAS_LIGA = [
  ['forja', 24, 42, [['chispdrako', 'Chispdrako', ['LUCHA'], 'la escama ardiente que funde monedas'], ['yunkodrako', 'Yunkodrako', ['LUCHA', 'ACERO'], 'el yunque que golpea su armadura'], ['forjadrako', 'Forjadrako', ['LUCHA', 'ACERO'], 'el maestro forjador de cola-martillo']],
    [85, 125, 105, 60], [[1, 'aranazo'], [1, 'grunido'], [5, 'brasita'], [9, 'punetazo'], [14, 'garra_metal'], [19, 'golpe_karate'], [25, 'fogon'], [31, 'cabeza_hierro'], [37, 'troncazo'], [44, 'martillo_forja'], [52, 'fuerza_absoluta']]],
  ['rayo', 22, 38, [['chispaguila', 'Chispáguila', ['ELECTRICO'], 'la chispa ágil que no se queda quieta'], ['kicvoltio', 'Kicvoltio', ['LUCHA', 'ELECTRICO'], 'la patada relámpago'], ['voltibrazo', 'Voltibrazo', ['LUCHA', 'ELECTRICO'], 'el maestro del rayo de vendas flotantes']],
    [75, 120, 75, 115], [[1, 'pique'], [1, 'chillido'], [5, 'chispa'], [9, 'punetazo'], [13, 'chispazo'], [18, 'golpe_karate'], [23, 'patada_voltio'], [29, 'puno_voltio'], [35, 'troncazo'], [41, 'rayo'], [49, 'fuerza_absoluta'], [56, 'trueno']]],
  ['sombra', 25, 40, [['sombrapio', 'Sombrapío', ['SINIESTRO'], 'el polluelo oculto de la noche'], ['noctigarra', 'Noctigarra', ['LUCHA', 'SINIESTRO'], 'el acechador de garras'], ['sombrakor', 'Sombrakor', ['LUCHA', 'SINIESTRO'], 'el maestro de las sombras']],
    [75, 125, 65, 115], [[1, 'picotazo'], [1, 'chillido'], [5, 'mordisco'], [10, 'rasante'], [15, 'emboscada'], [20, 'golpe_karate'], [26, 'tajo_umbrio'], [32, 'zarpazo'], [38, 'mordida_sombra'], [45, 'troncazo'], [52, 'noche_cerrada']]],
  ['toxi', 23, 39, [['toxirruido', 'Toxirruido', ['VENENO'], 'la glándula tóxica'], ['ponzonapuno', 'Ponzoñapuño', ['LUCHA', 'VENENO'], 'la palma ácida'], ['venenokhan', 'Venenokhan', ['LUCHA', 'VENENO'], 'el gran maestro tóxico']],
    [90, 120, 85, 80], [[1, 'acido'], [1, 'grunido'], [5, 'burbujas'], [9, 'punetazo'], [14, 'polvo_toxico'], [19, 'golpe_karate'], [25, 'toxibomba'], [31, 'zarpazo'], [37, 'palma_corrosiva'], [44, 'troncazo'], [51, 'aliento_toxico'], [58, 'fuerza_absoluta']]],
  ['roca', 26, 44, [['rocapiedra', 'Rocapiedra', ['ROCA'], 'el guijarro tenaz'], ['pilarok', 'Pilarok', ['LUCHA', 'ROCA'], 'la columna antigua'], ['golemaran', 'Golemarán', ['LUCHA', 'ROCA'], 'el coloso del templo']],
    [100, 135, 125, 45], [[1, 'embestida'], [1, 'adobe'], [6, 'pedrada'], [11, 'punetazo'], [16, 'revolcon'], [22, 'derrumbe'], [28, 'golpe_karate'], [34, 'troncazo'], [40, 'martillazo'], [46, 'impacto_sismico'], [54, 'fuerza_absoluta'], [60, 'terremoto']]],
  ['espiritu', 25, 42, [['espiritajo', 'Espiritajo', ['FANTASMA'], 'la llama errante de los dojos'], ['espectropuno', 'Espectropuño', ['LUCHA', 'FANTASMA'], 'el guerrero etéreo'], ['onimusha', 'Onimusha', ['LUCHA', 'FANTASMA'], 'el shogun espectral de cuatro puños']],
    [80, 125, 90, 85], [[1, 'susto'], [1, 'silbido'], [5, 'fuego_fatuo'], [10, 'punetazo'], [15, 'alarido'], [20, 'golpe_karate'], [26, 'tajo_espectral'], [32, 'troncazo'], [38, 'puno_mas_alla'], [45, 'luz_mala'], [52, 'fuerza_absoluta']]],
  ['topo', 25, 42, [['topometa', 'Topometa', ['TIERRA'], 'el taladro novato'], ['taladrotan', 'Taladrotán', ['ACERO', 'TIERRA'], 'el excavador blindado'], ['terratunel', 'Terratúnel', ['ACERO', 'TIERRA'], 'el coloso subterráneo, una tuneladora viva']],
    [100, 125, 120, 50], [[1, 'aranazo'], [1, 'revolcon'], [6, 'garra_metal'], [11, 'barrazo'], [16, 'taladro'], [22, 'cabeza_hierro'], [28, 'martillazo'], [34, 'latigo_metalico'], [40, 'tunel_susurrante'], [47, 'terremoto'], [55, 'martillo_forja']]],
  ['halcon', 24, 41, [['halcochapa', 'Halcochapa', ['NORMAL', 'VOLADOR'], 'el polluelo veloz'], ['turbihalcon', 'Turbihalcón', ['ACERO', 'VOLADOR'], 'el ala cortante'], ['aeronavega', 'Aeronavega', ['ACERO', 'VOLADOR'], 'el caza supersónico']],
    [80, 115, 90, 110], [[1, 'picotazo'], [1, 'pique'], [6, 'rasante'], [11, 'garra_metal'], [16, 'ala_acero'], [22, 'vuelo_alto'], [28, 'cabeza_hierro'], [35, 'latigo_metalico'], [42, 'aletazo_igneo'], [50, 'lluvia_puas']]],
  ['ballena', 26, 42, [['ballenata', 'Ballenata', ['AGUA'], 'la cría que se sumerge hasta el fondo'], ['submarinoz', 'Submarinoz', ['ACERO', 'AGUA'], 'el casco férreo'], ['hidrotitan', 'Hidrotitan', ['ACERO', 'AGUA'], 'el leviatán acorazado']],
    [115, 115, 100, 45], [[1, 'embestida'], [1, 'burbujas'], [6, 'chapuzon'], [11, 'garra_metal'], [16, 'hidropulso'], [22, 'coletazo_agua'], [28, 'cabeza_hierro'], [34, 'cola_acuatica'], [40, 'latigo_metalico'], [47, 'torrente'], [55, 'ventisca']]],
  ['ceratops', 25, 42, [['minerops', 'Minerops', ['ROCA'], 'el cuerno de piedra'], ['arietops', 'Arietops', ['ACERO', 'ROCA'], 'el escudo de hierro'], ['bastionceratops', 'Bastionceratops', ['ACERO', 'ROCA'], 'la fortaleza de asedio']],
    [95, 130, 115, 40], [[1, 'embestida'], [1, 'coletazo'], [6, 'pedrada'], [11, 'garra_metal'], [16, 'derrumbe'], [22, 'cabeza_hierro'], [28, 'filo_mica'], [34, 'martillazo'], [40, 'latigo_metalico'], [47, 'impacto_sismico'], [55, 'martillo_forja']]],
  ['yelmo', 27, 43, [['yelmito', 'Yelmito', ['ACERO', 'FANTASMA'], 'el casco errante'], ['escudoespectro', 'Escudoespectro', ['ACERO', 'FANTASMA'], 'el centinela etéreo'], ['espectroferro', 'Espectroferro', ['ACERO', 'FANTASMA'], 'el caballero maldito']],
    [80, 115, 105, 60], [[1, 'susto'], [1, 'reflejo'], [6, 'garra_metal'], [11, 'alarido'], [16, 'tajo_espejo'], [22, 'tajo_espectral'], [28, 'cabeza_hierro'], [34, 'luz_mala'], [40, 'latigo_metalico'], [47, 'envoltura'], [55, 'martillo_forja']]],
  ['lobo', 26, 44, [['criolobo', 'Criolobo', ['HIELO'], 'el cachorro glacial'], ['filolobo', 'Filolobo', ['ACERO', 'HIELO'], 'el patín cortante'], ['glaciolobo', 'Glaciolobo', ['ACERO', 'HIELO'], 'el alfa del cero absoluto']],
    [85, 130, 80, 105], [[1, 'mordisco'], [1, 'grunido'], [6, 'escarcha'], [11, 'garra_metal'], [16, 'colmillo_hielo'], [22, 'granizo'], [28, 'cabeza_hierro'], [34, 'tajo_glacial'], [40, 'latigo_metalico'], [47, 'rafaga_escarcha'], [55, 'ventisca']]],
  ['tortuga', 25, 42, [['geoduga', 'Geoduga', ['TIERRA'], 'el caparazón de arena'], ['cuarzotuga', 'Cuarzotuga', ['HADA', 'TIERRA'], 'el jardín cristalino'], ['santuatuga', 'Santuatuga', ['HADA', 'TIERRA'], 'el oasis sagrado, una tortuga santuario']],
    [110, 90, 125, 35], [[1, 'embestida'], [1, 'adobe'], [6, 'revolcon'], [11, 'brillo'], [16, 'barrazo'], [22, 'destello_cuarzo'], [28, 'erupcion_geoda'], [34, 'matecito'], [40, 'polvo_lunar'], [47, 'terremoto'], [55, 'aura_espiritual']]],
  ['pluma', 25, 42, [['plumeluz', 'Plumeluz', ['HADA'], 'el polluelo celestial'], ['danzaluz', 'Danzaluz', ['HADA', 'LUCHA'], 'el esgrimista feérico'], ['valquirialuz', 'Valquirialuz', ['HADA', 'LUCHA'], 'el paladín de las estrellas']],
    [80, 125, 78, 115], [[1, 'picotazo'], [1, 'encanto'], [6, 'brillo'], [11, 'rasante'], [16, 'golpe_karate'], [22, 'polvo_lunar'], [28, 'zarpazo'], [34, 'carantona'], [40, 'espada_santa'], [47, 'resplandor'], [55, 'fuerza_absoluta']]],
  ['baobab', 24, 40, [['broteriz', 'Broteríz', ['PLANTA'], 'el brote subterráneo'], ['troncoraiz', 'Troncoraíz', ['TIERRA', 'PLANTA'], 'el guardián del oasis'], ['terrabaobab', 'Terrabaobab', ['TIERRA', 'PLANTA'], 'el coloso milenario']],
    [115, 125, 110, 40], [[1, 'embestida'], [1, 'grunido'], [6, 'yerbazo'], [11, 'revolcon'], [16, 'hojarasca'], [22, 'barrazo'], [28, 'semillazo'], [34, 'martillazo'], [40, 'embate_raices'], [47, 'terremoto'], [55, 'raizon']]],
  ['raya', 25, 41, [['rayarena', 'Rayarena', ['TIERRA', 'ELECTRICO'], 'la aleta estática de las dunas'], ['dunavolt', 'Dunavolt', ['TIERRA', 'ELECTRICO'], 'el planeador estático'], ['voltarraya', 'Voltarraya', ['TIERRA', 'ELECTRICO'], 'el leviatán de la tormenta']],
    [85, 115, 80, 110], [[1, 'embestida'], [1, 'coletazo'], [6, 'chispa'], [11, 'revolcon'], [16, 'chispazo'], [22, 'barrazo'], [28, 'descarga_duna'], [34, 'remolino'], [40, 'rayo'], [47, 'terremoto'], [55, 'trueno']]],
  ['tejon', 25, 41, [['tejobarro', 'Tejobarro', ['TIERRA'], 'el cachorro terco'], ['tejopuno', 'Tejopuño', ['TIERRA', 'LUCHA'], 'el peleador de lodo'], ['ursotecton', 'Ursotectón', ['TIERRA', 'LUCHA'], 'el titán del cañón']],
    [110, 135, 88, 70], [[1, 'aranazo'], [1, 'grunido'], [6, 'revolcon'], [11, 'mordisco'], [16, 'punetazo'], [22, 'barrazo'], [28, 'zarpazo'], [34, 'troncazo'], [40, 'martillazo'], [47, 'terremoto'], [55, 'fuerza_absoluta']]],
  ['ninfa', 22, 38, [['ninfagua', 'Ninfagua', ['AGUA', 'BICHO'], 'la larva de estanque'], ['tenazagua', 'Tenazagua', ['AGUA', 'BICHO'], 'el cazador de corrientes'], ['abismantis', 'Abismantis', ['AGUA', 'BICHO'], 'el emperador abisal']],
    [90, 130, 92, 65], [[1, 'burbujas'], [1, 'aguijon'], [6, 'chapuzon'], [11, 'picadura'], [16, 'hidropulso'], [22, 'zumbido'], [28, 'coletazo_agua'], [34, 'pinza_hidraulica'], [40, 'aguijon_dragon'], [47, 'cola_acuatica'], [55, 'torrente']]],
  ['terraluna', 30, 0, [['terraluna', 'Terraluna', ['TIERRA', 'HADA'], 'la pequeña princesa de la tierra'], ['terranella', 'Terranella', ['TIERRA', 'HADA'], 'la reina de la tierra']],
    [85, 105, 100, 80], [[1, 'brillo'], [1, 'revolcon'], [6, 'encanto'], [11, 'barrazo'], [16, 'polvo_lunar'], [22, 'destello_cuarzo'], [28, 'erupcion_geoda'], [34, 'resplandor'], [41, 'terremoto'], [49, 'aura_espiritual']]],
];
for (const [dib, n1, n2, etapas, base, movs] of FAMILIAS_LIGA) {
  const n = etapas.length;
  etapas.forEach(([id, nombre, tipos, desc], i) => {
    const f = n === 2 ? [0.62, 1][i] : [0.55, 0.78, 1][i];
    const sig = etapas[i + 1];
    const et = n === 2 ? [1, 2][i] : i; // el dibujo de 2 etapas usa 0 y 1
    ESPECIES[id] = {
      nombre, tipos, desc, captura: [90, 60, 45][i], exp: [64, 150, 245][i],
      base: { ps: Math.round(base[0] * f), atk: Math.round(base[1] * f), def: Math.round(base[2] * f), vel: Math.round(base[3] * f) },
      ...(sig ? { evo: { nivel: i === 0 ? n1 : n2, a: sig[0] } } : {}),
      movs,
      sprite: escDib(n === 2 ? [0.84, 1][i] : ESC_ET[i], DIB_LIGA[dib](n === 2 ? i : et)),
    };
  });
}
Object.assign(HAB_ESPECIE, {
  chispdrako: { n: ['agallas', 'fuerzaBruta'], o: 'cuerpoPuro' }, yunkodrako: { n: ['templeAcero', 'cuerpoPuro'], o: 'muroFerreo' }, forjadrako: { n: ['templeAcero'], o: 'muroFerreo' },
  chispaguila: { n: ['estatica'], o: 'impulso' }, kicvoltio: { n: ['punoFerreo', 'electromotor'], o: 'impulso' }, voltibrazo: { n: ['punoVoltio'], o: 'electromotor' },
  sombrapio: { n: ['allanamiento', 'vistaLince'], o: 'ojoNocturno' }, noctigarra: { n: ['focoInterno', 'tecnico'], o: 'justiciero' }, sombrakor: { n: ['tecnico'], o: 'focoInterno' },
  toxirruido: { n: ['toqueToxico', 'pielSeca'], o: 'maestroToxico' }, ponzonapuno: { n: ['toqueToxico', 'inmunidad'], o: 'corrosion' }, venenokhan: { n: ['maestroToxico'], o: 'agallas' },
  rocapiedra: { n: ['robustez', 'cabezaRoca'], o: 'armaduraRunica' }, pilarok: { n: ['armaduraRunica'], o: 'robustez' }, golemaran: { n: ['armaduraRunica'], o: 'punoFerreo' },
  espiritajo: { n: ['levitacion', 'focoInterno'], o: 'punoFerreo' }, espectropuno: { n: ['punoFerreo', 'allanamiento'], o: 'espirituIndomable' }, onimusha: { n: ['espirituIndomable'], o: 'punoFerreo' },
  topometa: { n: ['impetuArena', 'poderArena'], o: 'rompemoldes' }, taladrotan: { n: ['rompemoldes', 'impetuArena'], o: 'robustez' }, terratunel: { n: ['rompemoldes'], o: 'robustez' },
  halcochapa: { n: ['vistaLince', 'sacapecho'], o: 'impulso' }, turbihalcon: { n: ['impulso', 'armaduraBatalla'] }, aeronavega: { n: ['impulso', 'armaduraBatalla'], o: 'vistaLince' },
  ballenata: { n: ['nadoRapido', 'cuerpoPuro'], o: 'antibalas' }, submarinoz: { n: ['antibalas', 'nadoRapido'] }, hidrotitan: { n: ['antibalas'], o: 'nadoRapido' },
  minerops: { n: ['cabezaRoca', 'robustez'], o: 'filtro' }, arietops: { n: ['cabezaRoca', 'filtro'] }, bastionceratops: { n: ['filtro', 'cabezaRoca'], o: 'robustez' },
  yelmito: { n: ['levitacion', 'focoInterno'], o: 'muroMagico' }, escudoespectro: { n: ['armaduraFragil'], o: 'muroMagico' }, espectroferro: { n: ['armaduraFragil'], o: 'muroMagico' },
  criolobo: { n: ['quitanieves', 'mantoNiveo'], o: 'garraDura' }, filolobo: { n: ['quitanieves', 'garraDura'] }, glaciolobo: { n: ['quitanieves', 'garraDura'], o: 'intimidacion' },
  geoduga: { n: ['veloArena', 'caparazon'], o: 'regeneracion' }, cuarzotuga: { n: ['muroMagico', 'cuerpoPuro'], o: 'regeneracion' }, santuatuga: { n: ['prismaTelurico'], o: 'regeneracion' },
  plumeluz: { n: ['focoInterno', 'granEncanto'], o: 'justiciero' }, danzaluz: { n: ['justiciero', 'cortante'] }, valquirialuz: { n: ['justiciero', 'cortante'], o: 'granEncanto' },
  broteriz: { n: ['absorbeAgua', 'espesura'], o: 'raicesProfundas' }, troncoraiz: { n: ['absorbeAgua', 'cuerpoPuro'], o: 'curaNatural' }, terrabaobab: { n: ['absorbeAgua'], o: 'raicesProfundas' },
  rayarena: { n: ['estatica', 'veloArena'], o: 'levitacion' }, dunavolt: { n: ['levitacion', 'impetuArena'] }, voltarraya: { n: ['tormentaEstatica'], o: 'levitacion' },
  tejobarro: { n: ['agallas', 'impetuArena'], o: 'punoFerreo' }, tejopuno: { n: ['agallas', 'punoFerreo'] }, ursotecton: { n: ['agallas', 'punoFerreo'], o: 'intimidacion' },
  ninfagua: { n: ['nadoRapido', 'caparazon'], o: 'megadisparador' }, tenazagua: { n: ['megadisparador', 'garraDura'] }, abismantis: { n: ['megadisparador', 'garraDura'], o: 'nadoRapido' },
  terraluna: { n: ['veloArena', 'curaNatural'], o: 'regeneracion' }, terranella: { n: ['prismaTelurico', 'curaNatural'], o: 'regeneracion' },
});
for (const [, , , etapas] of FAMILIAS_LIGA) for (const [id] of etapas) {
  const h = HAB_ESPECIE[id];
  ESPECIES[id].habs = typeof h === 'string' ? [h] : h.n;
  ESPECIES[id].habOculta = typeof h === 'string' ? null : h.o || null;
}


// =====================================================================================
// ===== 04/12/2026 (pedido de Felipe): ORCUB, BRASIOLO, CINTARROTE, climas, campos =====
// =====================================================================================
// Orcub: diapositiva 114 (la anterior a Glaciorka). Brasiolo: diapositiva 25 (la anterior a Zorzaliente).
// Cintarrote: ficha de imagen en Google Drive (Lucha/Hada, Contra-Envidia).
Object.assign(MOVS, {
  puno_suerte: { nombre: 'Puño de la Suerte', tipo: 'LUCHA', pot: 80, prec: 100, pp: 15, punio: true, critAlto: true },
  danza_cintas: { nombre: 'Danza de Cintas', tipo: 'HADA', pot: 0, prec: 100, pp: 20, ef: 'atk++' },
  golpe_devastador: { nombre: 'Golpe Devastador', tipo: 'LUCHA', pot: 120, prec: 85, pp: 5, punio: true },
  // Movimientos que cambian el CLIMA o el CAMPO (los enseña el tutor a cualquier criatura)
  dia_soleado: { nombre: 'Día Soleado', tipo: 'FUEGO', pot: 0, prec: 100, pp: 5, clima: 'sol' },
  danza_lluvia: { nombre: 'Danza Lluvia', tipo: 'AGUA', pot: 0, prec: 100, pp: 5, clima: 'lluvia' },
  tormenta_nieve: { nombre: 'Tormenta de Nieve', tipo: 'HIELO', pot: 0, prec: 100, pp: 5, clima: 'nieve' },
  campo_pampa: { nombre: 'Campo de Pampa', tipo: 'PLANTA', pot: 0, prec: 100, pp: 5, campo: 'pampa' },
  campo_montana: { nombre: 'Campo de Montaña', tipo: 'ROCA', pot: 0, prec: 100, pp: 5, campo: 'montana' },
  campo_humedal: { nombre: 'Campo de Humedal', tipo: 'AGUA', pot: 0, prec: 100, pp: 5, campo: 'humedal' },
});
const MOVS_CLIMA = ['dia_soleado', 'danza_lluvia', 'tormenta_nieve', 'campo_pampa', 'campo_montana', 'campo_humedal'];
Object.assign(HABILIDADES, {
  corrienteTermica: { nombre: 'Corriente Térmica', ef: 'corrienteTermica', desc: 'Una ola de aire caliente lo rodea: a veces desvía los ataques, más los que le tiran algo.' },
  refrigeracion: { nombre: 'Refrigeración', ef: 'refrigeracion', desc: 'Sus ataques NORMALES se vuelven de HIELO y pegan un poco más.' },
  contraEnvidia: { nombre: 'Contra-Envidia', ef: 'contraEnvidia', desc: 'Si el rival le baja algo, sube su ATAQUE y su VELOCIDAD.' },
});
Object.assign(ESPECIES, {
  brasiolo: {
    nombre: 'Brasiolo', tipos: ['FUEGO', 'VOLADOR'], base: { ps: 45, atk: 60, def: 40, vel: 70 }, captura: 120, exp: 62,
    desc: 'el pajarito fueguero de pecho rojo que se posa en los árboles secos', evo: { nivel: 26, a: 'zorzaliente' },
    movs: [[1, 'picotazo'], [1, 'brasita'], [6, 'rasante'], [12, 'chispa'], [18, 'fogon'], [24, 'vuelo_alto']],
    sprite: [
      ['e', 16, 30, 7, 1.2, '#5a4030', 's'],
      ['p', [[20, 19], [28, 17], [27, 21]], '#4a4a52'], ['p', [[26, 16], [31, 11], [29, 18]], '#f88020', 's'], ['p', [[27, 16], [30, 13], [28, 17]], '#f8d040', 's'],
      ['r', 14, 24, 1, 5, '#3a3030'], ['r', 17, 24, 1, 5, '#3a3030'], ['r', 13, 28, 3, 1, '#3a3030'], ['r', 16, 28, 3, 1, '#3a3030'],
      ['e', 16, 19, 6.5, 6, '#5a5a66'],
      ['e', 14.5, 20, 4, 4.5, '#e03020', 's'],
      ['p', [[13, 21], [14, 17], [15, 21]], '#f8a030', 's'], ['p', [[15, 23], [16, 19], [17, 23]], '#f8a030', 's'],
      ['p', [[17, 16], [24, 18], [19, 23]], '#46464e'], ['p', [[18, 18], [22, 19], [19, 21]], '#f86020', 's'],
      ['e', 14, 11, 4.5, 4, '#5a5a66'],
      ['p', [[14, 8], [17, 3], [18, 8]], '#46464e'], ['p', [[16, 7], [19, 1], [20, 7]], '#f86020', 's'], ['p', [[17, 6], [19, 3], [19, 6]], '#f8d040', 's'],
      ['p', [[10, 11], [6, 12], [10, 13]], '#f8c040'],
      ['e', 12.5, 10, 1.4, 1.4, '#f8d040', 's'], ['d', 12, 10, '#202020'],
    ],
  },
  orcub: {
    nombre: 'Orcub', tipos: ['AGUA', 'HIELO'], base: { ps: 60, atk: 65, def: 55, vel: 55 }, captura: 90, exp: 70,
    desc: 'el ballenato ártico: juguetón, salta fuera del agua en los golfos y choca contra los témpanos para hacerse fuerte',
    evo: { nivel: 40, a: 'glaciorka' },
    movs: [[1, 'embestida'], [1, 'burbujas'], [6, 'escarcha'], [12, 'mordisco'], [18, 'chapuzon'], [24, 'granizo'], [32, 'coletazo_agua'], [38, 'tajo_glacial']],
    sprite: [
      ['e', 16, 29, 11, 1.6, '#5a90c8', 's'],
      ['p', [[15, 13], [17, 5], [20, 8], [19, 14]], '#a8d8f8'], ['p', [[16, 12], [17, 7], [19, 11]], '#e0f4ff', 's'],
      ['p', [[22, 19], [30, 14], [28, 20], [30, 26], [23, 23]], '#1a2238'],
      ['e', 15, 20, 9.5, 7, '#1a2238'],
      ['p', [[6, 21], [14, 23], [23, 21], [16, 27], [9, 26]], '#f4f8fc'],
      ['e', 9, 16, 2.8, 2.2, '#f4f8fc', 's'],
      ['e', 9, 16.5, 1.5, 1.6, '#3070d0', 's'], ['d', 9, 16, '#ffffff'],
      ['p', [[5, 20], [9, 21], [6, 22]], '#f080a0', 's'],
      ['p', [[12, 24], [8, 29], [15, 26]], '#1a2238'],
      ['d', 3, 25, '#e0f8ff'], ['d', 27, 28, '#e0f8ff'], ['d', 2, 14, '#e0f8ff'],
    ],
  },
  cintarrote: {
    nombre: 'Cintarrote', tipos: ['LUCHA', 'HADA'], base: { ps: 78, atk: 118, def: 78, vel: 112 }, captura: 45, exp: 210,
    desc: 'pelea con un boxeo acrobático y místico: teje cintas rojas de aura en sus puños y es el amuleto de la suerte de la región',
    movs: [[1, 'punetazo'], [1, 'encanto'], [6, 'pique'], [11, 'golpe_karate'], [16, 'brillo'], [22, 'danza_cintas'], [28, 'puno_suerte'], [34, 'carantona'], [40, 'zarpazo'], [47, 'golpe_devastador']],
    sprite: [
      ['e', 16, 30, 8, 1.3, '#5a4a40', 's'],
      ['p', [[20, 18], [30, 21], [28, 24], [21, 21]], '#e83838', 's'], ['p', [[11, 13], [2, 9], [3, 12], [11, 15]], '#e83838', 's'],
      ['p', [[12, 8], [8, 0], [11, 1], [14, 7]], '#f4e8d8'], ['p', [[8, 0], [11, 1], [10, 4]], '#d02828', 's'],
      ['p', [[18, 7], [21, 1], [24, 0], [20, 8]], '#f4e8d8'], ['p', [[24, 0], [21, 1], [22, 4]], '#d02828', 's'],
      ['p', [[14, 6], [16, 1], [18, 6]], '#5a3a28'],
      ['p', [[11, 20], [15, 20], [14, 28], [11, 28]], '#f0e4d4'], ['r', 11, 24, 3, 4, '#5a3a28'], ['r', 10, 25, 5, 1, '#d02828', 's'], ['e', 12, 29, 2.5, 1, '#5a3a28'],
      ['p', [[17, 20], [21, 20], [21, 28], [18, 28]], '#f0e4d4'], ['r', 18, 24, 3, 4, '#5a3a28'], ['r', 17, 25, 5, 1, '#d02828', 's'], ['e', 20, 29, 2.5, 1, '#5a3a28'],
      ['p', [[11, 18], [21, 18], [22, 24], [10, 24]], '#c02828'], ['r', 11, 20, 10, 1, '#f0c040', 's'], ['r', 12, 22, 8, 1, '#7a1818', 's'], ['d', 13, 23, '#f0c040'], ['d', 19, 23, '#f0c040'],
      ['e', 16, 15, 4.5, 4.5, '#f4e8d8'], ['p', [[15, 13], [16, 18], [17, 13]], '#5a3a28', 's'],
      ['p', [[12, 12], [7, 15], [8, 17], [12, 15]], '#f4e8d8'], ['e', 6, 16.5, 2.7, 2.4, '#6a3020'], ['r', 4, 16, 5, 1, '#e03030', 's'],
      ['p', [[20, 12], [25, 9], [26, 11], [21, 15]], '#f4e8d8'], ['e', 26.5, 9.5, 2.7, 2.4, '#6a3020'], ['r', 25, 9, 4, 1, '#e03030', 's'],
      ['p', [[11, 11], [21, 11], [19, 14], [13, 14]], '#d02828'], ['p', [[20, 12], [25, 15], [22, 16]], '#d02828'],
      ['e', 16, 8, 4, 3.6, '#f4e8d8'],
      ['p', [[12, 7], [14, 6], [15, 8]], '#d02828', 's'], ['p', [[20, 7], [18, 6], [17, 8]], '#d02828', 's'],
      ['e', 14, 8, 1, 0.9, '#c02020', 's'], ['e', 18, 8, 1, 0.9, '#c02020', 's'],
      ['e', 16, 10, 1.6, 1.1, '#ffffff', 's'], ['d', 16, 10, '#3a2020'],
    ],
  },
});
Object.assign(HAB_ESPECIE, {
  brasiolo: { n: ['cuerpoLlama'], o: 'impulso' },
  orcub: { n: ['refrigeracion', 'nadoRapido'], o: 'pielHelada' },
  cintarrote: { n: ['contraEnvidia'] },
});
for (const id of ['brasiolo', 'orcub', 'cintarrote', 'zorzaliente', 'glaciorka']) {
  const h = HAB_ESPECIE[id];
  ESPECIES[id].habs = typeof h === 'string' ? [h] : h.n;
  ESPECIES[id].habOculta = typeof h === 'string' ? null : h.o || null;
}

// =====================================================================================
// ===== FAMILIA DE COBIJOSO (diapositivas 30-33 de la presentación de Felipe, 04/12/2026) =====
// Trapoillo (trapo fantasma, base) → Tapizor (alfombra voladora) → Cobijoso o Almohadonf.
// La presentación dice "elegí tu camino": como el juego no tiene ataque especial, si el ATAQUE de
// Tapizor es más alto que su DEFENSA se vuelve COBIJOSO (atacante rápido); si no, ALMOHADONF (tanque).
// =====================================================================================
Object.assign(ESPECIES, {
  trapoillo: {
    nombre: 'Trapoillo', tipos: ['NORMAL', 'FANTASMA'], base: { ps: 45, atk: 50, def: 45, vel: 55 }, captura: 190, exp: 58,
    desc: 'un trapo viejo y emparchado que cobró vida con energía fantasmal; no tiene cuerpo ni cabeza',
    evo: { nivel: 22, a: 'tapizor' },
    movs: [[1, 'embestida'], [1, 'susto'], [5, 'silbido'], [10, 'pique'], [16, 'alarido']],
    sprite: [
      ['e', 16, 31, 9, 1.2, '#4a3a60', 's'],
      ['e', 8, 22, 5, 3, '#b8a8e8', 's'], ['e', 25, 23, 5, 3, '#b8a8e8', 's'], // niebla
      ['p', [[11, 4], [21, 4], [24, 9], [30, 14], [28, 17], [24, 15], [26, 29], [22, 26], [19, 30], [16, 27], [12, 30], [9, 26], [6, 29], [8, 15], [4, 17], [2, 14], [8, 9]], '#e8dcc0'],
      ['p', [[11, 4], [21, 4], [19, 7], [13, 7]], '#8a7a60'], // agujero de arriba (sin cabeza)
      ['r', 18, 20, 5, 5, '#6878a8'], ['r', 19, 21, 3, 1, '#c84040', 's'], ['r', 19, 23, 3, 1, '#c84040', 's'], // parches
      ['r', 9, 21, 4, 4, '#8a98b8'], ['r', 22, 10, 3, 3, '#a87850'],
      ['e', 12, 14, 3, 3, '#ffffff', 's'], ['e', 12, 14, 1.3, 1.3, '#202020', 's'],
      ['p', [[17, 14], [22, 13], [22, 15]], '#202020', 's'], // ojo guiñado
      ['r', 6, 18, 1, 4, '#c0c0c8', 's'], ['d', 6, 17, '#c0c0c8'], // alfiler de gancho
      ['d', 14, 26, '#8a7a60'], ['d', 18, 28, '#8a7a60'], ['d', 10, 12, '#a89878'],
    ],
  },
  tapizor: {
    nombre: 'Tapizor', tipos: ['NORMAL', 'FANTASMA'], base: { ps: 60, atk: 75, def: 70, vel: 85 }, captura: 90, exp: 125,
    desc: 'una alfombra vieja que flota en las casas abandonadas, con ojos que brillan en la oscuridad',
    evo: { nivel: 38, a: 'cobijoso', alt: 'almohadonf' },
    movs: [[1, 'embestida'], [1, 'susto'], [5, 'silbido'], [10, 'pique'], [16, 'alarido'], [24, 'envoltura'], [32, 'luz_mala']],
    sprite: [
      ['e', 16, 31, 12, 1.2, '#3a2a50', 's'],
      ['e', 6, 24, 6, 2.5, '#a888e0', 's'], ['e', 26, 8, 4, 2, '#a888e0', 's'], // estela fantasma
      ['p', [[1, 18], [7, 12], [14, 14], [21, 9], [28, 11], [31, 17], [26, 22], [19, 20], [12, 24], [5, 23]], '#c8a878'],
      ['p', [[4, 18], [8, 15], [14, 17], [21, 12], [27, 14], [28, 17], [24, 19], [19, 17], [12, 21], [6, 20]], '#a87048'],
      ['p', [[9, 17], [13, 18], [11, 20]], '#5a6aa0', 's'], ['p', [[16, 15], [20, 14], [19, 17]], '#5a6aa0', 's'], // dibujos de la alfombra
      ['r', 10, 19, 3, 3, '#506850'], // parche
      ['e', 23, 15, 2.2, 1.8, '#d8b8ff', 's'], ['e', 28, 14, 2.2, 1.8, '#d8b8ff', 's'],
      ['e', 23, 15, 1, 0.9, '#7040e0', 's'], ['e', 28, 14, 1, 0.9, '#7040e0', 's'],
      // flecos
      ['r', 2, 23, 1, 3, '#e8d8b0', 's'], ['r', 5, 24, 1, 3, '#e8d8b0', 's'], ['r', 8, 24, 1, 3, '#e8d8b0', 's'], ['r', 11, 25, 1, 3, '#e8d8b0', 's'],
      ['r', 29, 20, 1, 3, '#e8d8b0', 's'], ['r', 26, 22, 1, 3, '#e8d8b0', 's'], ['r', 23, 21, 1, 3, '#e8d8b0', 's'],
    ],
  },
  almohadonf: {
    nombre: 'Almohadonf', tipos: ['NORMAL', 'FANTASMA'], base: { ps: 115, atk: 60, def: 125, vel: 50 }, captura: 45, exp: 190,
    desc: 'un espíritu que vive en los almohadones olvidados: ofrece un descanso eterno y una defensa irrompible',
    movs: [[1, 'embestida'], [1, 'susto'], [6, 'bolita'], [12, 'pique'], [18, 'alarido'], [26, 'envoltura'], [34, 'relajo'], [42, 'luz_mala'], [48, 'payada']],
    sprite: [
      ['e', 16, 30, 12, 1.4, '#4a3a60', 's'],
      ['e', 4, 12, 4, 3, '#c8b8f0', 's'], ['e', 28, 22, 4, 3, '#c8b8f0', 's'], ['e', 26, 6, 3, 2, '#c8b8f0', 's'], // niebla
      ['p', [[4, 7], [16, 9], [28, 6], [26, 18], [28, 29], [16, 26], [4, 29], [6, 18]], '#7a2838'],
      ['p', [[7, 10], [16, 12], [25, 9], [23, 18], [25, 26], [16, 23], [7, 26], [9, 18]], '#f0e4c8'],
      ['p', [[12, 12], [20, 12], [21, 16], [16, 15], [11, 16]], '#d8a040', 's'], // bordado dorado
      ['p', [[3, 5], [6, 7], [4, 8]], '#d8a040', 's'], ['p', [[29, 4], [27, 7], [26, 5]], '#d8a040', 's'], // borlas
      ['p', [[3, 31], [5, 28], [6, 30]], '#d8a040', 's'], ['p', [[29, 31], [27, 28], [26, 30]], '#d8a040', 's'],
      ['e', 12, 18, 2.6, 2.8, '#b890f8', 's'], ['e', 20, 18, 2.6, 2.8, '#b890f8', 's'],
      ['e', 12, 18, 1.2, 1.4, '#5020a0', 's'], ['e', 20, 18, 1.2, 1.4, '#5020a0', 's'],
      ['d', 11, 17, '#ffffff'], ['d', 19, 17, '#ffffff'],
      ['p', [[13, 22], [16, 23], [19, 22], [19, 23], [16, 24], [13, 23]], '#3a2040', 's'], // sonrisa
    ],
  },
});
Object.assign(HABILIDADES, {
  mudar: { nombre: 'Mudar', ef: 'mudar', desc: 'Cambia de tela: a veces se saca el VENENO de encima al final del turno.' },
  allanamiento: { nombre: 'Allanamiento', ef: 'allanamiento', desc: 'Se cuela por cualquier rendija: sus golpes no miran la DEFENSA subida del rival.' },
  mantaProtectora: { nombre: 'Manta Protectora', ef: 'mantaProtectora', desc: 'Una manta de espíritu lo cubre: recibe un 20% menos de daño.' },
});
Object.assign(HAB_ESPECIE, {
  trapoillo: { n: ['mudar'], o: 'allanamiento' },
  tapizor: { n: ['mudar'], o: 'allanamiento' },
  almohadonf: { n: ['mantaProtectora'], o: 'allanamiento' },
});
for (const id of ['trapoillo', 'tapizor', 'almohadonf']) {
  const h = HAB_ESPECIE[id];
  ESPECIES[id].habs = h.n;
  ESPECIES[id].habOculta = h.o || null;
}

// ===== BOLITÁN y BLINDÓPODO (diseño de Felipe, diapositivas 38 y 39, 07/12/2026) =====
// Bolitán: bicho bolita de chapa vieja. Evoluciona al 26 en Blindópodo (Bicho/Acero), el tanque-rueda.
// Dibujos de Felipe pasados a pixel-art (img/bolitan.png, img/blindopodo.png, img/blindopodo_espalda.png).
MOVS.rueda_blindada = { nombre: 'Rueda Blindada', tipo: 'ACERO', pot: 80, prec: 100, pp: 15, subeDef: true, ruedaBlindada: true };
HABILIDADES.corazaHumeda = { nombre: 'Coraza Húmeda', ef: 'corazaHumeda', desc: 'La humedad de su caparazón le baja a la mitad el daño de Fuego (y mucho más con lluvia o nieve).' };
Object.assign(ESPECIES, {
  bolitan: {
    nombre: 'Bolitán', tipos: ['BICHO'], base: { ps: 50, atk: 55, def: 85, vel: 40 }, captura: 190, exp: 62,
    desc: 'el bicho bolita de chapa vieja: vive bajo las piedras húmedas y si se asusta se enrolla y rueda cuesta abajo',
    evo: { nivel: 26, a: 'blindopodo' },
    movs: [[1, 'embestida'], [1, 'bolita'], [5, 'aguijon'], [9, 'revolcon'], [13, 'garra_metal'], [17, 'picadura'], [21, 'mordisco'], [25, 'reflejo']],
    sprite: [['e', 16, 20, 10, 8, '#a8b0b8']],
  },
  blindopodo: {
    nombre: 'Blindópodo', tipos: ['BICHO', 'ACERO'], base: { ps: 85, atk: 110, def: 140, vel: 60 }, captura: 45, exp: 225,
    desc: 'el bicho bolita blindado: enrollado, las placas de su lomo engranan como una rueda y tritura rocas a más de 100 km/h',
    movs: [[1, 'embestida'], [1, 'bolita'], [5, 'aguijon'], [9, 'revolcon'], [13, 'garra_metal'], [17, 'picadura'], [21, 'mordisco'], [25, 'reflejo'], [26, 'rueda_blindada'], [34, 'cabeza_hierro'], [42, 'aguijon_dragon'], [50, 'martillo_forja']],
    sprite: [['e', 16, 20, 12, 8, '#7a8a90']],
  },
});
Object.assign(HAB_ESPECIE, {
  bolitan: { n: ['impulso'], o: 'robustez' },
  blindopodo: { n: ['impulso'], o: 'corazaHumeda' },
});
for (const id of ['bolitan', 'blindopodo']) {
  const h = HAB_ESPECIE[id];
  ESPECIES[id].habs = h.n;
  ESPECIES[id].habOculta = h.o || null;
}

// ===== LUMIFAE (pedido de Felipe, 07/12/2026) =====
// Faeve evoluciona con la PIEDRA TRUENO en Lumifae: Eléctrico/Hada, todo ATAQUE y VELOCIDAD.
// Eléctrico/Hada solo es débil a VENENO y TIERRA. El nombre sale de la historia de la presentación.
Object.assign(ESPECIES, {
  lumifae: {
    nombre: 'Lumifae', tipos: ['ELECTRICO', 'HADA'], base: { ps: 65, atk: 115, def: 60, vel: 125 }, captura: 45, exp: 165,
    desc: 'el zorrito de pelaje neón que eriza la cola y suelta chispas rosadas y amarillas',
    movs: [[1, 'aranazo'], [1, 'encanto'], [6, 'brillo'], [12, 'chispazo'], [18, 'puno_voltio'], [24, 'polvo_lunar'], [30, 'danza_espada'], [36, 'patada_voltio'], [42, 'carantona'], [50, 'trueno']],
    sprite: [
      ['p', [[20, 20], [27, 13], [26, 17], [31, 11], [28, 22], [23, 25]], '#f8e040'], ['p', [[23, 19], [28, 15], [27, 21]], '#ff9ad8', 'c'], // cola de rayo
      ['r', 10, 23, 3, 7, '#d8a020'], ['r', 18, 23, 3, 7, '#d8a020'],
      ['e', 15, 21, 8, 5, '#f8d838'],
      ['e', 14, 23, 5, 2.5, '#fff8d0', 's'],
      ['e', 9, 15, 5, 4.5, '#ff80c8'], // melena neón
      ['e', 7, 13, 4, 3.5, '#f8d838'],
      ['p', [[0, 14], [4, 12], [4, 16]], '#f8d838'],
      ['p', [[5, 10], [5, 3], [9, 9]], '#f8d838'], ['p', [[6, 9], [6, 5], [8, 9]], '#ff80c8', 'c'],
      ['r', 4, 12, 2, 1.4, '#30a0f8'], ['d', 4, 11, '#ffffff'],
      ['d', 2, 6, '#ffff80'], ['d', 13, 4, '#ff9ad8'], ['d', 29, 6, '#ffff80'], ['d', 24, 29, '#ff9ad8'], // chispas
    ],
  },
});
ESPECIES.faeve.evoPiedra = Object.assign({}, ESPECIES.faeve.evoPiedra, { piedraTrueno: 'lumifae' });
OBJETOS.piedraTrueno.desc = 'Una piedra con un rayo adentro. Hace evolucionar a DYNACORE y a FAEVE (en LUMIFAE).';
HAB_ESPECIE.lumifae = { n: ['veloEspejismo', 'electromotor'], o: 'impulso' };
for (const id of ['lumifae']) {
  const h = HAB_ESPECIE[id];
  ESPECIES[id].habs = h.n;
  ESPECIES[id].habOculta = h.o || null;
}

// =====================================================================================
// ===== ZORRÁNIMA → ZORROVELO y AMULÉTRON (diseños de Felipe, 17/12/2026) =====
// =====================================================================================
// Nombres, tipos, habilidades y mecánicas: de Felipe. Estadísticas, niveles de los movimientos y dibujos: elegidos por Claude.
// Las reglas de batalla están en js/amuletron.js (posturas, ilusión, maleficio, sustituto, deseo, tóxico).
// Dibujos: tools/dibujos_dic17.js → img/*.png
Object.assign(MOVS, {
  espejismo_astral: { nombre: 'Espejismo Astral', tipo: 'FANTASMA', pot: 90, prec: 100, pp: 10, espejismo: true, desc: 'Nunca es "poco eficaz".' },
  moneda_escudo: { nombre: 'Moneda Escudo', tipo: 'ACERO', pot: 0, prec: 100, pp: 10, prio: 4, ef: 'escudoMoneda', propio: true, desc: 'Frena todo menos sus debilidades.' },
  moneda_bala: { nombre: 'Moneda Bala', tipo: 'ACERO', pot: 70, prec: 100, pp: 20, desc: 'Pasa a MODO ATAQUE.' },
  recuperacion: { nombre: 'Recuperación', tipo: 'NORMAL', pot: 0, prec: 100, pp: 10, ef: 'cura', propio: true },
  deseo: { nombre: 'Deseo', tipo: 'NORMAL', pot: 0, prec: 100, pp: 10, ef: 'deseo', propio: true, desc: 'Cura la mitad en el turno que viene.' },
  sustituto: { nombre: 'Sustituto', tipo: 'NORMAL', pot: 0, prec: 100, pp: 10, ef: 'sustituto', propio: true, desc: 'Da 1/4 de PS y arma un muñeco.' },
  toxico: { nombre: 'Tóxico', tipo: 'VENENO', pot: 0, prec: 90, pp: 10, ef: 'toxico', desc: 'Envenena, y duele más cada turno.' },
});
Object.assign(HABILIDADES, {
  realidadAlternativa: { nombre: 'Realidad Alternativa', ef: 'realidadAlternativa', desc: 'Se disfraza de la última criatura del equipo. Mientras dura, FANTASMA, SINIESTRO, PSÍQUICO y HADA pegan 30% más.' },
  estadoInestado: { nombre: 'Estado Inestado', ef: 'estadoInestado', desc: 'Los problemas de estado, como el VENENO, no le hacen nada.' },
  ensamblajeTactico: { nombre: 'Ensamblaje Táctico', ef: 'ensamblajeTactico', desc: 'MODO DESCANSO: mucha DEFENSA. MODO ATAQUE: mucho ATAQUE y VELOCIDAD. Cambia según el movimiento.' },
  amuletoSuerte: { nombre: 'Amuleto de la Suerte', ef: 'amuletoSuerte', desc: 'Si le quieren bajar algo, le sube. Inmune a los problemas de estado y a los ataques FANTASMA.' },
  maleficio: { nombre: 'Maleficio Ingrávido', ef: 'maleficio', desc: 'Inmune a LUCHA. La mitad de las veces, el ataque que recibe queda anulado por 3 turnos.' },
});
HABILIDADES.focoInterno.desc = 'Nada lo distrae: no le hace efecto la Intimidación y, si le pegan un golpe muy eficaz, se vuelve más rápido.';
Object.assign(ESPECIES, {
  zorranima: {
    nombre: 'Zorránima', tipos: ['NORMAL', 'FANTASMA'], base: { ps: 48, atk: 68, def: 48, vel: 78 }, captura: 75, exp: 80,
    desc: 'el zorrito visión: su collar de neblina imita a otras criaturas para engañar a los que lo persiguen',
    evo: { nivel: 36, a: 'zorrovelo', zorro: true, nota: 'de noche y con otra criatura última en el equipo' },
    movs: [[1, 'aranazo'], [1, 'susto'], [6, 'pique'], [12, 'silbido'], [17, 'mordisco'], [22, 'alarido'], [28, 'emboscada'], [34, 'vision'], [42, 'envoltura']],
    sprite: [['e', 16, 18, 10, 9, '#ececf4']],
  },
  zorrovelo: {
    nombre: 'Zorrovelo', tipos: ['NORMAL', 'FANTASMA'], base: { ps: 70, atk: 120, def: 65, vel: 112 }, captura: 45, exp: 190,
    desc: 'el espejismo austral: teje una realidad de mentira en las encrucijadas donde aparece la Luz Mala',
    movs: [[1, 'aranazo'], [1, 'susto'], [6, 'pique'], [12, 'silbido'], [17, 'mordisco'], [22, 'alarido'], [28, 'emboscada'], [34, 'vision'], [36, 'espejismo_astral'], [43, 'polvo_lunar'], [50, 'noche_cerrada'], [58, 'danza_espada']],
    sprite: [['e', 16, 18, 10, 12, '#ececf4']],
  },
  amuletron: {
    nombre: 'Amulétron', tipos: ['ACERO', 'HADA'], base: { ps: 70, atk: 85, def: 88, vel: 72 }, captura: 45, exp: 180, habFija: 'ensamblajeTactico',
    desc: 'el amuleto de la BUENA SUERTE: plata pulida y una cinta roja; cerrado es un medallón, abierto es un cíborg',
    movs: [[1, 'moneda_escudo'], [1, 'moneda_bala']],
    sprite: [['e', 16, 18, 12, 12, '#e4eaf4']],
  },
  amuletron_mala: {
    nombre: 'Amulétron Mufa', tipos: ['ACERO', 'SINIESTRO'], base: { ps: 70, atk: 85, def: 88, vel: 72 }, captura: 45, exp: 180, habFija: 'ensamblajeTactico',
    desc: 'el amuleto de la MALA SUERTE: acero negro oxidado, cadenas rotas y un ojo violeta en el centro',
    movs: [[1, 'moneda_escudo'], [1, 'moneda_bala']],
    sprite: [['e', 16, 18, 12, 12, '#565264']],
  },
});
// AMULÉTRON: los movimientos 1 y 2 son fijos (Moneda Escudo y Moneda Bala). El 3 y el 4 cambian con la postura:
// d = set de MODO DESCANSO, a = set de MODO ATAQUE. Cada opción: [nivel, movimiento]. Se eligen en EQUIPO → MOVIMIENTOS.
const _DEF_AMU = [[1, 'recuperacion'], [1, 'toxico'], [1, 'deseo'], [1, 'sustituto']];
const SETS_AMULETRON = {
  amuletron: { d: _DEF_AMU, a: [[1, 'brillo'], [20, 'polvo_lunar'], [44, 'resplandor'], [1, 'garra_metal'], [25, 'puno_hielo'], [30, 'puno_voltio'], [48, 'cabeza_hierro'], [56, 'terremoto']], tipo: 'HADA' },
  amuletron_mala: { d: _DEF_AMU, a: [[1, 'mordisco'], [20, 'emboscada'], [44, 'tajo_abisal'], [54, 'garra_eclipse'], [1, 'garra_metal'], [30, 'tajo_espectral'], [48, 'cabeza_hierro'], [56, 'terremoto']], tipo: 'SINIESTRO' },
};
for (const [id, s] of Object.entries(SETS_AMULETRON)) // así se ven en el REGISTRO
  ESPECIES[id].movs = [...ESPECIES[id].movs, ...s.d, ...s.a].sort((x, y) => x[0] - y[0]);
function esAmuletron(m) { return !!m && !!SETS_AMULETRON[m.id]; }
function armarAmuletron(m) {
  const s = SETS_AMULETRON[m.id], nuevo = id => ({ id, pp: MOVS[id].pp });
  const puede = s.a.filter(([nv]) => nv <= m.nivel).map(x => x[1]);
  const propio = puede.filter(k => MOVS[k].tipo === s.tipo).pop(), otro = puede.filter(k => MOVS[k].tipo !== s.tipo).pop();
  m.modo = 'd';
  m.movs = ['moneda_escudo', 'moneda_bala', 'recuperacion', 'toxico'].map(nuevo);
  m.otroSet = [propio, otro].map(nuevo); // el set de la otra postura (ahora, el de ATAQUE)
}
// Cambia los movimientos 3 y 4 por los de la otra postura, guardando los PP
function ponerModoAmuletron(m, modo) {
  if (!esAmuletron(m) || m.modo === modo) return false;
  const guardo = m.movs.slice(2, 4);
  m.movs = [m.movs[0], m.movs[1], ...m.otroSet];
  m.otroSet = guardo; m.modo = modo;
  return true;
}
Object.assign(HAB_ESPECIE, {
  zorranima: { n: ['realidadAlternativa', 'estadoInestado'], o: 'focoInterno' },
  zorrovelo: { n: ['realidadAlternativa', 'estadoInestado'], o: 'focoInterno' },
  amuletron: { n: ['amuletoSuerte'] }, amuletron_mala: { n: ['maleficio'] },
});
for (const id of ['zorranima', 'zorrovelo', 'amuletron', 'amuletron_mala']) {
  const h = HAB_ESPECIE[id];
  ESPECIES[id].habs = h.n;
  ESPECIES[id].habOculta = h.o || null;
}
