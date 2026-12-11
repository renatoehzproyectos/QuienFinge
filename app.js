import { CATEGORIES, poolFor } from './words.js';
import { MIN_PLAYERS, MAX_PLAYERS, maxImpostors, pickWord, assignRoles, checkNames } from './game.js';

const root = document.getElementById('app');
const S = {
  screen: 'home',
  names: ['', '', ''],
  impostors: 1,
  minutes: 2,
  category: 'Mixto',
  lastWord: null,
  round: null,
};
let tickId = null;

/* ---------- Recordar nombres y ajustes (si el navegador lo permite) ---------- */
const KEY = 'quienfinge:v1';
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!d) return;
    if (Array.isArray(d.names) && d.names.length >= MIN_PLAYERS && d.names.length <= MAX_PLAYERS) S.names = d.names.map((n) => String(n).slice(0, 18));
    if (CATEGORIES.includes(d.category)) S.category = d.category;
    if ([1, 2, 3, 5].includes(d.minutes)) S.minutes = d.minutes;
    if (Number.isInteger(d.impostors) && d.impostors >= 1) S.impostors = Math.min(d.impostors, maxImpostors(S.names.length));
  } catch (_) { /* sin almacenamiento: no pasa nada */ }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ names: S.names, category: S.category, minutes: S.minutes, impostors: S.impostors })); } catch (_) {}
}
load();

/* ---------- Pantalla siempre encendida durante la partida ---------- */
let wake = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch (_) {}
}
function letSleep() { try { wake && wake.release(); } catch (_) {} wake = null; }
const buzz = (ms = 12) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (_) {} };

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
};

/* ---------- Avatares originales (SVG) ---------- */
const COLORS = ['#e4572e', '#e09f1f', '#3f88c5', '#7b6cf6', '#2a9d8f', '#d1495b', '#8d6a9f', '#5b8e7d'];
const nameAt = (i) => String(((S.screen === 'players' || S.screen === 'settings' || !S.round) ? S.names : S.round.names)[i] || '').trim();
function avatar(i, size = 56) {
  const c = COLORS[i % COLORS.length], n = nameAt(i);
  const ch = n ? [...n][0].toUpperCase() : String(i + 1);
  return `<svg class="avatar" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="${c}"/>
    <text x="32" y="33" text-anchor="middle" dominant-baseline="central" font-family="Space Grotesk, DM Sans, sans-serif" font-weight="700" font-size="30" fill="#fff">${esc(ch)}</text></svg>`;
}

/* ---------- Temporizador basado en marcas de tiempo ---------- */
function stopClock() { clearInterval(tickId); tickId = null; }
function startClock() { stopClock(); tickId = setInterval(tick, 250); tick(); }
function tick() {
  const r = S.round;
  if (!r || S.screen !== 'timer' || r.paused) return;
  const left = r.endAt - Date.now();
  const el = document.getElementById('clock');
  if (el) el.textContent = fmt(left);
  if (left <= 0) goVote();
}

/* ---------- Vistas ---------- */
const topbar = (title, act = 'back') => `<header class="top"><button class="icon" data-act="${act}" aria-label="${act === 'quit' ? 'Salir de la partida' : 'Atrás'}">${act === 'quit' ? '✕' : '←'}</button><h2>${title}</h2></header>`;

