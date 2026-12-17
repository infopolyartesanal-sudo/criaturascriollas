'use strict';
// =====================================================================================
// ===== CHAT DEL MULTIJUGADOR (pedido de Poly, 17/12/2026) =====
// =====================================================================================
// Se ve solo con una sala abierta: botón CHAT arriba a la derecha, o la tecla T. ENTER manda y ESC cierra.
// Lo leen los jugadores de la sala. No se guarda en ningún lado: al salir de la sala se borra.
// No frena el juego: se puede escribir caminando, en una pelea o esperando a un amigo.
// Con el chat cerrado, el mensaje nuevo se ve unos segundos abajo del botón y en un globito arriba del jugador.
const CHAT = { max: 80, guarda: 40, espera: 600, globo: 6000, lista: [], abierto: false, nuevos: 0, ultimo: 0, reloj: 0 };
{
  const est = document.createElement('style');
  est.textContent = `
#chat { position: fixed; top: 8px; right: 8px; z-index: 20; width: min(250px, calc(100vw - 16px)); display: none; flex-direction: column; align-items: flex-end; gap: 6px; pointer-events: none; }
#chat.sala { display: flex; }
#chat > * { pointer-events: auto; }
#chat-boton { padding: 9px 11px; font-size: 9px; }
#chat-aviso { display: none; max-width: 100%; padding: 7px 9px; background: #141020e0; border-radius: 8px; font: 13px/1.35 system-ui, sans-serif; overflow-wrap: anywhere; pointer-events: none; }
#chat-panel { display: none; width: 100%; background: #141020e8; border: 2px solid #4a3a6a; border-radius: 10px; padding: 8px; }
#chat.abierto #chat-panel { display: block; }
#chat-lista { height: 130px; overflow-y: auto; touch-action: pan-y; font: 13px/1.4 system-ui, sans-serif; overflow-wrap: anywhere; -webkit-user-select: text; user-select: text; }
#chat-lista b, #chat-aviso b { margin-right: 5px; }
#chat-lista i { opacity: .7; }
#chat-form { display: flex; gap: 6px; margin-top: 6px; }
#chat-texto { flex: 1; min-width: 0; padding: 6px 8px; font: 16px system-ui, sans-serif; color: #fff; background: #2b2140; border: 1px solid #6a5a9a; border-radius: 6px; -webkit-user-select: text; user-select: text; touch-action: auto; }
#chat-form button { padding: 0 10px; font-size: 9px; background: #c83a4a; }`;
  document.head.appendChild(est);
}
const chatEl = (tag, id, padre, attrs = {}) => { const e = document.createElement(tag); e.id = id; Object.assign(e, attrs); padre.appendChild(e); return e; };
const chatCaja = chatEl('div', 'chat', document.body);
const chatBoton = chatEl('button', 'chat-boton', chatCaja, { type: 'button' });
const chatAviso = chatEl('div', 'chat-aviso', chatCaja);
const chatPanel = chatEl('div', 'chat-panel', chatCaja);
const chatLista = chatEl('div', 'chat-lista', chatPanel);
const chatForm = chatEl('form', 'chat-form', chatPanel);
const chatTexto = chatEl('input', 'chat-texto', chatForm, { type: 'text', maxLength: CHAT.max, placeholder: 'Escribí acá...', autocomplete: 'off', enterKeyHint: 'send' });
chatTexto.setAttribute('aria-label', 'Mensaje para la sala');
chatEl('button', 'chat-enviar', chatForm, { type: 'submit', textContent: 'OK' });

