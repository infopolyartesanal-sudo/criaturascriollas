'use strict';
// ===== Reproductor de la serie =====
const W = 1280, H = 720;
const lienzo = document.getElementById('lienzo');
const c = lienzo.getContext('2d');

// ---------- voces ----------
const VOZ = {
  activa: true, vozM: null, vozF: null, mReal: false,
  elegir() {
    if (!('speechSynthesis' in window)) { this.activa = false; return; }
    const vs = speechSynthesis.getVoices().filter((v) => v.lang && v.lang.replace('_', '-').toLowerCase().startsWith('es'));
    const rank = (v) => (/natural|online|neural|premium|enhanced/i.test(v.name) ? 100 : 0) + (/-AR/i.test(v.lang.replace('_', '-')) ? 30 : /419|US|MX/i.test(v.lang) ? 12 : 0);
    vs.sort((a, b) => rank(b) - rank(a));
    const M = /tom[aá]s|diego|jorge|juan|ra[uú]l|pablo|[aá]lvaro|carlos|enrique|gonzalo|jos[eé]|lorenzo|alonso|dar[ií]o|federico|mateo|andr[eé]s|gerardo|male\b|hombre/i;
    const F = /elena|helena|laura|sabina|paulina|m[oó]nica|dalia|elvira|luc[ií]a|paloma|isabel|camila|valentina|francisca|marisol|ximena|female|mujer|google/i;
    const m = vs.find((v) => M.test(v.name));
    this.mReal = !!m;
    this.vozM = m || vs.find((v) => !F.test(v.name)) || vs[0] || null;
    this.vozF = vs.find((v) => F.test(v.name) && !M.test(v.name)) || vs[0] || null;
  },
  decir(txt, cfg, alTerminar) {
    if (!this.activa || !('speechSynthesis' in window)) { alTerminar && alTerminar(); return null; }
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(txt.replace(/[«»¡¿*]/g, '').replace(/\.\.\./g, ','));
      const mujer = cfg.genero === 'f';
      const v = mujer ? this.vozF : this.vozM;
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-AR';
      let pitch = cfg.pitch;
      if (!mujer && !this.mReal) pitch *= 0.78; // sin voz de varón: más grave para que no suene aniñada
      u.pitch = Math.max(0.1, Math.min(2, pitch)); u.rate = cfg.rate; u.volume = 1;
      u.onend = () => alTerminar && alTerminar();
      u.onerror = () => alTerminar && alTerminar();
      speechSynthesis.speak(u);
      return u;
    } catch (e) { alTerminar && alTerminar(); return null; }
  },
  callar() { try { 'speechSynthesis' in window && speechSynthesis.cancel(); } catch (e) { /* nada */ } },
};
if ('speechSynthesis' in window) { VOZ.elegir(); speechSynthesis.onvoiceschanged = () => VOZ.elegir(); }
const VOCES_EXTRA = { narrador: { nombre: 'Narrador', voz: { pitch: 0.9, rate: 0.95 }, color: '#ffe9a8' }, locutor: { nombre: 'Locutor', voz: { pitch: 0.75, rate: 1.1 }, color: '#ffd070' }, felipePiensa: { nombre: 'Felipe (pensando)', voz: { pitch: 1.05, rate: 0.95 }, color: '#bfe4ff' } };

// ---------- estado de la escena ----------
function estadoNuevo() {
  return {
    fondo: 'negro', hora: 'dia', paisaje: null,
    actores: {}, cam: { x: 640, y: 360, z: 1 }, camTw: null,
    sub: null, tarjeta: null, banner: null, flash: 0, sacudida: 0, rayos: 0, rayosCol: 'rgba(255,255,255,0.55)',
    negro: 0, negroTw: null, orbitaOn: false, orbAng: 0, orbTw: null, impacto: 0, part: [], efectos: [], intro: null, eyecatch: null, creditos: null, letterbox: 0, tinte: null, ta: 0,
  };
}
let E = estadoNuevo();

const R = { guion: [], marcas: [], caps: [], total: 0, i: 0, reloj: 0, tocando: false, modo: 'menu', esperaVoz: false, vozFin: true, vozLimite: 0, musica: null, titulo: '' };

// ---------- duración de cada orden ----------
function durOrden(o) {
  switch (o.k) {
    case 'dice': return o.d || (1.6 + o.txt.length * 0.066);
    case 'grito': return o.d || 1.7;
    case 'esp': return o.d;
    case 'mover': return o.espera ? o.d : 0;
    case 'cam': return o.espera ? o.d : 0;
    case 'foco': return o.espera ? o.d : 0;
    case 'orbita': return o.espera ? o.d : 0;
    case 'mover3': return o.espera ? o.d : 0;
    case 'ataque': return o.d || 2.6;
    case 'tarjeta': return o.d;
    case 'intro': return INTROS[o.n].dur;
    case 'fundido': return o.espera === false ? 0 : o.d;
    case 'eyecatch': return o.d || 5;
    case 'creditos': return o.d || 40;
    default: return 0;
  }
}
function prepararGuion(g, titulo) {
  R.guion = g; R.titulo = titulo; R.marcas = []; R.caps = [];
  let t = 0;
  g.forEach((o) => { R.marcas.push(t); if (o.k === 'capitulo') R.caps.push({ t, titulo: o.titulo }); t += durOrden(o); });
  R.total = t;
}

// ---------- cámara 3D alrededor del campo de batalla ----------
function proy(X, Z, th) {
  const co = Math.cos(th), si = Math.sin(th), xr = X * co - Z * si, zr = X * si + Z * co;
  const d = Math.max(0.6, 7 - zr), k = 700 / d;
  return { x: 640 + xr * k * 1.4, y: 300 + 2.6 * k, k: k / 100, d };
}
function cerroPeriodico(c, y, col, amp, fase, ancho) {
  c.fillStyle = col; c.beginPath(); c.moveTo(0, 900);
  for (let x = 0; x <= ancho; x += 30) c.lineTo(x, y - amp * (0.55 + 0.45 * Math.sin(x * TAU / ancho * 3 + fase) * Math.cos(x * TAU / ancho * 2 + fase * 0.5)));
  c.lineTo(ancho, 900); c.closePath(); c.fill();
}
FONDOS_DIB.duelo3d = function (c, cam, t, hora) {
  const th = E.orbAng || 0, ANCHO = 2600;
  const off = (((-th * 1000) % ANCHO) + ANCHO) % ANCHO;
  c.save(); c.translate(-off - ANCHO, 0);
  for (let i = 0; i < 3; i++) { cerroPeriodico(c, 300, '#9cc0d0', 46, 1, ANCHO); cerroPeriodico(c, 312, '#86b874', 26, 3, ANCHO); c.translate(ANCHO, 0); }
  c.restore();
  const g = c.createLinearGradient(0, 300, 0, 720); g.addColorStop(0, '#8cc868'); g.addColorStop(1, '#4e9a36');
  c.fillStyle = g; c.fillRect(-2000, 306, 6000, 2000);
  // objetos lejanos: laboratorio y árboles alrededor
  const lejos = [{ t: 'lab', X: 0, Z: -13 }];
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + 0.2; lejos.push({ t: 'arbol', X: Math.cos(a) * 11, Z: Math.sin(a) * 11 }); }
  lejos.map((o) => ({ ...o, P: proy(o.X, o.Z, th) })).filter((o) => o.P.d > 4.5).sort((a, b) => b.P.d - a.P.d).forEach((o) => {
    if (o.t === 'lab') casa(c, o.P.x, o.P.y, o.P.k * 2.4, '#eef4ff', '#3e6ab8', '#5a6a7a', 'LABORATORIO CEIBO');
    else { c.save(); c.translate(o.P.x, o.P.y); c.scale(o.P.k * 1.6, o.P.k * 1.6); cel(c, poli([[-14, 0], [-10, -90], [10, -90], [14, 0]]), '#7a5a3e', 4, 0); cel(c, elip(0, -130, 70, 60), '#3f8a3a', 10, 8); c.restore(); }
  });
  // campo de tierra con líneas
  const circulo = (r, n = 48) => { const pts = []; for (let i = 0; i <= n; i++) { const a = i * TAU / n; pts.push(proy(Math.cos(a) * r, Math.sin(a) * r, th)); } return pts; };
  c.fillStyle = '#cfae7c'; c.beginPath(); circulo(3.6).forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 5; c.lineJoin = 'round';
  c.beginPath(); circulo(3.2).forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.stroke();
  c.beginPath(); circulo(0.6, 24).forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.stroke();
  c.beginPath(); for (let i = 0; i <= 10; i++) { const p = proy(0, -3.2 + i * 0.64, th); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); } c.stroke();
};