const VIEWS = {
  home: () => `<section class="view home">
    <div class="hero"><h1>¿Quién<br><span class="bar">finge?</span></h1>
    <p>Todos reciben un tema secreto… excepto el impostor.</p></div>
    <div class="foot"><button class="btn primary" data-act="start">Nueva partida</button>
    <p class="fine">Gratis, sin anuncios y sin cuenta.</p></div></section>`,

  players: () => {
    const v = checkNames(S.names);
    return `<section class="view">${topbar('Jugadores')}
    <div class="list">${S.names.map((n, i) => `<div class="row">${avatar(i, 44)}
      <input class="name-input" data-i="${i}" maxlength="18" autocomplete="off" autocapitalize="words" enterkeyhint="${i === S.names.length - 1 && S.names.length < MAX_PLAYERS ? 'next' : 'done'}" placeholder="Nombre del jugador ${i + 1}" value="${esc(n)}" aria-label="Nombre del jugador ${i + 1}">
      <button class="icon sm" data-act="rm" data-i="${i}" aria-label="Quitar jugador ${i + 1}" ${S.names.length <= MIN_PLAYERS ? 'disabled' : ''}>✕</button></div>`).join('')}</div>
    <button class="btn ghost" data-act="add" ${S.names.length >= MAX_PLAYERS ? 'disabled' : ''}>+ Añadir jugador</button>
    <div class="foot"><p class="hint" id="hint" role="status">${esc(v.message)}</p>
    <button class="btn primary" id="go" data-act="settings" ${v.ok ? '' : 'disabled'}>Continuar</button></div></section>`;
  },

  settings: () => {
    const max = maxImpostors(S.names.length);
    return `<section class="view">${topbar('Configuración')}
    <div class="group"><h3>Modo</h3><div class="chips">
      <button class="chip on" aria-pressed="true">Un dispositivo</button>
      <button class="chip" disabled title="Requiere un servidor en tiempo real">Multidispositivo (próximamente)</button></div></div>
    <div class="group"><h3>Impostores</h3><div class="stepper">
      <button class="icon" data-act="imp-" aria-label="Menos impostores" ${S.impostors <= 1 ? 'disabled' : ''}>−</button>
      <output>${S.impostors}</output>
      <button class="icon" data-act="imp+" aria-label="Más impostores" ${S.impostors >= max ? 'disabled' : ''}>+</button></div>
      <p class="hint">Máximo ${max} con ${S.names.length} jugadores.</p></div>
    <div class="group"><h3>Duración de la charla</h3><div class="chips">${[1, 2, 3, 5].map((m) => `<button class="chip ${S.minutes === m ? 'on' : ''}" aria-pressed="${S.minutes === m}" data-act="min" data-v="${m}">${String(m).padStart(2, '0')}:00</button>`).join('')}</div></div>
    <div class="group"><h3>Categoría</h3><div class="chips">${CATEGORIES.map((c) => `<button class="chip ${S.category === c ? 'on' : ''}" aria-pressed="${S.category === c}" data-act="cat" data-v="${c}">${c}</button>`).join('')}</div></div>
    <div class="foot"><button class="btn primary" data-act="begin">Continuar</button></div></section>`;
  },

  reveal: () => {
    const r = S.round, i = r.idx, name = esc(r.names[i]);
    const prog = `Jugador ${i + 1} de ${r.names.length}`;
    if (r.phase === 'pass') return `<section class="view center">${topbar(prog, 'quit')}
      <div class="stage">${avatar(i, 120)}<p class="lead">Pasa el teléfono a</p><div class="big-name">${name}</div>
      <p>Nadie más debe mirar.</p></div>
      <div class="foot"><button class="btn primary" data-act="ready">Soy ${name}</button></div></section>`;
    return `<section class="view center">${topbar(prog, 'quit')}
      <div class="stage"><div class="big-name sm">${name}</div>
      <button class="hold" id="hold" type="button" aria-label="Mantén pulsado para ver tu secreto. También puedes activarlo con el teclado."><span id="secret" aria-live="polite">Mantén pulsado para ver tu secreto</span></button>
      <p class="fine">Suelta para ocultarlo.</p></div>
      <div class="foot"><button class="btn primary" id="cont" data-act="next" ${r.shown ? '' : 'disabled'}>Ocultar y continuar</button></div></section>`;
  },

  timer: () => {
    const r = S.round;
    return `<section class="view center">${topbar('Charla', 'quit')}
      <div class="stage"><p class="lead">¿Quién finge?</p>
      <div class="clock" id="clock" role="timer">${fmt(r.paused ? r.remaining : r.endAt - Date.now())}</div>
      <p>${r.paused ? 'Partida en pausa' : 'Hablen y descubran al impostor.'}</p></div>
      <div class="foot two"><button class="btn ghost" data-act="pause">${r.paused ? 'Reanudar' : 'Pausar'}</button>
      <button class="btn primary" data-act="vote">Votar</button></div></section>`;
  },

  vote: () => {
    const r = S.round;
    return `<section class="view">${topbar('Votación', 'quit')}
      <h1 class="q">¿Quién es el impostor?</h1>
      <p class="lead left">Elijan entre todos, con un solo toque.</p>
      <div class="cards">${r.names.map((n, i) => `<button class="card" data-act="pick" data-i="${i}">${avatar(i, 64)}<span>${esc(n)}</span></button>`).join('')}</div></section>`;
  },

  results: () => {
    const r = S.round, acc = r.accused, name = esc(r.names[acc]);
    const found = r.roles[acc] === true;
    const imps = r.names.filter((_, i) => r.roles[i]);
    const title = found ? '¡Lo encontraron!' : '¡Ups!';
    const sub = found ? `${name} era impostor. ¡Acertaron!` : `${name} no era impostor.`;
    return `<section class="view">
      <div class="result ${found ? 'win' : 'lose'}"><h1>${title}</h1><p class="lead left">${sub}</p>
      <div class="reveal-box"><small>${imps.length > 1 ? 'Los impostores eran' : 'El impostor era'}</small><b>${imps.map(esc).join(' y ')}</b>
      <small>El tema secreto era</small><b>${esc(r.word)}</b></div></div>
      <div class="foot two"><button class="btn ghost" data-act="edit">Editar jugadores</button><button class="btn primary" data-act="again">Jugar de nuevo</button></div></section>`;
  },
};

function render() {
  stopIfNotTimer();
  document.body.className = S.screen === 'timer' || S.screen === 'vote' ? 'dark' : 'warm';
  root.innerHTML = VIEWS[S.screen]();
  window.scrollTo(0, 0);
  if (S.screen === 'timer' && !S.round.paused) startClock();
}
function stopIfNotTimer() { if (S.screen !== 'timer') stopClock(); }
function go(screen) { S.screen = screen; render(); }

