import { CATEGORIES, poolFor } from './words.js';
import { MIN_PLAYERS, MAX_PLAYERS, maxImpostors, pickWord, assignRoles, resolve, checkNames } from './game.js';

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

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
};

/* ---------- Avatares originales (SVG) ---------- */
const COLORS = ['#ff5a5f', '#ffb347', '#ff7eb6', '#8b6cff', '#2ec4b6', '#ffd23f', '#4ea8de', '#9bde5a'];
function avatar(i, size = 56) {
  const c = COLORS[i % COLORS.length];
  const shapes = [
    `<circle cx="32" cy="32" r="28" fill="${c}"/>`,
    `<rect x="5" y="5" width="54" height="54" rx="16" fill="${c}"/>`,
    `<polygon points="32,3 59,18 59,46 32,61 5,46 5,18" fill="${c}"/>`,
  ];
  const mouths = ['M22 43q10 8 20 0', 'M23 44h18', 'M22 46q10-9 20 0'];
  return `<svg class="avatar" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">${shapes[i % 3]}
    <circle cx="23" cy="28" r="6" fill="#fff"/><circle cx="41" cy="28" r="6" fill="#fff"/>
    <circle cx="24" cy="29" r="3" fill="#16141a"/><circle cx="40" cy="29" r="3" fill="#16141a"/>
    <path d="${mouths[(i >> 1) % 3]}" stroke="#16141a" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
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
    <p>Todos reciben una palabra secreta… excepto el impostor.</p></div>
    <div class="foot"><button class="btn primary" data-act="start">Nueva partida</button>
    <p class="fine">Gratis, sin anuncios y sin cuenta.</p></div></section>`,

  players: () => {
    const v = checkNames(S.names);
    return `<section class="view">${topbar('Jugadores')}
    <div class="list">${S.names.map((n, i) => `<div class="row">${avatar(i, 44)}
      <input class="name-input" data-i="${i}" maxlength="18" autocomplete="off" placeholder="Nombre del jugador ${i + 1}" value="${esc(n)}" aria-label="Nombre del jugador ${i + 1}">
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
    const r = S.round, v = r.vi, name = esc(r.names[v]);
    const prog = `Voto ${v + 1} de ${r.names.length}`;
    if (r.vphase === 'pass') return `<section class="view center">${topbar(prog, 'quit')}
      <div class="stage">${avatar(v, 120)}<p class="lead">Pasa el teléfono a</p><div class="big-name">${name}</div>
      <p>Vota en secreto. Nadie más debe mirar.</p></div>
      <div class="foot"><button class="btn primary" data-act="votego">Soy ${name}, votar</button></div></section>`;
    return `<section class="view">${topbar(prog, 'quit')}
      <h1 class="q">¿Quién es el impostor?</h1>
      <p class="lead left">${name}, elige a quien creas que está fingiendo.</p>
      <div class="cards">${r.names.map((n, i) => i === v ? '' : `<button class="card ${r.sel === i ? 'sel' : ''}" data-act="pick" data-i="${i}" aria-pressed="${r.sel === i}">${avatar(i, 64)}<span>${esc(n)}</span>${r.sel === i ? '<b class="tick" aria-hidden="true">✓</b>' : ''}</button>`).join('')}</div>
      <div class="foot"><button class="btn primary" data-act="send" ${r.sel == null ? 'hidden' : ''}>Enviar voto</button></div></section>`;
  },

  results: () => {
    const r = S.round, res = resolve(r.votes, r.roles);
    const imps = r.names.filter((_, i) => r.roles[i]);
    const title = res.tie ? 'Empate' : res.found ? '¡Lo encontraron!' : '¡Ups!';
    const sub = res.tie
      ? `Empate entre ${res.leaders.map((i) => esc(r.names[i])).join(' y ')}: el grupo no señaló a un único sospechoso.`
      : res.found ? `El grupo señaló a ${esc(r.names[res.leaders[0]])} y acertó.`
      : `El grupo señaló a ${esc(r.names[res.leaders[0]])}, pero no era impostor.`;
    const order = r.names.map((n, i) => i).sort((a, b) => res.counts[b] - res.counts[a]);
    return `<section class="view">
      <div class="result"><h1>${title}</h1><p class="lead left">${sub}</p>
      <div class="reveal-box"><small>${imps.length > 1 ? 'Los impostores eran' : 'El impostor era'}</small><b>${imps.map(esc).join(' y ')}</b>
      <small>La palabra secreta era</small><b>${esc(r.word)}</b></div>
      <h3>Votos</h3><ul class="votes">${order.map((i) => `<li class="${r.roles[i] ? 'imp' : ''}">${avatar(i, 32)}<span>${esc(r.names[i])}${r.roles[i] ? ' (impostor)' : ''}</span><b>${res.counts[i]}</b></li>`).join('')}</ul></div>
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
  S.round = { names, word, roles: assignRoles(names.length, S.impostors), idx: 0, phase: 'pass', shown: false, votes: [], vi: 0, vphase: 'pass', sel: null };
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
  S.round.vi = 0; S.round.vphase = 'pass'; S.round.sel = null;
  go('vote');
}

const ACTIONS = {
  start: () => go('players'),
  back: () => go(S.screen === 'settings' ? 'players' : 'home'),
  quit: () => { if (confirm('¿Salir de la partida? Se perderá la ronda actual.')) { stopClock(); go('home'); } },
  add: () => { if (S.names.length < MAX_PLAYERS) { S.names.push(''); render(); } },
  rm: (el) => { if (S.names.length > MIN_PLAYERS) { S.names.splice(+el.dataset.i, 1); render(); } },
  settings: () => { if (checkNames(S.names).ok) { S.impostors = Math.min(S.impostors, maxImpostors(S.names.length)); go('settings'); } },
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
  votego: () => { S.round.vphase = 'pick'; S.round.sel = null; render(); },
  pick: (el) => { S.round.sel = +el.dataset.i; render(); },
  send: () => {
    const r = S.round;
    if (r.sel == null || r.sel === r.vi) return;
    r.votes[r.vi] = r.sel; // un voto por jugador, nunca por sí mismo
    r.vi++; r.sel = null; r.vphase = 'pass';
    r.vi >= r.names.length ? go('results') : render();
  },
  again: startRound,
  edit: () => go('players'),
};

root.addEventListener('click', (e) => {
  if (e.target.closest('#hold')) { if (e.detail === 0) toggleSecret(); return; } // clic de teclado
  const el = e.target.closest('[data-act]');
  if (el && !el.disabled && ACTIONS[el.dataset.act]) ACTIONS[el.dataset.act](el);
});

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
    ? '<span class="role imp"><b>Eres el impostor</b><em>Disimula y trata de descubrir la palabra.</em></span>'
    : `<span class="role"><em>La palabra secreta es</em><b>${esc(r.word)}</b></span>`;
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
document.addEventListener('visibilitychange', () => { if (document.hidden) hideSecret(); else tick(); });

render();