function proyectarActores(ahora) {
  if (!E.orbitaOn) return;
  const th = E.orbAng, co = Math.cos(th), si = Math.sin(th);
  for (const k in E.actores) {
    const a = E.actores[k]; if (!a.p3) continue;
    if (a.p3tw) {
      a.p3 = [valTw(a.p3tw.X, ahora), valTw(a.p3tw.Z, ahora)];
      const kk = suave((ahora - a.p3tw.X.t0) / Math.max(0.001, a.p3tw.X.d));
      a.saltoTw = a.p3tw.salto ? Math.sin(kk * Math.PI) * a.p3tw.salto : 0;
      if (ahora >= a.p3tw.X.t0 + a.p3tw.X.d) { a.p3tw = null; a.saltoTw = 0; }
    }
    const P = proy(a.p3[0], a.p3[1], th);
    a.x = P.x; a.y = P.y; a.s = a.s0 * P.k;
    const fxr = a.fx * co - a.fz * si;
    if (fxr < -0.05) a.flip = true; else if (fxr > 0.05) a.flip = false;
  }
}
// ---------- tweens ----------
const suave = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
function tw(desde, hasta, t0, d) { return { desde, hasta, t0, d }; }
function valTw(T, ahora) { if (!T) return null; const k = T.d <= 0 ? 1 : suave((ahora - T.t0) / T.d); return T.desde + (T.hasta - T.desde) * k; }

function cabezaDe(a) {
  if (a.tipo === 'p') { const P = PERS[a.ref]; return { x: a.x + (a.flip ? -3 : 3) * a.s, y: a.y + a.s * cabezaY(P) }; }
  const cd = typeof cabezaDibujoFelipe === 'function' && cabezaDibujoFelipe(a); if (cd) return cd;
  const sc = [1, 1.3, 1.75][ESPECIES_SERIE[a.ref].e] || 1;
  return { x: a.x + (a.flip ? -30 : 30) * a.s * sc, y: a.y - a.s * sc * 78 };
}

// ---------- ejecutar órdenes ----------
function ejecutar(o, rapido) {
  const ahora = R.reloj;
  switch (o.k) {
    case 'fondo': E.fondo = o.f; E.hora = o.hora || 'dia'; E.paisaje = o.p || null; E.part = []; E.efectos = []; if (o.limpiar !== false) E.actores = {}; break;
    case 'actor': {
      const a = E.actores[o.id] || { id: o.id, x: 640, y: 600, s: 1, flip: false, pose: 'normal', expr: 'normal', semilla: Math.random() * 10 };
      Object.assign(a, o); a.ref = o.ref || a.ref || o.id; a.tipo = o.tipo || a.tipo || (PERS[a.ref] ? 'p' : 'c');
      delete a.k; a.tw = null; E.actores[o.id] = a; break;
    }
    case 'quitar': delete E.actores[o.id]; break;
    case 'set': { const a = E.actores[o.id]; if (a) Object.assign(a, o.o); break; }
    case 'mover': {
      const a = E.actores[o.id]; if (!a) break;
      if (o.pose) a.pose = o.pose;
      if (o.flip !== undefined) a.flip = o.flip;
      if (o.z !== undefined) a.z = o.z;
      if (rapido || o.d <= 0) { a.x = o.x; a.y = o.y ?? a.y; if (o.s) a.s = o.s; if (o.poseFin) a.pose = o.poseFin; a.tw = null; }
      else a.tw = { x: tw(a.x, o.x, ahora, o.d), y: tw(a.y, o.y ?? a.y, ahora, o.d), s: o.s ? tw(a.s, o.s, ahora, o.d) : null, salto: o.salto || 0, poseFin: o.poseFin };
      break;
    }
    case 'cam': if (rapido || !o.d) { E.cam = { x: o.x, y: o.y, z: o.z }; E.camTw = null; } else E.camTw = { x: tw(E.cam.x, o.x, ahora, o.d), y: tw(E.cam.y, o.y, ahora, o.d), z: tw(E.cam.z, o.z, ahora, o.d) }; break;
    case 'foco': {
      const a = E.actores[o.id]; if (!a) break;
      proyectarActores(ahora);
      const fin = a.tw ? { x: a.tw.x.hasta, y: a.tw.y.hasta } : a;
      const cab = cabezaDe({ ...a, x: fin.x, y: fin.y });
      const esP = a.tipo === 'p', z = (o.z || 2.3) * (esP ? 1.25 : 1);
      const dest = { x: cab.x + (o.dx || 0), y: cab.y + (esP ? 52 * a.s * (2.9 / z) : 70 * Math.min(1.3, a.s) / (z / 2.3)) + (o.dy || 0), z };
      ejecutar({ k: 'cam', ...dest, d: o.d || 0 }, rapido); break;
    }
    case 'dice': {
      if (o.expr) { const a = E.actores[o.q]; if (a) a.expr = o.expr; }
      if (o.c && E.actores[o.q]) ejecutar({ k: 'foco', id: o.q, z: o.c === 1 ? 2.3 : o.c === 2 ? 1.55 : o.c, d: 0 }, true);
      const P = PERS[(E.actores[o.q] || {}).ref] || PERS[o.q] || VOCES_EXTRA[o.q] || ESPECIES_SERIE[o.q] || VOCES_EXTRA.narrador;
      const nombre = o.nombre || P.nombre;
      E.sub = { q: o.q, nombre, txt: o.txt, color: P.color || '#fff', t0: ahora, fin: ahora + durOrden(o) };
      for (const k in E.actores) E.actores[k].habla = (k === o.q);
      if (!rapido) {
        R.esperaVoz = true; R.vozFin = false; R.vozLimite = durOrden(o) * 2.2 + 2.5;
        const cfg = (P.voz) || { pitch: 1, rate: 1 };
        VOZ.decir(o.txt, cfg, () => { R.vozFin = true; });
        if (!VOZ.activa) R.vozFin = true;
      }
      break;
    }
    case 'grito': {
      const a = E.actores[o.id]; const sp = ESPECIES_SERIE[a ? a.ref : o.id];
      E.sub = { q: o.id, nombre: sp ? sp.nombre : o.id, txt: o.txt || sp.grito, color: sp ? sp.color : '#fff', t0: ahora, fin: ahora + durOrden(o) };
      for (const k in E.actores) E.actores[k].habla = (k === o.id);
      if (a) a.saltoGrito = ahora;
      if (!rapido) AUDIO.sfx('grito', sp ? sp.tono : 1);
      break;
    }
    case 'callar': E.sub = null; for (const k in E.actores) E.actores[k].habla = false; break;
    case 'sfx': if (!rapido) AUDIO.sfx(o.n, ...(o.a || [])); break;
    case 'musica': R.musica = o.n ? { n: o.n, t0: ahora, vol: o.vol || 1 } : null; if (!rapido) ponerMusica(); break;
    case 'fx': fx(o, rapido); break;
    case 'ataque': if (!rapido) ataque(o); break;
    case 'tarjeta': E.tarjeta = { ...o, t0: ahora }; break;
    case 'sinTarjeta': E.tarjeta = null; break;
    case 'fundido': if (rapido || !o.d) { E.negro = o.a; E.negroTw = null; } else E.negroTw = tw(E.negro, o.a, ahora, o.d); break;
    case 'intro': E.intro = { n: o.n, t0: ahora }; R.musica = { n: 'INTRO' + o.n, t0: ahora, vol: 1, unaVez: true }; if (!rapido) ponerMusica(); break;
    case 'finIntro': E.intro = null; break;
    case 'eyecatch': E.eyecatch = { t0: ahora, d: o.d || 5 }; if (!rapido) { AUDIO.detener(); AUDIO.sfx('fanfarria'); } break;
    case 'finEyecatch': E.eyecatch = null; break;
    case 'creditos': E.creditos = { t0: ahora, d: o.d || 40 }; R.musica = { n: 'INTRO1', t0: ahora, vol: 0.9, unaVez: true }; if (!rapido) ponerMusica(); break;
    case 'letterbox': E.letterbox = o.a; break;
    case 'rayos': E.rayos = o.a; if (o.col) E.rayosCol = o.col; break;
    case 'tinte': E.tinte = o.col || null; break;
    case 'capitulo': break;
    case 'escenario': E.paisaje = o.p; break;
    case 'p3': { const a = E.actores[o.id]; if (!a) break; a.base = { x: a.x, y: a.y, s: a.s, flip: a.flip }; a.p3 = [o.X, o.Z]; a.s0 = o.s0 ?? a.s; a.fx = o.fx ?? 1; a.fz = o.fz ?? 0; a.p3tw = null; break; }
    case 'mover3': { const a = E.actores[o.id]; if (!a || !a.p3) break; if (rapido || !o.d) { a.p3 = [o.X, o.Z]; a.p3tw = null; } else a.p3tw = { X: tw(a.p3[0], o.X, ahora, o.d), Z: tw(a.p3[1], o.Z, ahora, o.d), salto: o.salto || 0 }; break; }
    case 'orbita':
      if (o.on === false) {
        E.orbitaOn = false; E.orbTw = null;
        for (const k in E.actores) { const a = E.actores[k]; if (a.p3) { Object.assign(a, a.base || {}); a.p3 = null; a.p3tw = null; } }
        if (E.fondo === 'duelo3d') E.fondo = 'duelo';
        break;
      }
      if (!E.orbitaOn) { E.orbitaOn = true; E.orbAng = o.ang ?? 0; }
      if (o.ang !== undefined) { if (rapido || !o.d) { E.orbAng = o.ang; E.orbTw = null; } else E.orbTw = tw(E.orbAng, o.ang, ahora, o.d); }
      break;
    case 'hora': E.hora = o.hora; break;
    default: break;
  }
}