/* ---------- Flujo de la partida ---------- */
function startRound() {
  const names = S.names.map((n) => n.trim());
  const word = pickWord(poolFor(S.category), S.lastWord);
  S.lastWord = word;
  save(); keepAwake();
  S.round = { names, word, roles: assignRoles(names.length, S.impostors), idx: 0, phase: 'pass', shown: false, accused: null };
  go('reveal');
}
function beginTimer() {
  const r = S.round;
  r.paused = false;
  r.endAt = Date.now() + S.minutes * 60000;
  go('timer');
}
function goVote() {
  stopClock();
  go('vote');
}

const ACTIONS = {
  start: () => go('players'),
  back: () => go(S.screen === 'settings' ? 'players' : 'home'),
  quit: () => { if (confirm('¿Salir de la partida? Se perderá la ronda actual.')) { stopClock(); letSleep(); go('home'); } },
  add: () => { if (S.names.length < MAX_PLAYERS) { S.names.push(''); render(); focusLastName(); } },
  rm: (el) => { if (S.names.length > MIN_PLAYERS) { S.names.splice(+el.dataset.i, 1); render(); } },
  settings: () => { if (checkNames(S.names).ok) { S.impostors = Math.min(S.impostors, maxImpostors(S.names.length)); save(); go('settings'); } },
  'imp-': () => { S.impostors = Math.max(1, S.impostors - 1); render(); },
  'imp+': () => { S.impostors = Math.min(maxImpostors(S.names.length), S.impostors + 1); render(); },
  min: (el) => { S.minutes = +el.dataset.v; render(); },
  cat: (el) => { S.category = el.dataset.v; render(); },
  begin: startRound,
  ready: () => { S.round.phase = 'show'; S.round.shown = false; render(); },
  next: () => {
    const r = S.round;
    if (!r.shown) return;
    r.idx++; r.phase = 'pass'; r.shown = false;
    r.idx >= r.names.length ? beginTimer() : render();
  },
  pause: () => {
    const r = S.round;
    if (r.paused) { r.endAt = Date.now() + r.remaining; r.paused = false; }
    else { r.remaining = Math.max(0, r.endAt - Date.now()); r.paused = true; stopClock(); }
    render();
  },
  vote: goVote,
  pick: (el) => { S.round.accused = +el.dataset.i; go('results'); },
  again: startRound,
  edit: () => go('players'),
};

root.addEventListener('click', (e) => {
  if (e.target.closest('#hold')) { if (e.detail === 0) toggleSecret(); return; } // clic de teclado
  const el = e.target.closest('[data-act]');
  if (el && !el.disabled && ACTIONS[el.dataset.act]) { buzz(); ACTIONS[el.dataset.act](el); }
});

root.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !e.target.classList.contains('name-input')) return;
  e.preventDefault();
  const inputs = [...root.querySelectorAll('.name-input')], i = inputs.indexOf(e.target);
  if (i < inputs.length - 1) inputs[i + 1].focus();
  else if (e.target.value.trim() && S.names.length < MAX_PLAYERS) { ACTIONS.add(); }
  else e.target.blur();
});
function focusLastName() { const l = [...root.querySelectorAll('.name-input')].pop(); if (l) l.focus(); }

root.addEventListener('input', (e) => {
  if (!e.target.classList.contains('name-input')) return;
  S.names[+e.target.dataset.i] = e.target.value;
  const v = checkNames(S.names);
  document.getElementById('go').disabled = !v.ok;
  document.getElementById('hint').textContent = v.message;
});

/* ---------- Revelar secreto: mantener pulsado o teclado ---------- */
function showSecret() {
  const r = S.round, box = document.getElementById('secret');
  if (!box) return;
  const imp = r.roles[r.idx];
  box.innerHTML = imp
    ? '<span class="role imp"><b>Eres el impostor</b><em>Disimula y trata de descubrir el tema.</em></span>'
    : `<span class="role"><em>El tema secreto es</em><b>${esc(r.word)}</b></span>`;
  document.getElementById('hold').classList.add('open');
  r.shown = true;
  document.getElementById('cont').disabled = false;
}
function hideSecret() {
  const box = document.getElementById('secret');
  if (!box) return;
  box.textContent = 'Mantén pulsado para ver tu secreto';
  document.getElementById('hold').classList.remove('open');
}
function toggleSecret() { document.getElementById('hold').classList.contains('open') ? hideSecret() : showSecret(); }

root.addEventListener('pointerdown', (e) => { if (e.target.closest('#hold') && e.pointerType !== 'keyboard') { e.preventDefault(); showSecret(); } });
['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => root.addEventListener(t, (e) => { if (e.target.closest && e.target.closest('#hold')) hideSecret(); }, true));
root.addEventListener('contextmenu', (e) => { if (e.target.closest('#hold')) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) hideSecret(); else { tick(); if (S.round && S.screen !== 'home') keepAwake(); } });

render();