// Siempre como texto (nunca como HTML), así nadie puede meter cosas raras en la página
function renglonChat(m) {
  const d = document.createElement('div');
  if (!m.nombre) { const i = document.createElement('i'); i.textContent = m.texto; d.appendChild(i); return d; }
  const n = document.createElement('b'); n.textContent = m.nombre + ':'; n.style.color = tono(m.color, 1.4);
  d.append(n, m.texto);
  return d;
}
function pintarBotonChat() { chatBoton.textContent = CHAT.abierto ? 'CERRAR' : CHAT.nuevos ? `CHAT (${CHAT.nuevos})` : 'CHAT'; }
function anotarChat(m) {
  CHAT.lista.push(m); chatLista.appendChild(renglonChat(m));
  if (CHAT.lista.length > CHAT.guarda) { CHAT.lista.shift(); chatLista.firstChild.remove(); }
  chatLista.scrollTop = chatLista.scrollHeight;
}
function abrirChat(si) {
  if (si && !mpActivo()) return;
  CHAT.abierto = si;
  chatCaja.classList.toggle('abierto', si);
  if (si) {
    CHAT.nuevos = 0; chatAviso.style.display = 'none';
    for (const k in held) held[k] = false; // que Felipe no siga caminando solo
    chatTexto.focus(); chatLista.scrollTop = chatLista.scrollHeight;
  } else { chatTexto.blur(); chatBoton.blur(); }
  pintarBotonChat();
}
function limpiarTextoChat(t) { return String(t === undefined || t === null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, CHAT.max); }
function mandarChat() {
  const texto = limpiarTextoChat(chatTexto.value), ahora = Date.now();
  if (!texto || !mpActivo() || ahora - CHAT.ultimo < CHAT.espera) return;
  if (!mpConAmigo()) { anotarChat({ texto: 'Todavía no hay nadie más en la sala.' }); return; }
  CHAT.ultimo = ahora; chatTexto.value = '';
  mpEnviar({ tipo: 'chat', texto });
  anotarChat({ nombre: miNombre(), color: '#f8d030', texto });
}
// Llega un mensaje de alguien de la sala (lo llama mpRecibir en js/multi.js)
function recibirChat(j, m) {
  const texto = limpiarTextoChat(m.texto), ahora = Date.now();
  if (!texto || ahora - (j.chatUlt || 0) < CHAT.espera / 2) return; // el que manda una catarata no tapa a los demás
  j.chatUlt = ahora; j.globo = { texto, hasta: ahora + CHAT.globo };
  const r = { nombre: j.nombre, color: COLORES_MP[j.color % COLORES_MP.length], texto };
  anotarChat(r);
  if (CHAT.abierto) return;
  CHAT.nuevos++; pintarBotonChat();
  chatAviso.replaceChildren(renglonChat(r)); chatAviso.style.display = 'block';
  clearTimeout(CHAT.reloj); CHAT.reloj = setTimeout(() => { chatAviso.style.display = 'none'; }, CHAT.globo);
}
// Globito arriba del jugador en el mapa (x, y: donde va su nombre)
function dibujarGloboChat(j, x, y) {
  if (!j.globo || Date.now() > j.globo.hasta) return;
  const L = envolver(j.globo.texto, 90, 5).slice(0, 3), w = Math.max(...L.map(l => l.length)) * 5 + 8, h = L.length * 7 + 5;
  const gx = Math.max(2, Math.min(W - w - 2, x - w / 2)), gy = Math.max(2, y - h - 4);
  sc.fillStyle = '#ffffff'; rectRed(sc, gx, gy, w, h, 3); sc.fill();
  sc.beginPath(); sc.moveTo(x - 3, gy + h - 0.5); sc.lineTo(x + 3, gy + h - 0.5); sc.lineTo(x, gy + h + 3); sc.fill();
  L.forEach((l, i) => txt(l, gx + 4, gy + 3 + i * 7, { t: 5, sombra: null, c: '#282838' }));
}

chatBoton.addEventListener('click', () => abrirChat(!CHAT.abierto));
chatForm.addEventListener('submit', e => { e.preventDefault(); mandarChat(); });
// Mientras se escribe, las teclas no mueven a Felipe
for (const ev of ['keydown', 'keyup']) chatTexto.addEventListener(ev, e => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Escape') abrirChat(false); });
window.addEventListener('keydown', e => { if (e.code === 'KeyT' && !e.ctrlKey && !e.metaKey && !e.altKey && mpActivo() && e.target !== chatTexto) { e.preventDefault(); abrirChat(true); } });
pantalla.addEventListener('pointerdown', () => chatTexto.blur()); // tocar el juego devuelve el teclado al juego
setInterval(() => {
  const sala = mpActivo();
  if (sala === chatCaja.classList.contains('sala')) return;
  chatCaja.classList.toggle('sala', sala);
  CHAT.lista = []; CHAT.nuevos = 0; chatLista.replaceChildren(); chatTexto.value = ''; chatAviso.style.display = 'none';
  abrirChat(false);
  if (sala) anotarChat({ texto: 'Chat de la sala. Lo leen todos los que están jugando con vos.' });
}, 300);