function ponerMusica() {
  const m = R.musica;
  if (!m) { AUDIO.detener(); return; }
  const off = Math.max(0, R.reloj - m.t0);
  if (m.n.startsWith('INTRO')) { const C = INTROS[+m.n.slice(5)]; if (off < C.dur) AUDIO.tocar(C, off, false, m.vol); else AUDIO.detener(); }
  else AUDIO.tocar(FONDOS[m.n], off, true, m.vol || 1);
}

// ---------- efectos ----------
function particula(p) { E.part.push({ vx: 0, vy: 0, ax: 0, ay: 0, vida: 0, dur: 1, r: 6, rot: 0, ...p }); }
function fx(o, rapido) {
  switch (o.tipo) {
    case 'flash': E.flash = o.v || 1; break;
    case 'sacudida': E.sacudida = o.v || 14; break;
    case 'banner': E.banner = { txt: o.txt, col: o.col || '#ffcf3a', t0: R.reloj }; break;
    case 'sinBanner': E.banner = null; break;
    case 'brillo': if (!rapido) for (let i = 0; i < 26; i++) particula({ tipo: 'estrella', x: o.x + (Math.random() - 0.5) * 60, y: o.y + (Math.random() - 0.5) * 60, vx: (Math.random() - 0.5) * 320, vy: (Math.random() - 0.7) * 320, ay: 120, dur: 1 + Math.random() * 0.6, r: 6 + Math.random() * 6, col: o.col || '#fff6a0' }); break;
    case 'humo': if (!rapido) for (let i = 0; i < (o.n || 10); i++) particula({ tipo: 'humo', x: o.x + (Math.random() - 0.5) * 20, y: o.y, vx: (Math.random() - 0.5) * 40, vy: -40 - Math.random() * 50, dur: 1.4 + Math.random(), r: 10 + Math.random() * 8, col: o.col || 'rgba(120,120,130,0.6)' }); break;
    case 'gotas': if (!rapido) for (let i = 0; i < 30; i++) particula({ tipo: 'gota', x: o.x, y: o.y, vx: (Math.random() - 0.5) * 420, vy: -150 - Math.random() * 300, ay: 900, dur: 0.9, r: 4 + Math.random() * 4, col: '#8fd0ff' }); break;
    case 'charcos': E.efectos.push({ tipo: 'charcos', t0: R.reloj, dur: o.dur || 999 }); break;
    case 'vapor': E.efectos.push({ tipo: 'vapor', t0: R.reloj, dur: o.dur || 6 }); break;
    case 'aura': E.efectos.push({ tipo: 'aura', id: o.id, t0: R.reloj, dur: o.dur || 3, col: o.col || 'rgba(255,140,40,' }); break;
    case 'mareado': E.efectos.push({ tipo: 'mareado', id: o.id, t0: R.reloj, dur: o.dur || 4 }); break;
    case 'zzz': E.efectos.push({ tipo: 'zzz', id: o.id, t0: R.reloj, dur: o.dur || 6 }); break;
    case 'sudor': E.efectos.push({ tipo: 'sudor', id: o.id, t0: R.reloj, dur: o.dur || 2 }); break;
    case 'exclama': E.efectos.push({ tipo: 'exclama', id: o.id, t0: R.reloj, dur: o.dur || 1.6, txt: o.txt || '!' }); break;
    case 'corazones': E.efectos.push({ tipo: 'corazones', id: o.id, t0: R.reloj, dur: o.dur || 2.5 }); break;
    case 'nota': E.efectos.push({ tipo: 'nota', id: o.id, t0: R.reloj, dur: o.dur || 3, txt: o.txt }); break;
    case 'limpiar': E.efectos = []; E.part = []; break;
    case 'limpiarCharcos': E.efectos = E.efectos.filter((f) => f.tipo !== 'charcos'); break;
    default: break;
  }
}
function ataque(o) {
  const A = E.actores[o.de], B = E.actores[o.a];
  if (!A || !B) return;
  const t0 = R.reloj;
  E.efectos.push({ tipo: 'ataque', sub: o.tipo, de: o.de, a: o.a, t0, dur: o.d || 2.6, fuerte: o.fuerte });
  const golpe = (o.d || 2.6) * 0.55;
  const s = { chispa: 'fuego', llamarada: 'fuego', burbujas: 'burbujas', chorro: 'agua', vapor: 'vapor', aranazo: 'whoosh', pique: 'whoosh', coletazo: 'whoosh' }[o.tipo] || 'whoosh';
  AUDIO.sfx(s);
  if (!o.falla) setTimeoutReloj(t0 + golpe, () => {
    AUDIO.sfx(o.fuerte ? 'golpe' : 'golpeSuave'); E.flash = o.fuerte ? 0.5 : 0.35; E.sacudida = o.fuerte ? 24 : 10;
    E.efectos.push({ tipo: 'onda', id: o.a, t0: R.reloj, dur: o.fuerte ? 0.7 : 0.45, fuerte: o.fuerte });
    if (o.fuerte) E.impacto = R.reloj + 0.16;
  });
}
const pendientes = [];
function setTimeoutReloj(t, f) { pendientes.push({ t, f }); }

// ---------- dibujo ----------
function aplicarTweens(dt) {
  const ahora = R.reloj;
  for (const k in E.actores) {
    const a = E.actores[k];
    if (a.tw) {
      a.x = valTw(a.tw.x, ahora); a.y = valTw(a.tw.y, ahora); if (a.tw.s) a.s = valTw(a.tw.s, ahora);
      const kk = suave((ahora - a.tw.x.t0) / Math.max(0.001, a.tw.x.d));
      a.saltoTw = a.tw.salto ? Math.sin(kk * Math.PI) * a.tw.salto : 0;
      if (ahora >= a.tw.x.t0 + a.tw.x.d) { if (a.tw.poseFin) a.pose = a.tw.poseFin; a.saltoTw = 0; a.tw = null; }
    }
  }
  if (E.orbTw) { E.orbAng = valTw(E.orbTw, ahora); if (ahora >= E.orbTw.t0 + E.orbTw.d) E.orbTw = null; }
  proyectarActores(ahora);
  if (E.camTw) { E.cam = { x: valTw(E.camTw.x, ahora), y: valTw(E.camTw.y, ahora), z: valTw(E.camTw.z, ahora) }; if (ahora >= E.camTw.x.t0 + E.camTw.x.d) E.camTw = null; }
  if (E.negroTw) { E.negro = valTw(E.negroTw, ahora); if (ahora >= E.negroTw.t0 + E.negroTw.d) E.negroTw = null; }
  E.flash = Math.max(0, E.flash - dt * 2.2);
  E.sacudida = Math.max(0, E.sacudida - dt * 40);
  for (const p of E.part) { p.vida += dt; p.vx += p.ax * dt; p.vy += p.ay * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 3; }
  E.part = E.part.filter((p) => p.vida < p.dur);
  E.efectos = E.efectos.filter((f) => ahora < f.t0 + f.dur);
  if (E.sub && ahora > E.sub.fin && R.vozFin) { E.sub = null; for (const k in E.actores) E.actores[k].habla = false; }
  if (E.banner && ahora > E.banner.t0 + 1.8) E.banner = null;
  for (let i = pendientes.length - 1; i >= 0; i--) if (ahora >= pendientes[i].t) { const p = pendientes.splice(i, 1)[0]; p.f(); }
}

function dibujarActor(a) {
  const ta = E.ta;
  let dx = 0, dy = 0, boca = 0, extra = {};
  for (const f of E.efectos) if (f.tipo === 'ataque') {
    const k = (R.reloj - f.t0) / f.dur;
    if (f.de === a.id && ['aranazo', 'pique', 'coletazo'].includes(f.sub)) { const B = E.actores[f.a]; if (B) { const ida = k < 0.55 ? suave(k / 0.55) : 1 - suave((k - 0.55) / 0.45); dx = (B.x - a.x) * 0.78 * ida; dy = (B.y - a.y) * 0.78 * ida - Math.sin(ida * Math.PI) * 50; } }
    if (f.a === a.id && k > 0.55 && k < 0.8 && !f.falla) { dx += (Math.random() - 0.5) * 16 + (a.flip ? 1 : -1) * 30 * Math.sin((k - 0.55) / 0.25 * Math.PI); extra.golpeado = true; }
    if (f.de === a.id) boca = 0.8;
  }
  if (a.habla) boca = Math.max(boca, (Math.sin(ta * 17) * 0.5 + 0.5) * (a.tipo === 'p' ? 0.75 : 0.6));
  if (a.saltoGrito !== undefined && R.reloj - a.saltoGrito < 0.5) dy -= Math.sin((R.reloj - a.saltoGrito) / 0.5 * Math.PI) * 24;
  const o = { ...a, x: a.x + dx, y: a.y + dy, tiempo: ta + (a.semilla || 0), boca, salto: (a.saltoTw || 0) + (a.salto || 0) };
  if (a.oculto) return;
  if (extra.golpeado) o.expr = a.tipo === 'p' ? 'sorpresa' : o.expr, o.ojos = a.tipo === 'c' ? 'cerrado' : o.ojos;
  if (a.tipo === 'c' && (Math.abs(dx) > 20 || Math.abs(dy) > 20)) {
    c.save();
    for (const [f, al] of [[0.45, 0.18], [0.72, 0.3]]) { c.globalAlpha = al; criatura(c, a.ref, { ...o, x: a.x + dx * f, y: a.y + dy * f }); }
    c.restore();
  }
  if (a.tipo === 'p') persona(c, PERS[a.ref], o);
  else criatura(c, a.ref, o);
}

