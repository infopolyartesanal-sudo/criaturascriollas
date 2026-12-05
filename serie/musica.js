'use strict';
// ===== Motor de música y sonido de la serie (WebAudio, todo sintetizado) =====
const AUDIO = (() => {
  let ac = null, salida = null, revEnvio = null, sfxBus = null, ruido = null, curvaDist = null;
  const cacheKS = new Map();
  let bus = null, busRev = null, eventos = [], idx = 0, inicio = 0, timer = null, actual = null, enLoop = false, volMus = 0.9;

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function impulso(seg) {
    const sr = ac.sampleRate, n = Math.floor(sr * seg), b = ac.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6);
    }
    return b;
  }

  function ctx() {
    if (ac) return ac;
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
    salida = ac.createGain(); salida.gain.value = 0.85;
    salida.connect(comp); comp.connect(ac.destination);
    const rev = ac.createConvolver(); rev.buffer = impulso(2.4);
    revEnvio = ac.createGain(); revEnvio.gain.value = 1;
    revEnvio.connect(rev); rev.connect(salida);
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(salida);
    const sr = ac.sampleRate;
    ruido = ac.createBuffer(1, sr * 2, sr);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    curvaDist = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curvaDist[i] = Math.tanh(x * 9) * 0.8; }
    return ac;
  }

  // ---------- conexiones ----------
  let destSeco = null, destRev = null;
  function a(node, rev = 0.15) {
    node.connect(destSeco);
    if (rev > 0) { const g = ac.createGain(); g.gain.value = rev; node.connect(g); g.connect(destRev); }
  }
  function env(g, t, at, pico, dec, sus, fin) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(pico, t + at);
    g.gain.setTargetAtTime(sus, t + at, dec);
    g.gain.setTargetAtTime(0.0001, fin, 0.05);
  }
  function fuenteRuido(t, dur) {
    const s = ac.createBufferSource(); s.buffer = ruido;
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.1); return s;
  }

  // ---------- instrumentos ----------
  function bufKS(m, brillo) {
    const k = m + '|' + brillo;
    if (cacheKS.has(k)) return cacheKS.get(k);
    const sr = ac.sampleRate, f = mtof(m), N = Math.max(2, Math.round(sr / f)), len = Math.floor(sr * 2.2);
    const b = ac.createBuffer(1, len, sr), d = b.getChannelData(0);
    const ring = new Float32Array(N);
    let p = 0;
    for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; p = p + brillo * (r - p); ring[i] = p; }
    const dec = m > 76 ? 0.990 : m > 64 ? 0.994 : 0.997;
    for (let i = 0; i < len; i++) {
      const j = i % N, v = ring[j];
      d[i] = v;
      ring[j] = dec * 0.5 * (v + ring[(j + 1) % N]);
    }
    cacheKS.set(k, b);
    return b;
  }
  const I = {};
  I.pluck = (t, m, v = 0.5, dur = 1.5, brillo = 0.55, rev = 0.18) => {
    const s = ac.createBufferSource(); s.buffer = bufKS(m, brillo);
    const g = ac.createGain(); g.gain.setValueAtTime(v * 0.42, t);
    g.gain.setTargetAtTime(0.0001, t + dur, 0.06);
    s.connect(g); a(g, rev); s.start(t); s.stop(t + Math.min(2.2, dur + 0.4));
  };
  I.rasgueo = (t, notas, v = 0.5, dir = 1, dur = 0.5, brillo = 0.5, sep = 0.011) => {
    const ns = dir > 0 ? notas : notas.slice().reverse();
    ns.forEach((m, i) => I.pluck(t + i * sep, m, v * 0.75, dur, brillo, 0.12));
  };
  I.nota = (t, m, dur = 0.3, v = 0.4) => I.pluck(t, m, v, dur + 0.25, 0.8, 0.2);
  I.chasquido = (t, v = 0.4) => {
    const s = fuenteRuido(t, 0.06), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.8;
    const g = ac.createGain(); g.gain.setValueAtTime(v * 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    s.connect(f); f.connect(g); a(g, 0.05);
  };
  I.bombo = (t, v = 0.8, aro = false) => {
    if (aro) {
      const s = fuenteRuido(t, 0.06), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 1.6;
      const g = ac.createGain(); g.gain.setValueAtTime(v * 0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      s.connect(f); f.connect(g); a(g, 0.08);
      const o = ac.createOscillator(); o.type = 'square'; o.frequency.value = 520;
      const g2 = ac.createGain(); g2.gain.setValueAtTime(v * 0.08, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
      o.connect(g2); a(g2, 0.05); o.start(t); o.stop(t + 0.05);
      return;
    }
    const o = ac.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.2);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.95, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    o.connect(g); a(g, 0.15); o.start(t); o.stop(t + 0.6);
    const s = fuenteRuido(t, 0.08), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
    const g2 = ac.createGain(); g2.gain.setValueAtTime(v * 0.35, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    s.connect(f); f.connect(g2); a(g2, 0.1);
  };
  I.kick = (t, v = 0.9) => {
    const o = ac.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
    const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    o.connect(g); a(g, 0.02); o.start(t); o.stop(t + 0.35);
    const s = fuenteRuido(t, 0.02), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3000;
    const g2 = ac.createGain(); g2.gain.setValueAtTime(v * 0.25, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.015);
    s.connect(f); f.connect(g2); a(g2, 0);
  };
  I.snare = (t, v = 0.7) => {
    const s = fuenteRuido(t, 0.25), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1200;
    const g = ac.createGain(); g.gain.setValueAtTime(v * 0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    s.connect(f); f.connect(g); a(g, 0.2);
    const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(160, t + 0.08);
    const g2 = ac.createGain(); g2.gain.setValueAtTime(v * 0.5, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o.connect(g2); a(g2, 0.1); o.start(t); o.stop(t + 0.12);
  };
  I.hat = (t, v = 0.3, abierto = false) => {
    const d = abierto ? 0.35 : 0.045;
    const s = fuenteRuido(t, d), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500;
    const g = ac.createGain(); g.gain.setValueAtTime(v * 0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(f); f.connect(g); a(g, 0.05);
  };
  I.crash = (t, v = 0.5) => {
    const s = fuenteRuido(t, 1.6), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 4500;
    const g = ac.createGain(); g.gain.setValueAtTime(v * 0.45, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
    s.connect(f); f.connect(g); a(g, 0.25);
  };
  I.tom = (t, v = 0.7, f0 = 140) => {
    const o = ac.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(f0 * 1.4, t); o.frequency.exponentialRampToValueAtTime(f0, t + 0.1);
    const g = ac.createGain(); g.gain.setValueAtTime(v * 0.8, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o.connect(g); a(g, 0.15); o.start(t); o.stop(t + 0.4);
  };
  I.bajo = (t, m, dur = 0.4, v = 0.6, rock = false) => {
    const o = ac.createOscillator(); o.type = rock ? 'sawtooth' : 'triangle'; o.frequency.value = mtof(m);
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = rock ? 700 : 900;
    const g = ac.createGain(); env(g, t, 0.008, v * (rock ? 0.4 : 0.7), 0.25, v * (rock ? 0.25 : 0.4), t + dur);
    o.connect(f); f.connect(g); a(g, 0.03); o.start(t); o.stop(t + dur + 0.3);
  };
  I.acordeon = (t, notas, dur = 0.4, v = 0.4) => {
    if (!Array.isArray(notas)) notas = [notas];
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2300; f.Q.value = 1.5;
    const g = ac.createGain(); env(g, t, 0.035, v * 0.22, 0.2, v * 0.17, t + dur);
    const lfo = ac.createOscillator(); lfo.frequency.value = 5.6;
    const lg = ac.createGain(); lg.gain.value = v * 0.03; lfo.connect(lg); lg.connect(g.gain);
    lfo.start(t); lfo.stop(t + dur + 0.3);
    for (const m of notas) {
      for (const det of [-7, 7]) {
        const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det;
        o.connect(f); o.start(t); o.stop(t + dur + 0.3);
      }
    }
    f.connect(g); a(g, 0.2);
  };
  I.quena = (t, m, dur = 0.4, v = 0.5) => {
    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(m);
    const o2 = ac.createOscillator(); o2.type = 'triangle'; o2.frequency.value = mtof(m) * 2;
    const g2 = ac.createGain(); g2.gain.value = 0.12; o2.connect(g2);
    const vib = ac.createOscillator(); vib.frequency.value = 5.2;
    const vg = ac.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(mtof(m) * 0.012, t + Math.min(0.35, dur));
    vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
    const g = ac.createGain(); env(g, t, 0.05, v * 0.32, 0.3, v * 0.26, t + dur);
    o.connect(g); g2.connect(g); a(g, 0.35);
    [o, o2, vib].forEach((x) => { x.start(t); x.stop(t + dur + 0.3); });
    const s = fuenteRuido(t, 0.12), bf = ac.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = mtof(m) * 2; bf.Q.value = 2;
    const gn = ac.createGain(); gn.gain.setValueAtTime(v * 0.18, t); gn.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    s.connect(bf); bf.connect(gn); a(gn, 0.2);
  };
  I.lead = (t, m, dur = 0.3, v = 0.5, dist = false) => {
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = dist ? 3200 : 2400;
    const g = ac.createGain(); env(g, t, 0.01, v * (dist ? 0.2 : 0.22), 0.3, v * (dist ? 0.17 : 0.15), t + dur);
    const vib = ac.createOscillator(); vib.frequency.value = 5.8;
    const vg = ac.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(mtof(m) * 0.015, t + Math.min(0.3, dur));
    vib.connect(vg); vib.start(t); vib.stop(t + dur + 0.3);
    let entrada = f;
    if (dist) { const sh = ac.createWaveShaper(); sh.curve = curvaDist; sh.connect(f); entrada = sh; }
    for (const det of [-9, 9]) {
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det;
      vg.connect(o.frequency);
      const pre = ac.createGain(); pre.gain.value = dist ? 0.6 : 1; o.connect(pre); pre.connect(entrada);
      o.start(t); o.stop(t + dur + 0.3);
    }
    f.connect(g); a(g, 0.3);
  };
  I.electrica = (t, m, dur = 0.2, v = 0.6, mute = false, quinta = true) => {
    const sh = ac.createWaveShaper(); sh.curve = curvaDist;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = mute ? 1300 : 3600;
    const g = ac.createGain();
    if (mute) { g.gain.setValueAtTime(v * 0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + Math.min(0.16, dur + 0.05)); }
    else env(g, t, 0.004, v * 0.3, 0.5, v * 0.22, t + dur);
    const notas = quinta ? [m, m + 7, m + 12] : [m];
    for (const n of notas) for (const det of [-6, 6]) {
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(n); o.detune.value = det;
      const pg = ac.createGain(); pg.gain.value = 0.35; o.connect(pg); pg.connect(sh);
      o.start(t); o.stop(t + dur + 0.35);
    }
    sh.connect(f); f.connect(g); a(g, 0.12);
  };
  I.pad = (t, notas, dur = 2, v = 0.3) => {
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1300;
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.1, t + Math.min(0.8, dur / 2));
    g.gain.setTargetAtTime(0.0001, t + dur, 0.3);
    for (const m of notas) for (const det of [-10, 10]) {
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det;
      o.connect(f); o.start(t); o.stop(t + dur + 1.5);
    }
    f.connect(g); a(g, 0.5);
  };
  I.campana = (t, m, v = 0.4) => {
    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(m);
    const o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = mtof(m) * 2.76;
    const g = ac.createGain(); g.gain.setValueAtTime(v * 0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
    const g2 = ac.createGain(); g2.gain.value = 0.3; o2.connect(g2); g2.connect(g);
    o.connect(g); a(g, 0.4); o.start(t); o.stop(t + 1.5); o2.start(t); o2.stop(t + 1.5);
  };
  I.subida = (t, dur = 2, v = 0.4) => { // ruido que sube (riser)
    const s = fuenteRuido(t, dur), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 3;
    f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(8000, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(v * 0.5, t + dur);
    g.gain.setTargetAtTime(0.0001, t + dur, 0.03);
    s.connect(f); f.connect(g); a(g, 0.2);
  };

  // ---------- reproductor de canciones ----------
  function detener() {
    if (timer) { clearInterval(timer); timer = null; }
    if (bus) {
      const b = bus, br = busRev;
      try { b.gain.setTargetAtTime(0.0001, ac.currentTime, 0.05); br.gain.setTargetAtTime(0.0001, ac.currentTime, 0.05); } catch (e) { /* nada */ }
      setTimeout(() => { try { b.disconnect(); br.disconnect(); } catch (e) { /* nada */ } }, 400);
    }
    bus = null; actual = null;
  }
  function prog() {
    if (!actual) return;
    const hasta = ac.currentTime + 0.3;
    destSeco = bus; destRev = busRev;
    while (true) {
      if (idx >= eventos.length) {
        if (enLoop) { inicio += actual.dur; idx = 0; continue; }
        break;
      }
      const e = eventos[idx];
      if (inicio + e.t > hasta) break;
      idx++;
      const tt = inicio + e.t;
      if (tt < ac.currentTime - 0.05) continue;
      try { I[e.i](Math.max(tt, ac.currentTime), ...e.a); } catch (er) { /* nota perdida */ }
    }
    if (!enLoop && idx >= eventos.length && ac.currentTime > inicio + actual.dur + 4) detener();
  }
  function tocar(cancion, desde = 0, loop = false, vol = 1) {
    ctx();
    if (ac.state === 'suspended') ac.resume();
    detener();
    actual = cancion; eventos = cancion.eventos; enLoop = loop;
    bus = ac.createGain(); bus.gain.value = volMus * vol; bus.connect(salida);
    busRev = ac.createGain(); busRev.gain.value = volMus * vol; busRev.connect(revEnvio);
    let d = desde;
    if (loop && cancion.dur > 0) d = desde % cancion.dur;
    inicio = ac.currentTime + 0.06 - d;
    idx = 0;
    while (idx < eventos.length && eventos[idx].t < d - 0.01) idx++;
    prog();
    timer = setInterval(prog, 50);
  }
  function posicion() { return actual && ac ? ac.currentTime - inicio : 0; }
  function sfx(nombre, ...args) {
    if (!ac) return;
    destSeco = sfxBus; destRev = revEnvio;
    const t = ac.currentTime + 0.01;
    try { SFX[nombre] && SFX[nombre](t, ...args); } catch (e) { /* nada */ }
    destSeco = bus; destRev = busRev;
  }
  function pausar() { if (ac && ac.state === 'running') ac.suspend(); }
  function seguir() { if (ac && ac.state === 'suspended') ac.resume(); }

  // ---------- efectos de sonido ----------
  const SFX = {
    golpe: (t) => { I.kick(t, 1); I.snare(t, 0.6); I.crash(t, 0.2); },
    golpeSuave: (t) => { I.tom(t, 0.6, 110); I.chasquido(t, 0.4); },
    whoosh: (t) => {
      const s = fuenteRuido(t, 0.5), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
      f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(3500, t + 0.25); f.frequency.exponentialRampToValueAtTime(800, t + 0.45);
      const g = ac.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.15); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      s.connect(f); f.connect(g); a(g, 0.1);
    },
    fuego: (t) => {
      const s = fuenteRuido(t, 0.9), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(600, t); f.frequency.linearRampToValueAtTime(2500, t + 0.3);
      const g = ac.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.7, t + 0.08); g.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
      s.connect(f); f.connect(g); a(g, 0.2);
      for (let i = 0; i < 6; i++) I.chasquido(t + Math.random() * 0.6, 0.3);
    },
    agua: (t) => {
      const s = fuenteRuido(t, 0.8), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.value = 1400;
      const g = ac.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.6, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
      s.connect(f); f.connect(g); a(g, 0.3);
    },
    burbujas: (t) => {
      for (let i = 0; i < 8; i++) {
        const tt = t + i * 0.06 + Math.random() * 0.03, o = ac.createOscillator(); o.type = 'sine';
        const f0 = 400 + Math.random() * 500;
        o.frequency.setValueAtTime(f0, tt); o.frequency.exponentialRampToValueAtTime(f0 * 2.2, tt + 0.05);
        const g = ac.createGain(); g.gain.setValueAtTime(0.25, tt); g.gain.exponentialRampToValueAtTime(0.001, tt + 0.07);
        o.connect(g); a(g, 0.3); o.start(tt); o.stop(tt + 0.08);
      }
    },
    vapor: (t) => {
      const s = fuenteRuido(t, 1.5), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500;
      const g = ac.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.45, t + 0.1); g.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
      s.connect(f); f.connect(g); a(g, 0.4);
    },
    boleadora: (t) => {
      SFX.whoosh(t);
      const o = ac.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(300, t + 0.35); o.frequency.exponentialRampToValueAtTime(900, t + 0.45);
      const g = ac.createGain(); g.gain.setValueAtTime(0.15, t + 0.35); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o.connect(g); a(g, 0.2); o.start(t + 0.35); o.stop(t + 0.55);
      [76, 79, 83, 88].forEach((m, i) => I.campana(t + 0.45 + i * 0.07, m, 0.5));
    },
    brillo: (t) => { [84, 88, 91, 96].forEach((m, i) => I.campana(t + i * 0.06, m, 0.35)); },
    ding: (t) => { I.campana(t, 81, 0.5); I.campana(t + 0.12, 88, 0.45); },
    tero: (t) => {
      for (let i = 0; i < 4; i++) {
        const tt = t + i * 0.16, o = ac.createOscillator(); o.type = 'triangle';
        o.frequency.setValueAtTime(i % 2 ? 2100 : 2500, tt); o.frequency.exponentialRampToValueAtTime(i % 2 ? 1500 : 1800, tt + 0.1);
        const g = ac.createGain(); g.gain.setValueAtTime(0.18, tt); g.gain.exponentialRampToValueAtTime(0.001, tt + 0.12);
        o.connect(g); a(g, 0.3); o.start(tt); o.stop(tt + 0.13);
      }
    },
    pajarito: (t) => {
      for (let i = 0; i < 6; i++) {
        const tt = t + i * 0.09, o = ac.createOscillator(); o.type = 'sine';
        o.frequency.setValueAtTime(2800 + i * 120, tt); o.frequency.exponentialRampToValueAtTime(3600, tt + 0.05);
        const g = ac.createGain(); g.gain.setValueAtTime(0.12, tt); g.gain.exponentialRampToValueAtTime(0.001, tt + 0.07);
        o.connect(g); a(g, 0.3); o.start(tt); o.stop(tt + 0.08);
      }
    },
    alarma: (t) => {
      for (let i = 0; i < 8; i++) {
        const tt = t + i * 0.14, o = ac.createOscillator(); o.type = 'square'; o.frequency.value = i % 2 ? 1800 : 2200;
        const g = ac.createGain(); g.gain.setValueAtTime(0.08, tt); g.gain.setValueAtTime(0.0001, tt + 0.09);
        o.connect(g); a(g, 0); o.start(tt); o.stop(tt + 0.1);
      }
    },
    pasos: (t) => { for (let i = 0; i < 6; i++) I.tom(t + i * 0.17, 0.25, 90 + (i % 2) * 15); },
    puerta: (t) => { I.tom(t, 0.5, 80); I.chasquido(t + 0.02, 0.5); },
    grito: (t, tono = 1) => { // grito de criatura
      const o = ac.createOscillator(); o.type = 'sawtooth';
      const f0 = 520 * tono;
      o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 1.5, t + 0.12); o.frequency.linearRampToValueAtTime(f0 * 1.1, t + 0.3);
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600;
      const g = ac.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.25, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      o.connect(f); f.connect(g); a(g, 0.2); o.start(t); o.stop(t + 0.4);
    },
    estornudo: (t) => { SFX.grito(t, 1.4); SFX.fuego(t + 0.15); },
    tension: (t) => { I.pad(t, [40, 47, 52], 2.5, 0.6); I.bombo(t, 0.7); },
    risas: (t) => { for (let i = 0; i < 5; i++) SFX.grito(t + i * 0.12, 1.8 - i * 0.05); },
    fanfarria: (t) => { [[67, 0], [72, 0.15], [76, 0.3], [79, 0.45], [84, 0.7]].forEach(([m, d]) => I.lead(t + d, m, d === 0.7 ? 0.9 : 0.14, 0.6)); I.crash(t + 0.7, 0.4); },
    subida: (t) => I.subida(t, 1.2, 0.5),
    caida: (t) => {
      const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(120, t + 0.6);
      const g = ac.createGain(); g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      o.connect(g); a(g, 0.2); o.start(t); o.stop(t + 0.7);
    },
  };

  return { ctx, tocar, detener, posicion, sfx, pausar, seguir, I, mtof, get sonando() { return actual; } };
})();

// ===== Constructor de canciones =====
const NOTA_PC = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
function nota(n) { const m = n.match(/^([A-G][#b]?)(-?\d)$/); return 12 * (+m[2] + 1) + NOTA_PC[m[1]]; }
function acorde(sim, base = 52, trans = 0) {
  const m = sim.match(/^([A-G][#b]?)(m?)(7?)$/);
  const pc = (NOTA_PC[m[1]] + trans + 120) % 12;
  const r = base + ((pc - (base % 12)) + 12) % 12;
  const iv = m[2] ? [0, 3, 7] : [0, 4, 7];
  if (m[3]) iv.push(10);
  return { raiz: r, notas: iv.map((x) => r + x), menor: !!m[2] };
}
function guitarraVoz(sim, trans = 0) { const c = acorde(sim, 50, trans); return [c.raiz - 12, ...c.notas, c.notas[1] + 12].filter((x) => x >= 40); }

function nuevaCancion(u, compas, extra = {}) {
  const C = { u, compas, eventos: [], letras: [], tomas: [], dur: 0, ...extra };
  C.t = (bar, pos = 0) => (bar * compas + pos) * u;
  C.ev = (bar, pos, i, ...a) => { C.eventos.push({ t: C.t(bar, pos), i, a }); };
  C.mel = (bar, txt, inst, v = 0.55, trans = 0, extraArgs = []) => {
    let pos = 0;
    for (const tok of txt.trim().split(/\s+/)) {
      const [n, l] = tok.split('.');
      const largo = +l;
      if (n !== 'r') C.ev(bar, pos, inst, nota(n) + trans, largo * u * 0.92, v, ...extraArgs);
      pos += largo;
    }
  };
  C.letra = (bar, texto, barras = 2, estilo = '') => C.letras.push({ t: C.t(bar), fin: C.t(bar + barras), texto, estilo });
  C.toma = (bar, escena) => C.tomas.push({ t: C.t(bar), ...escena });
  C.cerrar = (barFin, cola = 2.5) => { C.eventos.sort((x, y) => x.t - y.t); C.dur = C.t(barFin) + cola; C.barras = barFin; return C; };
  return C;
}

// ---------- patrones por estilo ----------
function barChacarera(C, b, sim, inten = 2) {
  const g = guitarraVoz(sim), ac = acorde(sim, 64);
  const vs = [0.95, 0.45, 0.7, 0.75, 0.45, 0.8];
  for (let p = 0; p < 6; p++) {
    C.ev(b, p, 'rasgueo', g, vs[p] * (inten >= 1 ? 0.8 : 0.5), p % 2 ? -1 : 1, C.u * 1.1, 0.45);
    if (p === 2 || p === 5) C.ev(b, p, 'chasquido', 0.5);
  }
  if (inten >= 1) { C.ev(b, 0, 'bombo', 0.9); C.ev(b, 1, 'bombo', 0.5, true); C.ev(b, 2, 'bombo', 0.6, true); C.ev(b, 3, 'bombo', 0.75); C.ev(b, 4, 'bombo', 0.5, true); C.ev(b, 5, 'bombo', 0.65); }
  if (inten >= 1) { C.ev(b, 0, 'bajo', ac.raiz - 24, C.u * 2.5, 0.6); C.ev(b, 3, 'bajo', ac.raiz - 24 + 7, C.u * 2.5, 0.5); }
  if (inten >= 2) for (const p of [0, 2, 3, 5]) C.ev(b, p, 'rasgueo', ac.notas.concat(ac.notas[0] + 12), 0.4, p % 2 ? -1 : 1, C.u * 0.8, 0.85, 0.006);
}
function barChamame(C, b, sim, inten = 2) {
  const ac = acorde(sim, 62), g = guitarraVoz(sim);
  C.ev(b, 0, 'bajo', ac.raiz - 24, C.u * 2.6, 0.65); C.ev(b, 3, 'bajo', ac.raiz - 24 + 7, C.u * 2.6, 0.55);
  for (const p of [1, 2, 4, 5]) C.ev(b, p, 'acordeon', ac.notas, C.u * 0.7, inten >= 2 ? 0.55 : 0.35);
  C.ev(b, 0, 'rasgueo', g, 0.55, 1, C.u * 2, 0.4); C.ev(b, 3, 'rasgueo', g, 0.45, -1, C.u * 2, 0.4);
  if (inten >= 2) { C.ev(b, 0, 'bombo', 0.6); C.ev(b, 3, 'bombo', 0.35, true); }
}
function barFolkRock(C, b, sim, inten = 2) {
  const ac = acorde(sim, 52), g = guitarraVoz(sim);
  const patron = [[0, 1, 0.8], [2, 1, 0.6], [3, -1, 0.45], [5, -1, 0.5], [6, 1, 0.6], [7, -1, 0.45]];
  for (const [p, d, v] of patron) C.ev(b, p, 'rasgueo', g, v, d, C.u * 1.6, 0.5);
  if (inten >= 1) {
    C.ev(b, 0, 'kick', 0.85); C.ev(b, 2, 'snare', 0.6); C.ev(b, 5, 'kick', 0.6); C.ev(b, 6, 'snare', 0.65);
    for (let p = 0; p < 8; p++) C.ev(b, p, 'hat', p % 2 ? 0.25 : 0.4);
    for (let p = 0; p < 8; p += 2) C.ev(b, p, 'bajo', ac.raiz - 12 + (p === 6 ? 7 : 0), C.u * 1.8, 0.55);
  }
  if (inten >= 2) C.ev(b, 0, 'pad', ac.notas.map((x) => x + 12), C.u * 8, 0.5);
}
function barCarnavalito(C, b, sim, inten = 2) {
  const ac = acorde(sim, 64), g = guitarraVoz(sim);
  C.ev(b, 0, 'bombo', 0.95); C.ev(b, 2, 'bombo', 0.7); C.ev(b, 1, 'bombo', 0.45, true); C.ev(b, 3, 'bombo', 0.45, true);
  for (let p = 0; p < 4; p++) C.ev(b, p, 'rasgueo', ac.notas.concat(ac.notas[0] + 12), p % 2 ? 0.35 : 0.55, p % 2 ? -1 : 1, C.u * 0.9, 0.85, 0.006);
  C.ev(b, 0, 'bajo', ac.raiz - 24, C.u * 1.6, 0.6); C.ev(b, 2, 'bajo', ac.raiz - 24 + 7, C.u * 1.6, 0.5);
  if (inten >= 2) {
    C.ev(b, 0, 'kick', 0.8); C.ev(b, 1, 'snare', 0.5); C.ev(b, 2, 'kick', 0.7); C.ev(b, 3, 'snare', 0.6);
    C.ev(b, 0, 'electrica', acorde(sim, 40).raiz, C.u * 1.8, 0.4); C.ev(b, 2, 'electrica', acorde(sim, 40).raiz, C.u * 1.8, 0.35);
    for (let p = 0; p < 4; p++) C.ev(b, p + 0.5, 'hat', 0.25);
  } else C.ev(b, 0, 'rasgueo', g, 0.4, 1, C.u * 3, 0.4);
}
function barRock(C, b, sim, sec, trans = 0) {
  const ac = acorde(sim, 40, trans), r = ac.raiz;
  const arm = acorde(sim, 59, trans);
  if (sec === 'limpio' || sec === 'puente') {
    const arp = [arm.notas[0], arm.notas[1], arm.notas[2], arm.notas[0] + 12, arm.notas[2], arm.notas[1], arm.notas[0] + 12, arm.notas[2]];
    arp.forEach((m, p) => C.ev(b, p, 'pluck', m, 0.5, C.u * 3, 0.85, 0.35));
    C.ev(b, 0, 'pad', arm.notas, C.u * 8, sec === 'puente' ? 0.7 : 0.5);
    C.ev(b, 0, 'bajo', r, C.u * 7, 0.35);
    if (sec === 'puente') { C.ev(b, 0, 'kick', 0.5); C.ev(b, 4, 'snare', 0.3); for (let p = 0; p < 8; p += 2) C.ev(b, p, 'hat', 0.2); }
    return;
  }
  const dobleBombo = sec === 'final';
  // batería
  if (sec === 'riff' || sec === 'verso') {
    for (const p of [0, 3, 4]) C.ev(b, p, 'kick', 0.9);
    C.ev(b, 2, 'snare', 0.75); C.ev(b, 6, 'snare', 0.8);
    for (let p = 0; p < 8; p++) C.ev(b, p, 'hat', p % 2 ? 0.2 : 0.38);
  } else {
    if (dobleBombo) for (let p = 0; p < 8; p += 0.5) C.ev(b, p, 'kick', 0.65);
    else for (const p of [0, 1.5, 2, 4, 5.5, 6]) C.ev(b, p, 'kick', 0.9);
    C.ev(b, 2, 'snare', 0.85); C.ev(b, 6, 'snare', 0.9);
    for (let p = 0; p < 8; p++) C.ev(b, p, 'hat', 0.3, p % 2 === 1);
  }
  // guitarras y bajo
  if (sec === 'riff') {
    const fig = [[0, 0, 0.5], [0.5, 0, 0.5], [1, 0, 0.5], [1.5, 3, 0.5], [2, 0, 0.5], [3, 5, 1], [4, 0, 0.5], [4.5, 0, 0.5], [5, 7, 1], [6, 5, 0.5], [6.5, 3, 0.5], [7, 2, 1]];
    for (const [p, iv, l] of fig) { C.ev(b, p, 'electrica', r + iv, C.u * l, 0.75, l < 1); C.ev(b, p, 'bajo', r - 12 + iv, C.u * l, 0.5, true); }
  } else if (sec === 'verso') {
    for (let p = 0; p < 8; p++) { C.ev(b, p, 'electrica', r, C.u, 0.55, true); C.ev(b, p, 'bajo', r - 12, C.u * 0.9, 0.45, true); }
  } else {
    C.ev(b, 0, 'electrica', r, C.u * 3.8, 0.75); C.ev(b, 4, 'electrica', r, C.u * 3.8, 0.7);
    for (let p = 0; p < 8; p++) C.ev(b, p, 'bajo', r - 12, C.u * 0.9, 0.5, true);
    C.ev(b, 0, 'pad', arm.notas, C.u * 8, 0.45);
  }
}
function remate(C, b) { // redoble al final de una parte
  [4, 5, 6, 7].forEach((p, i) => C.ev(b, p, 'tom', 0.7, 200 - i * 30));
  C.ev(b, 4, 'snare', 0.5); C.ev(b, 6, 'snare', 0.6); C.ev(b, 7, 'snare', 0.7); C.ev(b, 7.5, 'snare', 0.8);
}

// ===== Las cinco intros =====
const INTROS = {};

// --- Temporada 1: chacarera (el campo) ---
INTROS[1] = (() => {
  const C = nuevaCancion(0.21, 6, { titulo: 'Camino Criollo', ritmo: 'Chacarera', temporada: 1 });
  const verso = ['Am', 'Am', 'E7', 'E7', 'E7', 'E7', 'Am', 'Am'];
  const coro = ['C', 'G', 'Am', 'E7', 'F', 'G', 'E7', 'Am'];
  const mVerso = ['E5.1 E5.1 E5.1 D5.1 C5.1 D5.1', 'E5.2 C5.1 A4.3', 'B4.1 B4.1 B4.1 C5.1 D5.1 E5.1', 'D5.2 B4.1 G#4.3',
    'B4.1 C5.1 D5.1 E5.1 F5.1 E5.1', 'D5.2 C5.1 B4.3', 'C5.1 B4.1 A4.1 B4.1 C5.1 B4.1', 'A4.6'];
  const mCoro = ['E5.2 E5.1 G5.2 E5.1', 'D5.2 B4.1 D5.3', 'C5.1 C5.1 E5.1 A5.2 G5.1', 'G#5.3 E5.3',
    'F5.2 F5.1 A5.2 F5.1', 'G5.2 D5.1 B4.3', 'B4.1 C5.1 D5.1 E5.1 D5.1 B4.1', 'A4.6'];
  let b = 0;
  // intro
  verso.forEach((s, i) => barChacarera(C, b + i, s, i < 4 ? 0 : 2));
  C.mel(b + 4, 'E5.3 G#5.3 B5.6 A5.3 E5.3 A5.6', 'quena', 0.6);
  b += 8;
  const estrofa = (lineas) => {
    verso.forEach((s, i) => barChacarera(C, b + i, s, 2));
    mVerso.forEach((m, i) => C.mel(b + i, m, 'quena', 0.55));
    lineas.forEach((l, i) => C.letra(b + i * 2, l, 2));
    b += 8;
  };
  estrofa(['Sale el sol en Pueblo Tero,', 'canta el tero en el corral,', 'con mi gorra y mi boleadora', '¡hoy empieza mi andar!']);
  estrofa(['Por la pampa y por la sierra', 'voy con mi amigo de fuego,', 'si me caigo me levanto', '¡y lo intentamos de nuevo!']);
  // zapateo instrumental
  verso.forEach((s, i) => barChacarera(C, b + i, s, 2));
  mCoro.forEach((m, i) => i % 2 === 0 && C.mel(b + i, 'A5.1 G5.1 E5.1 A5.1 G5.1 E5.1', 'quena', 0.45));
  C.letra(b + 2, '¡Zapateá, Felipe, zapateá!', 4, 'grito');
  b += 8;
  // pre
  ['Dm', 'Dm', 'E7', 'E7'].forEach((s, i) => barChacarera(C, b + i, s, 2));
  C.mel(b, 'D5.3 F5.3 A5.3 F5.3 E5.3 G#5.3 B5.6', 'quena', 0.6);
  C.letra(b, 'Un hornero, un ajolote...', 2); C.letra(b + 2, '¡la aventura ya empezó!', 2);
  b += 4;
  const estribillo = (lineas) => {
    coro.forEach((s, i) => barChacarera(C, b + i, s, 2));
    mCoro.forEach((m, i) => C.mel(b + i, m, 'quena', 0.65));
    lineas.forEach((l, i) => C.letra(b + i * 2, l, 2, 'coro'));
    b += 8;
  };
  estribillo(['¡Criaturas Criollas, vamos a jugar!', 'de La Quiaca hasta Ushuaia', '¡Criaturas Criollas, vení a pelear!', 'con el corazón criollo, ¡nadie nos va a parar!']);
  estribillo(['¡Criaturas Criollas, vamos a jugar!', 'por la pampa y la montaña', '¡Criaturas Criollas, vení a pelear!', 'con el corazón criollo, ¡nadie nos va a parar!']);
  C.letra(b, '¡Aro, aro, aro!', 2, 'grito');
  ['Am', 'E7', 'Am', 'Am'].forEach((s, i) => barChacarera(C, b + i, s, i < 3 ? 2 : 0));
  C.mel(b, 'A5.2 G5.1 E5.3 G#5.2 B5.1 E5.3 A5.6', 'quena', 0.6);
  b += 3;
  C.ev(b, 0, 'rasgueo', guitarraVoz('Am'), 1, 1, 2.5, 0.5); C.ev(b, 0, 'bombo', 1); C.ev(b, 0, 'bajo', 33, 2.4, 0.7);
  C.ev(b, 0, 'quena', nota('A5'), 2.2, 0.6);
  return C.cerrar(b + 1, 2.5);
})();

// --- Temporada 2: chamamé (la selva) ---
INTROS[2] = (() => {
  const C = nuevaCancion(0.19, 6, { titulo: 'Tierra Colorada', ritmo: 'Chamamé', temporada: 2 });
  const verso = ['D', 'D', 'A7', 'A7', 'A7', 'A7', 'D', 'D'];
  const coro = ['G', 'G', 'D', 'D', 'A7', 'A7', 'D', 'D'];
  const mVerso = ['F#5.1 F#5.1 G5.1 A5.2 F#5.1', 'E5.2 D5.1 F#5.3', 'E5.1 E5.1 F#5.1 G5.2 E5.1', 'C#5.2 E5.1 A4.3',
    'G5.1 G5.1 F#5.1 E5.1 F#5.1 G5.1', 'A5.2 G5.1 E5.3', 'F#5.1 E5.1 D5.1 E5.1 F#5.1 E5.1', 'D5.6'];
  const mCoro = ['B5.2 B5.1 B5.2 A5.1', 'G5.2 B5.1 D6.3', 'A5.2 A5.1 A5.2 F#5.1', 'D5.6',
    'E5.1 F#5.1 G5.1 A5.1 B5.1 C#6.1', 'D6.2 C#6.1 A5.3', 'B5.1 A5.1 F#5.1 A5.1 F#5.1 E5.1', 'D5.6'];
  let b = 0;
  verso.forEach((s, i) => barChamame(C, b + i, s, i < 4 ? 1 : 2));
  mCoro.forEach((m, i) => i >= 4 && C.mel(b + i, mVerso[i], 'acordeon', 0.5));
  b += 8;
  const estrofa = (lineas) => {
    verso.forEach((s, i) => barChamame(C, b + i, s, 2));
    mVerso.forEach((m, i) => C.mel(b + i, m, 'lead', 0.5));
    lineas.forEach((l, i) => C.letra(b + i * 2, l, 2));
    b += 8;
  };
  estrofa(['Por el río Paraná', 'navega mi corazón,', 'en la selva colorada', 'suena un viejo acordeón.']);
  estrofa(['Tengo un huevo celeste', 'que guarda frío y amor,', 'y un brotecito de ombú', 'que ya me eligió.']);
  const estribillo = (lineas) => {
    coro.forEach((s, i) => barChamame(C, b + i, s, 2));
    mCoro.forEach((m, i) => C.mel(b + i, m, 'lead', 0.6));
    lineas.forEach((l, i) => C.letra(b + i * 2, l, 2, 'coro'));
    b += 8;
  };
  estribillo(['¡Seguí, seguí, que la selva te espera!', 'del Iberá hasta la nieve,', '¡la Argentina entera!', 'Criaturas Criollas, ¡a toda carrera!']);
  C.letra(b, '¡Sapucay! ¡Aaaaijú!', 2, 'grito');
  verso.forEach((s, i) => barChamame(C, b + i, s, 2));
  mVerso.forEach((m, i) => C.mel(b + i, m, 'acordeon', 0.5, 12));
  b += 8;
  estribillo(['¡Seguí, seguí, que la selva te espera!', 'del Iberá hasta la nieve,', '¡la Argentina entera!', 'Criaturas Criollas, ¡a toda carrera!']);
  ['G', 'A7', 'D'].forEach((s, i) => barChamame(C, b + i, s, 2));
  C.mel(b, 'B5.3 G5.3 C#6.3 A5.3 D6.6', 'lead', 0.6);
  b += 3;
  C.ev(b, 0, 'acordeon', acorde('D', 62).notas, 2, 0.6); C.ev(b, 0, 'bajo', 38, 2, 0.6); C.ev(b, 0, 'bombo', 0.9);
  return C.cerrar(b + 1, 2.5);
})();

// --- Temporada 3: folk-rock patagónico (el viento del sur) ---
INTROS[3] = (() => {
  const C = nuevaCancion(0.254, 8, { titulo: 'Viento del Sur', ritmo: 'Folk-rock patagónico', temporada: 3 });
  const verso = ['Em', 'Em', 'C', 'C', 'G', 'G', 'D', 'D'];
  const coro = ['C', 'D', 'G', 'Em', 'C', 'D', 'Em', 'Em'];
  const mVerso = ['B4.2 B4.1 B4.1 G4.1 A4.1 B4.2', 'E5.4 D5.2 B4.2', 'C5.2 C5.1 C5.1 E5.1 D5.1 C5.2', 'B4.4 A4.2 G4.2',
    'B4.2 B4.1 D5.1 D5.1 E5.1 D5.2', 'B4.4 G4.2 A4.2', 'A4.2 A4.1 B4.1 C5.1 B4.1 A4.2', 'F#4.4 r.4'];
  const mCoro = ['E5.3 E5.1 G5.4', 'F#5.3 F#5.1 A5.4', 'G5.2 G5.1 G5.1 B5.2 G5.2', 'E5.8',
    'E5.2 E5.2 G5.2 E5.2', 'F#5.2 E5.2 D5.2 F#5.2', 'G5.4 F#5.2 D5.2', 'E5.8'];
  let b = 0;
  ['Em', 'C', 'G', 'D'].forEach((s, i) => barFolkRock(C, b + i, s, i < 2 ? 0 : 1));
  C.mel(b + 2, 'B5.2 A5.2 G5.2 E5.2 F#5.4 D5.4', 'lead', 0.5);
  b += 4;
  const estrofa = (lineas) => {
    verso.forEach((s, i) => barFolkRock(C, b + i, s, 1));
    mVerso.forEach((m, i) => C.mel(b + i, m, 'lead', 0.5, 12));
    lineas.forEach((l, i) => C.letra(b + i * 2, l, 2));
    b += 8;
  };
  estrofa(['Viento del sur que golpea mi cara,', 'la noche es larga en el fin del mundo,', 'tengo un hadita que brilla de noche', 'y un dragón que no le teme a nada.']);
  estrofa(['Las sombras vuelven, los clanes despiertan,', 'pero mi equipo ya está completo:', 'seis corazones y un solo camino', 'hasta el faro del fin del mundo.']);
  const estribillo = (lineas) => {
    coro.forEach((s, i) => barFolkRock(C, b + i, s, 2));
    C.ev(b, 0, 'crash', 0.5);
    mCoro.forEach((m, i) => C.mel(b + i, m, 'lead', 0.6));
    lineas.forEach((l, i) => C.letra(b + i * 2, l, 2, 'coro'));
    b += 8;
  };
  estribillo(['¡Más allá, más allá,', 'donde el viento se va!', 'Criaturas Criollas,', '¡nadie nos va a frenar!']);
  estribillo(['¡Más allá, más allá,', 'donde el viento se va!', 'Criaturas Criollas,', '¡nadie nos va a frenar!']);
  barFolkRock(C, b, 'C', 2); barFolkRock(C, b + 1, 'D', 2);
  C.mel(b, 'G5.4 A5.4 B5.8', 'lead', 0.6);
  b += 2;
  C.ev(b, 0, 'rasgueo', guitarraVoz('Em'), 1, 1, 2.5, 0.5); C.ev(b, 0, 'crash', 0.6); C.ev(b, 0, 'kick', 1); C.ev(b, 0, 'bajo', 40, 2.4, 0.6);
  C.ev(b, 0, 'pad', [64, 67, 71], 2.5, 0.6);
  return C.cerrar(b + 1, 2.5);
})();

// --- Temporada 4: carnavalito con rock (la cordillera) ---
INTROS[4] = (() => {
  const C = nuevaCancion(0.2, 4, { titulo: 'Fuego en la Cumbre', ritmo: 'Carnavalito-rock', temporada: 4 });
  const vL = [['Am', 'Am', 'C', 'C'], ['G', 'G', 'Am', 'Am'], ['Am', 'Am', 'C', 'C'], ['G', 'G', 'E', 'E']];
  const cL = [['F', 'F', 'G', 'G'], ['C', 'C', 'Am', 'Am'], ['F', 'F', 'G', 'G'], ['E', 'E', 'Am', 'Am']];
  const mV = [['E5.1 E5.1 E5.1 G5.1', 'A5.2 G5.1 E5.1', 'G5.1 G5.1 E5.1 D5.1', 'C5.4'],
    ['D5.1 D5.1 E5.1 G5.1', 'D5.2 C5.1 A4.1', 'C5.1 A4.1 G4.1 A4.1', 'A4.4'],
    ['E5.1 E5.1 E5.1 G5.1', 'A5.2 G5.1 E5.1', 'G5.1 G5.1 E5.1 D5.1', 'C5.4'],
    ['D5.1 D5.1 E5.1 G5.1', 'A5.2 G5.1 E5.1', 'D5.1 E5.1 D5.1 B4.1', 'G#4.4']];
  const mC = [['A5.1 A5.1 A5.1 C6.1', 'A5.2 G5.2', 'G5.1 G5.1 G5.1 B5.1', 'D6.4'],
    ['C6.1 B5.1 A5.1 G5.1', 'E5.2 G5.2', 'A5.1 G5.1 E5.1 D5.1', 'E5.4'],
    ['A5.1 A5.1 A5.1 C6.1', 'A5.2 G5.2', 'G5.1 G5.1 G5.1 B5.1', 'D6.4'],
    ['G#5.1 G#5.1 B5.1 G#5.1', 'E5.2 E5.2', 'A5.1 B5.1 C6.1 B5.1', 'A5.4']];
  let b = 0;
  vL[0].concat(vL[1]).forEach((s, i) => barCarnavalito(C, b + i, s, i < 4 ? 1 : 2));
  mV[0].concat(mV[1]).forEach((m, i) => C.mel(b + i, m, 'quena', 0.55));
  b += 8;
  const bloque = (L, M, lineas, estilo, inst) => {
    L.forEach((linea, li) => {
      linea.forEach((s, i) => barCarnavalito(C, b + i, s, 2));
      M[li].forEach((m, i) => C.mel(b + i, m, inst, 0.6));
      C.letra(b, lineas[li], 4, estilo);
      b += 4;
    });
  };
  bloque(vL, mV, ['Sube, sube la montaña,', 'quena, charango y tambor,', 'el volcán ruge en la noche', '¡y mi dragón ruge mejor!'], '', 'quena');
  C.ev(b, 0, 'crash', 0.6);
  bloque(cL, mC, ['¡Arriba, arriba, a la cumbre a ganar!', 'el volcán ya está rugiendo,', '¡arriba, arriba, no hay que parar!', 'Criaturas Criollas, ¡el titán va a despertar!'], 'coro', 'lead');
  bloque(vL, mV, ['Las dunas rojas de Tatón,', 'la laguna y su flamenco,', 'mi equipo sube conmigo', 'con el corazón contento.'], '', 'quena');
  C.ev(b, 0, 'crash', 0.6);
  bloque(cL, mC, ['¡Arriba, arriba, a la cumbre a ganar!', 'el volcán ya está rugiendo,', '¡arriba, arriba, no hay que parar!', 'Criaturas Criollas, ¡el titán va a despertar!'], 'coro', 'lead');
  ['F', 'G', 'E', 'E'].forEach((s, i) => barCarnavalito(C, b + i, s, 2));
  C.mel(b, 'A5.2 C6.2 B5.2 D6.2 E6.8', 'quena', 0.6);
  b += 4;
  C.ev(b, 0, 'electrica', 45, 2.4, 0.7); C.ev(b, 0, 'crash', 0.7); C.ev(b, 0, 'bombo', 1); C.ev(b, 0, 'kick', 1);
  C.ev(b, 0, 'rasgueo', acorde('Am', 64).notas, 0.8, 1, 2, 0.85);
  return C.cerrar(b + 1, 2.5);
})();

// --- Temporada 5: rock nacional / heavy metal (la Liga) — 2 minutos ---
INTROS[5] = (() => {
  const C = nuevaCancion(0.2, 8, { titulo: 'Corazón de Campeón', ritmo: 'Rock pesado', temporada: 5 });
  let b = 0;
  const intro = ['Em', 'C', 'G', 'D', 'Em', 'C', 'G', 'D'];
  intro.forEach((s, i) => barRock(C, b + i, s, 'limpio'));
  const mIntro = ['B4.2 B4.2 G4.2 E4.2', 'G4.3 A4.1 B4.4', 'D5.2 D5.2 B4.2 G4.2', 'A4.6 r.2', 'B4.2 B4.2 G4.2 E4.2', 'G4.3 A4.1 B4.4', 'D5.2 E5.2 D5.2 B4.2', 'F#4.4 r.4'];
  mIntro.forEach((m, i) => C.mel(b + i, m, 'lead', 0.4, 12));
  ['Me acuerdo de aquel día:', 'la boleadora en la mesa,', 'una lagartija de fuego', 'y una gran promesa...'].forEach((l, i) => C.letra(b + i * 2, l, 2, 'suave'));
  C.ev(b + 6, 0, 'subida', C.u * 16, 0.6);
  b += 8;
  // riff
  C.ev(b, 0, 'crash', 0.8);
  ['Em', 'Em', 'C', 'D'].forEach((s, i) => barRock(C, b + i, s, 'riff'));
  remate(C, b + 3);
  C.letra(b, '¡CRIATURAS CRIOLLAS!', 4, 'logo');
  b += 4;
  const mV = ['E5.1 E5.1 E5.1 E5.1 D5.1 E5.1 G5.2', 'E5.6 r.2', 'E5.1 E5.1 E5.1 G5.1 A5.2 G5.2', 'F#5.4 D5.4'];
  const verso = (lineas) => {
    ['Em', 'Em', 'C', 'D', 'Em', 'Em', 'C', 'D'].forEach((s, i) => barRock(C, b + i, s, 'verso'));
    mV.concat(mV.slice(0, 3), ['F#5.2 G5.2 A5.4']).forEach((m, i) => C.mel(b + i, m, 'lead', 0.55, 0, [true]));
    lineas.forEach((l, i) => C.letra(b + i * 2, l, 2));
    b += 8;
  };
  verso(['Crucé la puna y la selva,', 'el viento del fin del mundo,', 'caí mil veces al barro', '¡y me levanté en un segundo!']);
  verso(['Tengo seis amigos que no me sueltan,', 'seis corazones latiendo a la vez,', 'hoy la Liga me está esperando', '¡y no tengo miedo, ya ves!']);
  // pre-estribillo
  ['C', 'C', 'D', 'D'].forEach((s, i) => barRock(C, b + i, s, 'coro'));
  C.mel(b, 'G5.2 G5.2 G5.2 A5.2 B5.6 r.2 A5.2 A5.2 A5.2 B5.2 D6.4 B5.2 A5.2', 'lead', 0.6, 0, [true]);
  C.letra(b, 'Que suene fuerte la tribuna,', 2); C.letra(b + 2, '¡que tiemble todo el estadio!', 2);
  remate(C, b + 3);
  b += 4;
  const mC = ['B5.2 B5.1 G5.1 B5.4', 'C6.2 B5.1 A5.1 G5.4', 'D5.2 G5.2 B5.2 D6.2', 'C6.3 B5.1 A5.4',
    'B5.2 B5.1 G5.1 B5.4', 'C6.2 B5.1 A5.1 G5.2 E5.2', 'F#5.2 G5.2 A5.2 B5.2', 'A5.4 F#5.4'];
  const coro = ['Em', 'C', 'G', 'D', 'Em', 'C', 'D', 'D'];
  const estribillo = (lineas, sec = 'coro', trans = 0) => {
    C.ev(b, 0, 'crash', 0.8);
    coro.forEach((s, i) => { barRock(C, b + i, s, sec, trans); if (i % 2 === 0) C.ev(b + i, 0, 'crash', 0.45); });
    mC.forEach((m, i) => C.mel(b + i, m, 'lead', 0.7, trans, [true]));
    lineas.forEach((l, i) => C.letra(b + i * 2, l, 2, 'coro'));
    b += 8;
  };
  estribillo(['¡Quiero ganar! ¡Quiero llegar!', 'hasta la cima voy a volar,', 'con mis criaturas a mi lado', '¡nadie me va a frenar!']);
  estribillo(['¡Quiero ganar! ¡Voy a luchar!', 'por cada sueño que vi pasar,', 'corazón de campeón:', '¡la Liga Criolla va a temblar!']);
  // solo
  const escala = [52, 55, 57, 59, 62, 64, 67, 69, 71, 74, 76, 79];
  ['Em', 'C', 'G', 'D', 'Em', 'C', 'G', 'D'].forEach((s, i) => {
    barRock(C, b + i, s, 'coro');
    const base = 3 + (i % 4) * 2 + (i >= 4 ? 2 : 0);
    for (let p = 0; p < 8; p += 0.5) {
      const k = Math.max(0, Math.min(escala.length - 1, base + Math.round(Math.sin((p + i * 3) * 1.3) * 2.5 + (p / 8) * 2)));
      const largo = p === 7.5 || (p === 3.5 && i % 2) ? 0.5 : 0.5;
      C.ev(b + i, p, 'lead', escala[k] + 12, C.u * largo * 0.9, 0.6, true);
    }
  });
  C.letra(b, '¡SOLO DE GUITARRA!', 8, 'grito');
  b += 8;
  // puente
  ['C', 'D', 'Em', 'Em', 'C', 'D', 'B', 'B'].forEach((s, i) => barRock(C, b + i, s, 'puente'));
  C.mel(b, 'G5.2 G5.2 A5.4 B5.8 G5.2 G5.2 A5.4 B5.8 C6.2 C6.2 B5.4 A5.8 B5.4 A5.4 F#5.4 D#5.4', 'lead', 0.5);
  ['Y si un día pierdo,', 'me vuelvo a parar,', 'porque un campeón de verdad', 'nunca deja de soñar.'].forEach((l, i) => C.letra(b + i * 2, l, 2, 'suave'));
  C.ev(b + 6, 0, 'subida', C.u * 16, 0.7);
  for (let p = 0; p < 8; p += 0.5) C.ev(b + 7, p, 'snare', 0.3 + p * 0.07);
  b += 8;
  // estribillo final, un tono más arriba, con doble bombo
  estribillo(['¡Quiero ganar! ¡Quiero llegar!', 'hasta la cima voy a volar,', 'corazón de campeón:', '¡CRIATURAS CRIOLLAS!'], 'final', 2);
  // cierre
  ['Em', 'C', 'D'].forEach((s, i) => barRock(C, b + i, s, 'final', 2));
  remate(C, b + 2);
  b += 3;
  C.ev(b, 0, 'electrica', 42, 3, 0.9); C.ev(b, 0, 'crash', 1); C.ev(b, 0, 'kick', 1); C.ev(b, 0, 'bajo', 30, 3, 0.7, true);
  C.ev(b, 0, 'lead', nota('F#6'), 2.8, 0.7, true); C.ev(b, 0, 'pad', [66, 69, 73], 3, 0.6);
  return C.cerrar(b + 1, 3);
})();

// ===== Músicas de fondo del capítulo (se repiten en loop) =====
const FONDOS = {};
FONDOS.campo = (() => {
  const C = nuevaCancion(0.32, 6);
  ['Am', 'C', 'G', 'Am', 'F', 'C', 'E7', 'Am'].forEach((s, i) => {
    const a = acorde(s, 52);
    [a.notas[0] - 12, a.notas[0], a.notas[1], a.notas[2], a.notas[1], a.notas[0]].forEach((m, p) => C.ev(i, p, 'pluck', m, 0.38, 1.2, 0.4, 0.3));
  });
  C.mel(4, 'E5.3 D5.3 C5.3 B4.3 E5.6 r.6', 'quena', 0.28);
  return C.cerrar(8, 0);
})();
FONDOS.manana = (() => {
  const C = nuevaCancion(0.24, 8);
  ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G'].forEach((s, i) => {
    const a = acorde(s, 60);
    for (let p = 0; p < 8; p += 2) C.ev(i, p, 'pluck', a.notas[(p / 2) % 3] + (p === 6 ? 12 : 0), 0.35, 0.8, 0.7, 0.2);
    C.ev(i, 0, 'bajo', a.raiz - 24, C.u * 3, 0.4); C.ev(i, 4, 'bajo', a.raiz - 17, C.u * 3, 0.35);
  });
  C.mel(0, 'E5.2 G5.2 C6.4 B5.2 G5.2 D5.4 C5.2 E5.2 A5.4 F5.4 r.4 E5.2 G5.2 C6.4 B5.2 D6.2 G5.4 A5.4 F5.4 G5.8', 'quena', 0.3);
  return C.cerrar(8, 0);
})();
FONDOS.comedia = (() => {
  const C = nuevaCancion(0.17, 8);
  ['C', 'C', 'F', 'G', 'C', 'Am', 'F', 'G'].forEach((s, i) => {
    const a = acorde(s, 60);
    C.ev(i, 0, 'bajo', a.raiz - 24, C.u, 0.5); C.ev(i, 4, 'bajo', a.raiz - 17, C.u, 0.45);
    C.ev(i, 2, 'pluck', a.notas[1] + 12, 0.35, 0.2, 0.9, 0.1); C.ev(i, 6, 'pluck', a.notas[2] + 12, 0.35, 0.2, 0.9, 0.1);
    C.ev(i, 2, 'chasquido', 0.3); C.ev(i, 6, 'chasquido', 0.3);
  });
  C.mel(0, 'G5.1 r.1 E5.1 r.1 G5.1 A5.1 G5.2 F5.1 r.1 A5.1 r.1 B5.1 r.1 D6.2', 'nota', 0.5);
  return C.cerrar(8, 0);
})();
FONDOS.lab = (() => {
  const C = nuevaCancion(0.22, 8);
  ['Dm', 'G', 'C', 'Am', 'Dm', 'G', 'C', 'C'].forEach((s, i) => {
    const a = acorde(s, 64);
    for (let p = 0; p < 8; p++) C.ev(i, p, 'pluck', a.notas[[0, 1, 2, 1][p % 4]] + (p >= 4 ? 12 : 0), 0.22, 0.4, 0.85, 0.3);
    C.ev(i, 0, 'pad', acorde(s, 52).notas, C.u * 8, 0.35);
  });
  C.ev(0, 0, 'campana', 88, 0.25); C.ev(4, 0, 'campana', 91, 0.25);
  return C.cerrar(8, 0);
})();
FONDOS.misterio = (() => {
  const C = nuevaCancion(0.3, 8);
  ['Am', 'Am', 'F', 'E', 'Am', 'Am', 'Dm', 'E'].forEach((s, i) => {
    C.ev(i, 0, 'pad', acorde(s, 52).notas, C.u * 8, 0.5);
    C.ev(i, 0, 'bombo', 0.5); C.ev(i, 4, 'bombo', 0.35);
    C.ev(i, 6, 'campana', acorde(s, 76).notas[2], 0.2);
  });
  return C.cerrar(8, 0);
})();
FONDOS.batalla = (() => {
  const C = nuevaCancion(0.16, 4);
  const sec = ['Am', 'Am', 'G', 'G', 'F', 'F', 'E', 'E', 'Am', 'Am', 'G', 'G', 'F', 'G', 'E', 'E'];
  sec.forEach((s, i) => barCarnavalito(C, i, s, 2));
  C.mel(0, 'A5.1 A5.1 C6.1 A5.1 G5.2 E5.2 G5.1 G5.1 B5.1 G5.1 D5.4 F5.1 A5.1 C6.1 A5.1 F5.2 A5.2 G#5.4 E5.4', 'quena', 0.5);
  C.mel(8, 'E6.1 D6.1 C6.1 B5.1 A5.2 E5.2 D6.1 C6.1 B5.1 A5.1 G5.4 F5.1 G5.1 A5.1 C6.1 B5.2 G5.2 G#5.4 B5.4', 'quena', 0.5);
  return C.cerrar(16, 0);
})();
FONDOS.tension = (() => {
  const C = nuevaCancion(0.16, 4);
  ['Am', 'Am', 'Bb', 'Am', 'Am', 'Am', 'Bb', 'E'].forEach((s, i) => {
    const r = acorde(s, 40).raiz;
    for (let p = 0; p < 4; p++) C.ev(i, p, 'electrica', r, C.u, 0.35, true, false);
    C.ev(i, 0, 'kick', 0.7); C.ev(i, 2, 'kick', 0.6); C.ev(i, 1, 'hat', 0.3); C.ev(i, 3, 'hat', 0.3);
    C.ev(i, 0, 'pad', acorde(s, 64).notas, C.u * 4, 0.4);
  });
  return C.cerrar(8, 0);
})();
FONDOS.esperanza = (() => {
  const C = nuevaCancion(0.26, 8);
  ['F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'].forEach((s, i) => {
    const a = acorde(s, 60);
    for (let p = 0; p < 8; p++) C.ev(i, p, 'pluck', [a.notas[0] - 12, a.notas[2] - 12, a.notas[0], a.notas[1]][p % 4], 0.3, 1, 0.6, 0.35);
    C.ev(i, 0, 'pad', a.notas, C.u * 8, 0.45);
  });
  C.mel(0, 'A5.4 C6.4 B5.4 D6.4 G5.6 E5.2 A5.8 A5.4 C6.4 D6.4 B5.4 C6.8 r.8', 'quena', 0.35);
  return C.cerrar(8, 0);
})();
FONDOS.noche = (() => {
  const C = nuevaCancion(0.36, 6);
  ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'C'].forEach((s, i) => {
    const a = acorde(s, 55);
    [a.notas[0] - 12, a.notas[1], a.notas[2], a.notas[0] + 12, a.notas[2], a.notas[1]].forEach((m, p) => C.ev(i, p, 'pluck', m, 0.3, 1.6, 0.35, 0.4));
    C.ev(i, 0, 'pad', a.notas.map((x) => x + 12), C.u * 6, 0.3);
  });
  return C.cerrar(8, 0);
})();
FONDOS.triunfo = (() => {
  const C = nuevaCancion(0.18, 8);
  ['C', 'F', 'G', 'C'].forEach((s, i) => { barFolkRock(C, i, s, 2); });
  C.mel(0, 'G5.2 C6.2 E6.4 F6.2 E6.2 C6.4 D6.2 E6.2 F6.2 D6.2 C6.8', 'lead', 0.6);
  C.ev(0, 0, 'crash', 0.6);
  return C.cerrar(4, 2);
})();