function dibujarEfectosMundo() {
  const ahora = R.reloj, ta = E.ta;
  for (const f of E.efectos) {
    const k = (ahora - f.t0) / f.dur, A = E.actores[f.de || f.id], B = E.actores[f.a];
    if (f.tipo === 'charcos') { c.fillStyle = 'rgba(120,190,255,0.55)'; for (const [x, y, r] of [[460, 640, 50], [700, 600, 60], [820, 665, 46], [560, 590, 36]]) { c.beginPath(); c.ellipse(x, y, r, r * 0.25, 0, 0, TAU); c.fill(); } }
    if (f.tipo === 'aura' && A) { const cab = cabezaDe(A); const g = c.createRadialGradient(A.x, cab.y + 30, 10, A.x, cab.y + 30, 160 * A.s); const al = 0.35 + 0.25 * Math.sin(ta * 12); g.addColorStop(0, f.col + al + ')'); g.addColorStop(1, f.col + '0)'); c.fillStyle = g; c.fillRect(A.x - 200, cab.y - 170, 400, 400); }
    if (f.tipo === 'mareado' && A) { const cab = cabezaDe(A); for (let i = 0; i < 3; i++) { const a = ta * 4 + i * TAU / 3; estrellaImpacto(c, cab.x + Math.cos(a) * 40, cab.y - 40 + Math.sin(a) * 10, 9, '#ffe060'); } }
    if (f.tipo === 'zzz' && A) { const cab = cabezaDe(A); c.fillStyle = '#ffffff'; c.strokeStyle = OL; c.lineWidth = 4; c.font = 'bold 34px Bangers, sans-serif'; for (let i = 0; i < 3; i++) { const kk = ((ta * 0.6 + i / 3) % 1); c.globalAlpha = 1 - kk; c.strokeText('Z', cab.x + 40 + kk * 50, cab.y - 40 - kk * 90); c.fillText('Z', cab.x + 40 + kk * 50, cab.y - 40 - kk * 90); } c.globalAlpha = 1; }
    if (f.tipo === 'sudor' && A) { const cab = cabezaDe(A); plano(c, (c2) => { c2.moveTo(cab.x + 46, cab.y - 40 + k * 20); c2.quadraticCurveTo(cab.x + 56, cab.y - 20 + k * 20, cab.x + 46, cab.y - 14 + k * 20); c2.quadraticCurveTo(cab.x + 36, cab.y - 20 + k * 20, cab.x + 46, cab.y - 40 + k * 20); }, '#9ad8ff', 3); }
    if (f.tipo === 'exclama' && A) { const cab = cabezaDe(A); const s = 1 + Math.max(0, 0.4 - k * 2); c.save(); c.translate(cab.x + 30, cab.y - 90); c.scale(s, s); c.font = 'bold 64px Bangers, sans-serif'; c.textAlign = 'center'; c.lineWidth = 8; c.strokeStyle = OL; c.strokeText(f.txt, 0, 0); c.fillStyle = '#ffe14a'; c.fillText(f.txt, 0, 0); c.restore(); }
    if (f.tipo === 'corazones' && A) { const cab = cabezaDe(A); for (let i = 0; i < 4; i++) { const kk = (k * 1.5 + i / 4) % 1; c.globalAlpha = 1 - kk; corazon(c, cab.x - 40 + i * 28, cab.y - 40 - kk * 80, 12); } c.globalAlpha = 1; }
    if (f.tipo === 'nota' && A) { const cab = cabezaDe(A); c.font = 'bold 40px sans-serif'; c.fillStyle = '#ffffff'; c.strokeStyle = OL; c.lineWidth = 4; for (let i = 0; i < 2; i++) { const kk = (k * 2 + i / 2) % 1; c.globalAlpha = 1 - kk; c.strokeText('♪', cab.x + 40 + i * 30, cab.y - 50 - kk * 70); c.fillText('♪', cab.x + 40 + i * 30, cab.y - 50 - kk * 70); } c.globalAlpha = 1; }
    if (f.tipo === 'ataque' && A && B) dibujarAtaque(f, A, B, k);
    if (f.tipo === 'onda' && A) {
      const cab = cabezaDe(A), r = (f.fuerte ? 300 : 170) * k * A.s;
      c.save(); c.globalAlpha = 1 - k; c.strokeStyle = '#ffffff'; c.lineWidth = (f.fuerte ? 16 : 9) * (1 - k) + 1;
      c.beginPath(); c.ellipse(cab.x, cab.y + 30 * A.s, r, r * 0.5, 0, 0, TAU); c.stroke();
      c.strokeStyle = '#ffd860'; c.lineWidth *= 0.5; c.beginPath(); c.ellipse(cab.x, cab.y + 30 * A.s, r * 0.7, r * 0.35, 0, 0, TAU); c.stroke();
      for (let i = 0; i < 10; i++) { const a = i * TAU / 10; c.beginPath(); c.moveTo(cab.x + Math.cos(a) * r * 0.4, cab.y + Math.sin(a) * r * 0.3); c.lineTo(cab.x + Math.cos(a) * r * 1.1, cab.y + Math.sin(a) * r * 0.75); c.stroke(); }
      c.restore();
    }
  }
  for (const p of E.part) {
    const a = 1 - p.vida / p.dur;
    c.globalAlpha = Math.max(0, a);
    if (p.tipo === 'estrella') estrellaImpacto(c, p.x, p.y, p.r, p.col);
    else if (p.tipo === 'humo') { c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r * (1 + p.vida), 0, TAU); c.fill(); }
    else if (p.tipo === 'gota') { c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
    else if (p.tipo === 'chispa') { c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r * a, 0, TAU); c.fill(); }
    else if (p.tipo === 'burbuja') { c.strokeStyle = '#d0f0ff'; c.lineWidth = 3; c.fillStyle = 'rgba(140,210,255,0.35)'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); c.stroke(); brilloEsp(c, p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.3); }
    c.globalAlpha = 1;
  }
  for (const f of E.efectos) if (f.tipo === 'vapor') {
    const k = (ahora - f.t0) / f.dur, al = k < 0.15 ? k / 0.15 : k > 0.75 ? (1 - k) / 0.25 : 1;
    for (let i = 0; i < 26; i++) { const x = 200 + (i * 173) % 900 + Math.sin(ta * 0.8 + i) * 30, y = 470 + (i * 59) % 200; c.fillStyle = `rgba(245,248,255,${0.75 * al})`; c.beginPath(); c.arc(x, y, 90 + (i % 4) * 20, 0, TAU); c.fill(); }
  }
}
function corazon(c, x, y, r) { c.fillStyle = '#ff5a8a'; c.strokeStyle = OL; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 2, y - r * 0.4, x - r * 0.6, y - r * 1.6, x, y - r * 0.5); c.bezierCurveTo(x + r * 0.6, y - r * 1.6, x + r * 2, y - r * 0.4, x, y + r); c.fill(); c.stroke(); }

function dibujarAtaque(f, A, B, k) {
  const a = cabezaDe(A), b = cabezaDe(B);
  const ax = a.x, ay = a.y + 30, bx = b.x, by = b.y + 30, ta = E.ta;
  const imp = 0.55;
  if (f.sub === 'chispa' || f.sub === 'llamarada') {
    const n = f.fuerte ? 18 : 9;
    c.save(); c.globalCompositeOperation = 'lighter';
    const gx = ax + (bx - ax) * Math.min(1, k * 1.5), gy = ay + (by - ay) * Math.min(1, k * 1.5);
    const gl = c.createRadialGradient(gx, gy, 10, gx, gy, f.fuerte ? 320 : 180);
    gl.addColorStop(0, 'rgba(255,170,60,0.55)'); gl.addColorStop(1, 'rgba(255,90,20,0)');
    c.fillStyle = gl; c.fillRect(gx - 340, gy - 340, 680, 680); c.restore();
    for (let i = 0; i < n; i++) {
      const kk = (k * 1.8 - i / n * 0.8); if (kk < 0 || kk > 1) continue;
      const x = ax + (bx - ax) * kk, y = ay + (by - ay) * kk - Math.sin(kk * Math.PI) * 60 + Math.sin(i * 3 + ta * 10) * 14;
      llama(c, x, y + 10, (f.fuerte ? 22 : 13) * (1 - kk * 0.3), ta + i);
    }
    if (k > imp && k < 0.9) { const r = (f.fuerte ? 110 : 70) * Math.sin((k - imp) / 0.35 * Math.PI); c.fillStyle = 'rgba(255,140,40,0.55)'; c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fill(); estrellaImpacto(c, bx, by, r * 0.6, '#fff0a0'); }
  }
  if (f.sub === 'burbujas') {
    for (let i = 0; i < 12; i++) { const kk = (k * 1.6 - i / 12 * 0.6); if (kk < 0 || kk > 1) continue; const x = ax + (bx - ax) * kk + Math.sin(i * 2 + ta * 6) * 20, y = ay + (by - ay) * kk + Math.cos(i * 3 + ta * 5) * 24; c.strokeStyle = '#d0f0ff'; c.lineWidth = 3; c.fillStyle = 'rgba(140,210,255,0.4)'; c.beginPath(); c.arc(x, y, 12 + (i % 3) * 5, 0, TAU); c.fill(); c.stroke(); brilloEsp(c, x - 5, y - 5, 4); }
    if (k > imp && k < 0.85) estrellaImpacto(c, bx, by, 50 * Math.sin((k - imp) / 0.3 * Math.PI), '#d8f4ff');
  }
  if (f.sub === 'chorro') {
    const kk = Math.min(1, k / imp), fin = k > 0.85 ? (k - 0.85) / 0.15 : 0;
    const ex = ax + (bx - ax) * kk, ey = ay + (by - ay) * kk;
    const sx = ax + (bx - ax) * fin, sy = ay + (by - ay) * fin;
    c.lineCap = 'round';
    c.strokeStyle = OL; c.lineWidth = 34; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo((sx + ex) / 2, (sy + ey) / 2 - 40, ex, ey); c.stroke();
    c.strokeStyle = '#4aa8ff'; c.lineWidth = 26; c.stroke();
    c.strokeStyle = '#d8f4ff'; c.lineWidth = 9 + Math.sin(ta * 30) * 3; c.stroke();
    if (k > imp) { c.fillStyle = 'rgba(200,240,255,0.7)'; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + ta * 3; c.beginPath(); c.arc(bx + Math.cos(a) * 40, by + Math.sin(a) * 30, 10, 0, TAU); c.fill(); } }
  }
  if (['aranazo', 'pique', 'coletazo'].includes(f.sub) && k > imp && k < 0.85) {
    if (f.sub === 'aranazo') { c.strokeStyle = '#ffffff'; c.lineWidth = 8; c.lineCap = 'round'; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(bx - 50 + i * 18, by - 50); c.lineTo(bx + 30 + i * 18, by + 40); c.stroke(); } }
    estrellaImpacto(c, bx, by, 60 * Math.sin((k - imp) / 0.3 * Math.PI), f.sub === 'coletazo' ? '#c8ecff' : '#fff6a0');
  }
  if (f.sub === 'vapor' && k < 0.6) { for (let i = 0; i < 5; i++) llama(c, ax + (i - 2) * 60, 640, 14, ta + i); }
}

function dibujarSub() {
  const s = E.sub; if (!s) return;
  c.save();
  c.font = '800 34px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  const lineas = partir(s.txt, 1040);
  const y0 = H - 40 - (lineas.length - 1) * 42;
  c.lineJoin = 'round';
  if (s.q !== 'narrador') {
    c.font = '800 24px Nunito, sans-serif'; c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.fillStyle = s.color;
    c.strokeText(s.nombre, W / 2, y0 - 44); c.fillText(s.nombre, W / 2, y0 - 44);
  }
  c.font = (s.q === 'narrador' ? 'italic ' : '') + '800 34px Nunito, sans-serif';
  lineas.forEach((l, i) => { c.lineWidth = 8; c.strokeStyle = 'rgba(0,0,0,0.9)'; c.strokeText(l, W / 2, y0 + i * 42); c.fillStyle = s.q === 'narrador' ? '#ffe9a8' : '#ffffff'; c.fillText(l, W / 2, y0 + i * 42); });
  c.restore();
}
function partir(txt, ancho) {
  const pal = txt.split(' '), out = []; let l = '';
  for (const p of pal) { const t = l ? l + ' ' + p : p; if (c.measureText(t).width > ancho && l) { out.push(l); l = p; } else l = t; }
  if (l) out.push(l); return out;
}
function textoGrande(txt, x, y, tam, relleno, borde = OL, ancho = 10, fuente = 'Bangers, Impact, sans-serif') {
  c.font = `${tam}px ${fuente}`; c.textAlign = 'center'; c.lineJoin = 'round';
  c.lineWidth = ancho; c.strokeStyle = borde; c.strokeText(txt, x, y);
  c.fillStyle = relleno; c.fillText(txt, x, y);
}
function logo(x, y, s, t, sub) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(-0.03);
  const g = c.createLinearGradient(0, -70, 0, 20); g.addColorStop(0, '#fff27a'); g.addColorStop(0.5, '#ffb52a'); g.addColorStop(1, '#ff6a1a');
  textoGrande('CRIATURAS', 0, -40, 96, g, '#3a1a50', 16);
  textoGrande('CRIOLLAS', 0, 50, 110, g, '#3a1a50', 16);
  c.fillStyle = '#ffffff'; c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4);
  estrellaImpacto(c, 250, -90, 18, '#ffffff'); c.globalAlpha = 1;
  if (sub) { c.font = '800 30px Nunito, sans-serif'; c.textAlign = 'center'; c.lineWidth = 7; c.strokeStyle = '#3a1a50'; c.strokeText(sub, 0, 104); c.fillStyle = '#ffffff'; c.fillText(sub, 0, 104); }
  c.restore();
}

function dibujarEscena() {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);
  const exterior = ['pueblo', 'patio', 'duelo', 'duelo3d', 'ruta', 'techo', 'paisaje'].includes(E.fondo);
  if (exterior) cielo(c, E.hora, E.ta);
  else { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); }
  c.save();
  const sx = (Math.random() - 0.5) * E.sacudida, sy = (Math.random() - 0.5) * E.sacudida;
  c.translate(W / 2 + sx, H / 2 + sy); c.scale(E.cam.z, E.cam.z); c.translate(-E.cam.x, -E.cam.y);
  const fd = FONDOS_DIB[E.fondo];
  if (fd) fd(c, E.cam, E.ta, E.hora, E.paisaje);
  for (const f of E.efectos) if (f.tipo === 'charcos') { /* se dibuja en dibujarEfectosMundo */ }
  const lista = Object.values(E.actores).sort((a, b) => (a.z || 0) - (b.z || 0) || a.y - b.y);
  // charcos debajo de los personajes
  for (const f of E.efectos) if (f.tipo === 'charcos') {
    c.fillStyle = 'rgba(120,190,255,0.6)';
    if (E.orbitaOn) for (const [X, Z, r] of [[-0.7, 0.6, 0.5], [0.2, -0.3, 0.6], [0.9, 0.7, 0.45], [-0.3, -0.8, 0.4]]) { const p = proy(X, Z, E.orbAng); c.beginPath(); c.ellipse(p.x, p.y, r * p.k * 100 * 1.2, r * p.k * 100 * 0.3, 0, 0, TAU); c.fill(); }
    else for (const [x, y, r] of [[460, 640, 50], [700, 600, 60], [820, 665, 46], [560, 590, 36]]) { c.beginPath(); c.ellipse(x, y, r, r * 0.25, 0, 0, TAU); c.fill(); }
  }
  E.efectos.forEach((f) => { if (f.tipo === 'charcos') f._ya = true; });
  for (const a of lista) dibujarActor(a);
  const guard = E.efectos.filter((f) => f.tipo === 'charcos'); E.efectos = E.efectos.filter((f) => f.tipo !== 'charcos');
  dibujarEfectosMundo();
  E.efectos.push(...guard);
  c.restore();
  // capas de pantalla
  if (E.tinte) { c.fillStyle = E.tinte; c.fillRect(0, 0, W, H); }
  if (E.rayos) lineasVelocidad(c, W, H, E.ta, E.rayosCol, E.rayos !== 2);
  if (E.banner) {
    const k = (R.reloj - E.banner.t0);
    const s = k < 0.15 ? 0.6 + k / 0.15 * 0.6 : 1.2 - Math.min(0.2, (k - 0.15) * 0.5);
    c.save(); c.translate(W / 2, 150); c.rotate(-0.06); c.scale(s, s);
    c.fillStyle = 'rgba(30,10,50,0.75)'; c.beginPath(); c.moveTo(-380, -60); c.lineTo(400, -70); c.lineTo(380, 40); c.lineTo(-400, 50); c.closePath(); c.fill();
    textoGrande(E.banner.txt, 0, 18, 86, E.banner.col, '#2a0a10', 12);
    c.restore();
  }
  if (E.impacto && R.reloj < E.impacto) {
    c.save(); c.globalCompositeOperation = 'difference'; c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, W, H); c.restore();
  }
  if (E.flash > 0) { c.fillStyle = `rgba(255,255,255,${Math.min(1, E.flash)})`; c.fillRect(0, 0, W, H); }
  if (E.letterbox) { c.fillStyle = '#000'; c.fillRect(0, 0, W, 60 * E.letterbox); c.fillRect(0, H - 60 * E.letterbox, W, 60 * E.letterbox); }
  // viñeta
  const v = c.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.28)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  if (E.tarjeta) dibujarTarjeta();
  if (E.negro > 0) { c.fillStyle = `rgba(0,0,0,${E.negro})`; c.fillRect(0, 0, W, H); }
  if (E.intro) dibujarIntro(E.intro.n, R.reloj - E.intro.t0);
  if (E.eyecatch) dibujarEyecatch(R.reloj - E.eyecatch.t0);
  if (E.creditos) dibujarCreditos(R.reloj - E.creditos.t0, E.creditos.d);
  dibujarSub();
}
function dibujarTarjeta() {
  const T = E.tarjeta, k = R.reloj - T.t0;
  c.fillStyle = T.fondo || '#120a24'; c.fillRect(0, 0, W, H);
  lineasVelocidad(c, W, H, E.ta * 0.3, 'rgba(255,255,255,0.06)', true);
  const al = Math.min(1, k * 2);
  c.globalAlpha = al;
  if (T.logo) logo(W / 2, 260, 0.9, E.ta);
  textoGrande(T.txt, W / 2, T.logo ? 470 : 360, T.tam || 72, T.col || '#ffd23a', '#2a0a3a', 12);
  if (T.sub) { c.font = '800 32px Nunito, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffffff'; partir(T.sub, 1000).forEach((l, i) => c.fillText(l, W / 2, (T.logo ? 530 : 430) + i * 42)); }
  c.globalAlpha = 1;
}
function dibujarEyecatch(k) {
  c.fillStyle = '#ffd23a'; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, H / 2); c.rotate(E.ta * 0.2);
  for (let i = 0; i < 16; i++) { c.rotate(TAU / 16); c.fillStyle = i % 2 ? '#ffb52a' : '#ffe27a'; c.beginPath(); c.moveTo(0, 0); c.lineTo(900, -110); c.lineTo(900, 110); c.closePath(); c.fill(); }
  c.restore();
  logo(W / 2, 200, 0.75, E.ta);
  const s = 1.6;
  criatura(c, 'flamartija', { x: 470, y: 650, s: 1.4, tiempo: E.ta, boca: 0.5 });
  criatura(c, 'hornerito', { x: 800, y: 650, s: 1.3, tiempo: E.ta, saltitos: true, flip: true });
  criatura(c, 'ajolodo', { x: 1060, y: 660, s: 1.1, tiempo: E.ta, flip: true });
}
function dibujarCreditos(k, d) {
  c.fillStyle = '#0c0a1c'; c.fillRect(0, 0, W, H);
  c.save(); c.translate(0, 0);
  cielo(c, 'tarde', E.ta);
  c.fillStyle = 'rgba(10,6,30,0.55)'; c.fillRect(0, 0, W, H);
  c.restore();
  // Felipe y Flamartija caminando al atardecer, en silueta
  c.save(); c.translate(250, 640); c.globalAlpha = 0.95;
  persona(c, PERS.felipe, { x: 0, y: 0, s: 1, pose: 'caminar', tiempo: E.ta, expr: 'feliz' });
  criatura(c, 'flamartija', { x: 120, y: 0, s: 0.9, tiempo: E.ta * 1.5 });
  criatura(c, 'hornerito', { x: -120, y: -10, s: 0.8, tiempo: E.ta, vuela: true });
  c.restore();
  const lineas = [
    ['CRIATURAS CRIOLLAS', 'h'], ['Temporada 1 · Episodio 1', ''], ['', ''],
    ['Idea, personajes y criaturas', 's'], ['FELIPE', 'n'], ['', ''],
    ['Producción', 's'], ['POLY', 'n'], ['', ''],
    ['Guion, dibujos, animación y música', 's'], ['CLAUDE', 'n'], ['', ''],
    ['Canción de apertura', 's'], ['«Camino Criollo» (chacarera)', 'n'], ['', ''],
    ['Con las voces de', 's'], ['Felipe · Tomi · Profe Ceibo · Mamá · Don Beto', 'n'], ['', ''],
    ['Criaturas del episodio', 's'], ['Flamartija · Ajolodo · Ramoa · Hornerito · Teros', 'n'], ['', ''],
    ['Basado en el juego «Criaturas Criollas»', 's'], ['', ''], ['¡Gracias por mirar!', 'h'],
  ];
  const y0 = H + 40 - (k / d) * (lineas.length * 46 + H + 80);
  c.textAlign = 'center';
  lineas.forEach(([txt, tipo], i) => {
    const y = y0 + i * 46; if (y < -40 || y > H + 40) return;
    if (tipo === 'h') textoGrande(txt, 860, y, 52, '#ffd23a', '#2a0a3a', 8);
    else { c.font = tipo === 's' ? '700 24px Nunito, sans-serif' : '800 32px Nunito, sans-serif'; c.fillStyle = tipo === 's' ? '#bfb0ff' : '#ffffff'; c.fillText(txt, 860, y); }
  });
}

// ---------- bucle ----------
let ultimo = performance.now();
function cuadro(ts) {
  const dt = Math.min(0.05, (ts - ultimo) / 1000); ultimo = ts;
  if (R.modo === 'cap' && R.tocando) {
    E.ta += dt;
    const n = R.guion.length;
    const bloqueado = R.esperaVoz && !R.vozFin && R.i < n && R.i > 0 && R.reloj + dt >= R.marcas[R.i] && (R.reloj - R.marcas[R.i - 1]) < R.vozLimite;
    if (!bloqueado) {
      R.reloj += dt;
      while (R.i < n && R.reloj >= R.marcas[R.i]) {
        if (R.esperaVoz && !R.vozFin && R.i > 0 && (R.reloj - R.marcas[R.i - 1]) < R.vozLimite) { R.reloj = R.marcas[R.i]; break; }
        R.esperaVoz = false;
        ejecutar(R.guion[R.i], false); R.i++;
      }
      if (R.i >= R.guion.length && R.reloj >= R.total) { R.tocando = false; finCapitulo(); }
    }
    aplicarTweens(dt);
  } else if (R.modo === 'intro' && R.tocando) {
    E.ta += dt; R.reloj = AUDIO.posicion();
    if (R.reloj > INTROS[R.introN].dur) { R.tocando = false; actualizarBotones(); }
  }
  if (R.modo === 'cap') dibujarEscena();
  else if (R.modo === 'intro') { c.setTransform(1, 0, 0, 1, 0, 0); dibujarIntro(R.introN, R.reloj); }
  actualizarBarra();
  requestAnimationFrame(cuadro);
}

// ---------- control ----------
function irA(t) {
  VOZ.callar();
  pendientes.length = 0;
  E = estadoNuevo();
  R.reloj = 0; R.i = 0; R.musica = null; R.esperaVoz = false; R.vozFin = true;
  while (R.i < R.guion.length && R.marcas[R.i] <= t) { R.reloj = R.marcas[R.i]; ejecutar(R.guion[R.i], true); R.i++; }
  R.reloj = t;
  // tweens terminan si ya pasaron
  aplicarTweens(0);
  E.sub = null;
  for (const k in E.actores) E.actores[k].habla = false;
  if (R.tocando) ponerMusica(); else AUDIO.detener();
}
function tocar() {
  AUDIO.ctx(); AUDIO.seguir();
  R.tocando = true;
  if (R.modo === 'cap') { if (R.i >= R.guion.length) irA(0); ponerMusica(); }
  if (R.modo === 'intro') { const C = INTROS[R.introN]; const desde = R.reloj >= C.dur - 0.5 ? 0 : R.reloj; AUDIO.tocar(C, desde, false, 1); }
  actualizarBotones();
}
function pausar() { R.tocando = false; AUDIO.detener(); VOZ.callar(); R.vozFin = true; actualizarBotones(); }

// ---------- intros (videoclip de cada temporada) ----------
const PLANOS_INTRO = {
  1: [
    { f: 'pueblo', hora: 'amanecer', act: [['felipe', 'correr', 0.95], ['flamartija', 0, 0.9]], cam: [500, 420, 1.0, 760, 420, 1.15], rayos: 0 },
    { f: 'paisaje', p: 'pampa', hora: 'dia', act: [['hornerito', 'vuela', 1.4], ['tero', 0, 1.2]], cam: [640, 420, 1.1, 700, 400, 1.3] },
    { pose: 'felipe', col: ['#ffb52a', '#ff6a1a'] },
    { f: 'paisaje', p: 'andes', hora: 'tarde', act: [['felipe', 'senala', 0.9], ['dracobrasa', 0, 0.9]], cam: [640, 380, 1.0, 600, 400, 1.12] },
    { duelo: ['flamartija', 'ajolodo'] },
    { pose: 'tomi', col: ['#ff6a6a', '#8a1a3a'] },
    { f: 'paisaje', p: 'puna', hora: 'dia', act: [['ajolodo', 0, 1.1], ['felipe', 'saluda', 0.9]], cam: [640, 400, 1.15, 640, 380, 1.0] },
    { f: 'duelo', hora: 'dia', act: [['felipe', 'puno', 1], ['flamartija', 0, 1.1]], cam: [560, 380, 1.4, 640, 360, 1.0], rayos: 1 },
    { equipo: ['flamartija', 'hornerito', 'ajolodo'], col: ['#7ac0ff', '#3a5ad8'] },
    { f: 'pueblo', hora: 'tarde', act: [['felipe', 'festeja', 1], ['ceibo', 'saluda', 0.9], ['mama', 'saluda', 0.9]], cam: [400, 400, 1.0, 600, 400, 1.0] },
  ],
  2: [
    { f: 'paisaje', p: 'selva', hora: 'dia', act: [['felipe', 'correr', 0.9], ['branquiotox', 0, 0.8]], cam: [500, 420, 1.0, 760, 420, 1.1] },
    { huevo: true },
    { f: 'paisaje', p: 'costa', hora: 'tarde', act: [['ombroto', 0, 1.2], ['arquineo', 'vuela', 1]], cam: [600, 420, 1.2, 640, 400, 1.0] },
    { pose: 'felipe', col: ['#3aa040', '#1a5a2a'] },
    { duelo: ['dracobrasa', 'ombroto'] },
    { f: 'paisaje', p: 'glaciar', hora: 'dia', act: [['felipe', 'puno', 0.9], ['escarchin', 0, 1.2]], cam: [640, 380, 1.1, 620, 400, 1.25] },
    { equipo: ['dracobrasa', 'arquineo', 'branquiotox', 'ombroto'], col: ['#ff9a40', '#a8432e'] },
    { pose: 'tomi', col: ['#5aa0ff', '#1a2a8a'] },
  ],
  3: [
    { f: 'paisaje', p: 'glaciar', hora: 'noche', act: [['felipe', 'caminar', 0.9], ['faeve', 0, 1.2]], cam: [500, 400, 1.0, 700, 400, 1.1] },
    { pose: 'felipe', col: ['#5a3a8a', '#1a0a3a'] },
    { f: 'paisaje', p: 'costa', hora: 'tarde', act: [['iberaxolot', 0, 0.8]], cam: [640, 420, 1.0, 760, 380, 1.2] },
    { duelo: ['ignidraxx', 'andespectro'] },
    { f: 'paisaje', p: 'andes', hora: 'noche', act: [['duskfae', 0, 1.1], ['escarchin', 0, 1]], cam: [640, 400, 1.2, 600, 400, 1.0] },
    { equipo: ['ignidraxx', 'arquineo', 'iberaxolot', 'escarchin', 'ombroto', 'duskfae'], col: ['#8ab8f0', '#2a3a7a'] },
    { pose: 'tomi', col: ['#a0a0b0', '#2a2a3a'] },
  ],
  4: [
    { f: 'paisaje', p: 'volcan', hora: 'drama', act: [['ignidraxx', 0, 0.8]], cam: [640, 400, 1.0, 640, 360, 1.2], rayos: 1 },
    { f: 'paisaje', p: 'puna', hora: 'tarde', act: [['felipe', 'correr', 0.9], ['arquitemplillo', 'vuela', 0.7]], cam: [500, 400, 1.0, 760, 400, 1.1] },
    { pose: 'felipe', col: ['#ff6a1a', '#8a1a0a'] },
    { duelo: ['ombuastion', 'glaciar'] },
    { f: 'paisaje', p: 'cumbre', hora: 'dia', act: [['felipe', 'puno', 0.9], ['andespectro', 0, 0.8]], cam: [640, 380, 1.15, 620, 400, 1.0] },
    { equipo: ['ignidraxx', 'arquitemplillo', 'iberaxolot', 'andespectro', 'ombuastion', 'duskfae'], col: ['#ffd23a', '#c8501a'] },
    { pose: 'tomi', col: ['#ff3a3a', '#3a0a0a'] },
  ],
  5: [
    { f: 'paisaje', p: 'ciudad', hora: 'noche', act: [['felipe', 'caminar', 0.9]], cam: [500, 400, 1.0, 700, 400, 1.08] },
    { pose: 'felipe', col: ['#ff2a2a', '#1a0a0a'] },
    { f: 'paisaje', p: 'estadio', hora: 'noche', act: [['ignidraxx', 0, 0.9]], cam: [640, 380, 1.2, 640, 400, 1.0], rayos: 1 },
    { duelo: ['ignidraxx', 'iberaxolot'] },
    { equipo: ['ignidraxx', 'arquitemplillo', 'iberaxolot', 'andespectro', 'ombuastion', 'duskfae'], col: ['#ffd23a', '#ff3a1a'] },
    { pose: 'tomi', col: ['#ff3a3a', '#0a0a1a'] },
    { f: 'paisaje', p: 'estadio', hora: 'noche', act: [['felipe', 'festeja', 0.9], ['ignidraxx', 0, 0.8]], cam: [640, 400, 1.0, 600, 380, 1.25], rayos: 1 },
    { f: 'paisaje', p: 'cumbre', hora: 'tarde', act: [['andespectro', 0, 0.8], ['duskfae', 0, 1]], cam: [640, 420, 1.0, 640, 380, 1.15] },
  ],
};
function dibujarIntro(n, t) {
  const C = INTROS[n], letras = C.letras;
  const primera = letras.length ? letras[0].t : 4;
  const ultima = letras.length ? letras[letras.length - 1].fin : C.dur - 4;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  if (t < primera || t > ultima) {
    const k = t < primera ? t : t - ultima;
    pantallaLogo(n, k, t > ultima);
  } else {
    let li = 0; for (let i = 0; i < letras.length; i++) if (t >= letras[i].t) li = i;
    const L = letras[li];
    const planos = PLANOS_INTRO[n];
    const P = planos[li % planos.length];
    const lt = t - L.t, dur = L.fin - L.t;
    dibujarPlano(P, lt, dur, L);
    if (L.estilo === 'logo') logo(W / 2, H / 2, 1.1 + Math.sin(lt * 8) * 0.03, E.ta);
    dibujarLetra(L, t);
  }
  c.restore();
}
function pantallaLogo(n, k, fin) {
  const cols = { 1: ['#ffb52a', '#c8321e'], 2: ['#3aa040', '#a8462a'], 3: ['#3a6ab8', '#1a1a4a'], 4: ['#c8321e', '#3a0a0a'], 5: ['#1a0a1a', '#ff2a1a'] }[n];
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, H / 2); c.rotate(E.ta * 0.15);
  for (let i = 0; i < 18; i++) { c.rotate(TAU / 18); c.fillStyle = 'rgba(255,255,255,0.08)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(900, -90); c.lineTo(900, 90); c.closePath(); c.fill(); }
  c.restore();
  const s = Math.min(1, 0.4 + k * 0.8);
  logo(W / 2, H / 2 - 50, s, E.ta, `Temporada ${n} · «${INTROS[n].titulo}»`);
  if (!fin) {
    const sp = { 1: 'flamartija', 2: 'ombroto', 3: 'duskfae', 4: 'ignidraxx', 5: 'ignidraxx' }[n];
    criatura(c, sp, { x: W / 2 - 400, y: 690, s: n >= 4 ? 0.9 : 1.4, tiempo: E.ta });
    persona(c, PERS.felipe, { x: W / 2 + 420, y: 700, s: 0.95, pose: 'saluda', expr: 'feliz', tiempo: E.ta });
  } else {
    c.font = '800 26px Nunito, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(INTROS[n].ritmo, W / 2, H - 60);
  }
  if (n === 5) { c.globalAlpha = 0.25 + 0.25 * Math.sin(E.ta * 20); c.fillStyle = '#ff3a1a'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}
function dibujarPlano(P, lt, dur, L) {
  const k = Math.min(1, lt / dur);
  if (P.pose || P.equipo || P.duelo || P.huevo) {
    const col = P.col || ['#ffb52a', '#c8321e'];
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
    lineasVelocidad(c, W, H, E.ta, 'rgba(255,255,255,0.35)', true);
    if (P.pose) {
      const Pp = PERS[P.pose];
      const s = 2.2 + k * 0.2;
      persona(c, Pp, { x: W / 2 - 40, y: 330 - cabezaY(Pp) * s + (1 - k) * 30, s, pose: 'puno', expr: 'decidido', tiempo: E.ta, boca: L.estilo === 'coro' ? 0.6 + 0.4 * Math.sin(E.ta * 10) : 0 });
      textoGrande(Pp.nombre.toUpperCase(), 230, 140, 90, '#ffffff', '#1a0a2a', 12);
    }
    if (P.equipo) {
      const n = P.equipo.length;
      P.equipo.forEach((id, i) => {
        const x = 160 + i * (960 / Math.max(1, n - 1)), d = Math.max(0, Math.min(1, k * 2.5 - i * 0.15));
        criatura(c, id, { x, y: 640 + (1 - d) * 300, s: 1.05 * (ESPECIES_SERIE[id].e === 2 ? 0.75 : 1), tiempo: E.ta + i, flip: i >= n / 2 });
      });
    }
    if (P.duelo) {
      const [a, b] = P.duelo, ch = Math.min(1, k * 1.6);
      criatura(c, a, { x: 120 + ch * 330, y: 640, s: ESPECIES_SERIE[a].e === 2 ? 1.1 : 1.6, tiempo: E.ta, boca: 0.8 });
      criatura(c, b, { x: W - 120 - ch * 330, y: 640, s: ESPECIES_SERIE[b].e === 2 ? 1.1 : 1.6, tiempo: E.ta, flip: true, boca: 0.8 });
      if (ch >= 1) { estrellaImpacto(c, W / 2, 470, 120 + Math.sin(E.ta * 20) * 14, '#fff6a0'); }
    }
    if (P.huevo) {
      c.save(); c.translate(W / 2, 450 + Math.sin(E.ta * 3) * 8); c.rotate(Math.sin(E.ta * 6) * 0.08 * k);
      cel(c, elip(0, 0, 110, 140), '#bfe6ff', 18, 14, 6);
      c.fillStyle = '#ffffff'; for (const [x, y] of [[-40, -40], [30, 20], [-10, 70], [50, -70]]) { c.beginPath(); c.arc(x, y, 14, 0, TAU); c.fill(); }
      c.restore();
      persona(c, PERS.felipe, { x: 250, y: 760, s: 1.3, pose: 'sostener', expr: 'sorpresa', tiempo: E.ta });
    }
    return;
  }
  const cam = P.cam;
  const cx = cam[0] + (cam[3] - cam[0]) * k, cy = cam[1] + (cam[4] - cam[1]) * k, cz = cam[2] + (cam[5] - cam[2]) * k;
  cielo(c, P.hora, E.ta);
  c.save(); c.translate(W / 2, H / 2); c.scale(cz, cz); c.translate(-cx, -cy);
  const fd = FONDOS_DIB[P.f]; fd(c, { x: cx, y: cy, z: cz }, E.ta, P.hora, P.p);
  P.act.forEach(([id, pose, s], i) => {
    const x = cx - 160 + i * 300 + (pose === 'correr' ? k * 120 : 0);
    if (PERS[id]) persona(c, PERS[id], { x, y: 650, s, pose: pose || 'normal', expr: 'feliz', tiempo: E.ta + i });
    else criatura(c, id, { x, y: pose === 'vuela' ? 520 : 650, s, tiempo: E.ta + i * 2, vuela: pose === 'vuela' });
  });
  c.restore();
  if (P.rayos) lineasVelocidad(c, W, H, E.ta, 'rgba(255,255,255,0.3)', false);
}
function dibujarLetra(L, t) {
  const k = Math.min(1, (t - L.t) / Math.max(0.1, (L.fin - L.t) * 0.85));
  c.save();
  const y = H - 70;
  c.font = L.estilo === 'grito' || L.estilo === 'logo' ? '64px Bangers, sans-serif' : (L.estilo === 'coro' ? '800 44px Nunito, sans-serif' : '800 40px Nunito, sans-serif');
  if (L.estilo === 'logo') { c.restore(); return; }
  c.textAlign = 'left';
  const w = c.measureText(L.texto).width, x0 = W / 2 - w / 2;
  c.lineJoin = 'round'; c.lineWidth = 10; c.strokeStyle = 'rgba(20,6,40,0.95)'; c.strokeText(L.texto, x0, y);
  c.fillStyle = '#ffffff'; c.fillText(L.texto, x0, y);
  c.save(); c.beginPath(); c.rect(x0 - 5, y - 70, (w + 10) * k, 100); c.clip();
  c.fillStyle = L.estilo === 'coro' ? '#ffd23a' : L.estilo === 'grito' ? '#ff7a3a' : L.estilo === 'suave' ? '#bfe4ff' : '#7cf0c8';
  c.fillText(L.texto, x0, y);
  c.restore();
  c.restore();
}

// ---------- interfaz ----------
const $ = (id) => document.getElementById(id);
function fmt(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function actualizarBarra() {
  if (R.modo === 'menu') return;
  const total = R.modo === 'cap' ? R.total : INTROS[R.introN].dur;
  $('tiempo').textContent = fmt(R.reloj) + ' / ' + fmt(total);
  $('relleno').style.width = (100 * Math.min(1, R.reloj / total)) + '%';
}
function actualizarBotones() { $('bPlay').textContent = R.tocando ? '❚❚' : '▶'; $('cartelPlay').style.display = R.tocando ? 'none' : 'flex'; }
function marcarCapitulos() {
  const b = $('barra'); b.querySelectorAll('.marca').forEach((m) => m.remove());
  if (R.modo !== 'cap') return;
  R.caps.forEach((cp) => { const m = document.createElement('div'); m.className = 'marca'; m.style.left = (100 * cp.t / R.total) + '%'; m.title = cp.titulo; b.appendChild(m); });
}
function abrirCapitulo(cap) {
  R.modo = 'cap';
  prepararGuion(cap.guion, cap.titulo);
  $('menu').style.display = 'none'; $('reproductor').style.display = 'flex';
  $('tituloRep').textContent = cap.titulo;
  ajustar();
  marcarCapitulos();
  R.tocando = false; irA(0); actualizarBotones();
}
function abrirIntro(n) {
  R.modo = 'intro'; R.introN = n; R.reloj = 0;
  $('menu').style.display = 'none'; $('reproductor').style.display = 'flex';
  $('tituloRep').textContent = `Intro Temporada ${n} · «${INTROS[n].titulo}» (${INTROS[n].ritmo})`;
  ajustar(); marcarCapitulos(); R.tocando = false; actualizarBotones();
}
function volverMenu() { pausar(); R.modo = 'menu'; $('reproductor').style.display = 'none'; $('menu').style.display = 'block'; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
function finCapitulo() { AUDIO.detener(); VOZ.callar(); actualizarBotones(); }

function construirMenu() {
  const temps = $('temporadas');
  TEMPORADAS.forEach((T, i) => {
    const b = document.createElement('button'); b.className = 'pest' + (i === 0 ? ' activa' : ''); b.textContent = 'Temporada ' + T.n;
    b.onclick = () => { temps.querySelectorAll('.pest').forEach((x) => x.classList.remove('activa')); b.classList.add('activa'); mostrarTemporada(T); };
    temps.appendChild(b);
  });
  mostrarTemporada(TEMPORADAS[0]);
  const li = $('listaIntros');
  for (let n = 1; n <= 5; n++) {
    const C = INTROS[n];
    const d = document.createElement('button'); d.className = 'intro';
    d.innerHTML = `<b>Temporada ${n}</b><span>«${C.titulo}»</span><small>${C.ritmo} · ${fmt(C.dur)}</small>`;
    d.onclick = () => { abrirIntro(n); tocar(); };
    li.appendChild(d);
  }
}
function mostrarTemporada(T) {
  const l = $('episodios'); l.innerHTML = '';
  $('descTemp').textContent = T.desc;
  T.eps.forEach((ep, i) => {
    const d = document.createElement('button'); d.className = 'ep' + (ep.guion ? '' : ' bloqueado');
    d.innerHTML = `<div class="num">${i + 1}</div><div><b>${ep.titulo}</b><small>${ep.guion ? ep.sub : 'Próximamente'}</small></div><div class="dur">${ep.guion ? '▶ ' + fmt(duracionGuion(ep.guion)) : '🔒'}</div>`;
    if (ep.guion) d.onclick = () => { abrirCapitulo(ep); tocar(); };
    l.appendChild(d);
  });
}
function duracionGuion(g) { let t = 0; g.forEach((o) => { t += durOrden(o); }); return t; }

function ajustar() {
  const cont = $('pantalla'), r = cont.getBoundingClientRect();
  const s = Math.min(r.width / W, r.height / H);
  lienzo.style.width = (W * s) + 'px'; lienzo.style.height = (H * s) + 'px';
}
window.addEventListener('resize', ajustar);
document.addEventListener('fullscreenchange', () => setTimeout(ajustar, 50));

function iniciarUI() {
  construirMenu();
  $('bPlay').onclick = () => (R.tocando ? pausar() : tocar());
  $('cartelPlay').onclick = () => tocar();
  lienzo.onclick = () => (R.tocando ? pausar() : tocar());
  $('bAtras').onclick = () => saltar(-10);
  $('bAdelante').onclick = () => saltar(10);
  $('bMenu').onclick = volverMenu;
  $('bVoz').onclick = () => { VOZ.activa = !VOZ.activa; if (!VOZ.activa) { VOZ.callar(); R.vozFin = true; } $('bVoz').textContent = VOZ.activa ? '🗣️ Voces: SÍ' : '🗣️ Voces: NO'; };
  $('bPantalla').onclick = () => { const el = $('reproductor'); if (!document.fullscreenElement) (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el); else document.exitFullscreen(); };
  $('barra').onclick = (ev) => {
    const r = $('barra').getBoundingClientRect(), k = (ev.clientX - r.left) / r.width;
    if (R.modo === 'cap') irA(k * R.total);
    else { R.reloj = k * INTROS[R.introN].dur; if (R.tocando) AUDIO.tocar(INTROS[R.introN], R.reloj, false, 1); }
  };
  document.addEventListener('keydown', (ev) => {
    if (R.modo === 'menu') return;
    if (ev.code === 'Space') { ev.preventDefault(); R.tocando ? pausar() : tocar(); }
    if (ev.code === 'ArrowRight') saltar(10);
    if (ev.code === 'ArrowLeft') saltar(-10);
    if (ev.code === 'Escape') volverMenu();
  });
  ajustar();
  requestAnimationFrame(cuadro);
}
function saltar(s) {
  if (R.modo === 'cap') irA(Math.max(0, Math.min(R.total - 0.1, R.reloj + s)));
  else { R.reloj = Math.max(0, Math.min(INTROS[R.introN].dur, R.reloj + s)); if (R.tocando) AUDIO.tocar(INTROS[R.introN], R.reloj, false, 1); }
}
