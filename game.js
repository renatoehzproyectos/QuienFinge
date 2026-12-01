// Reglas del juego: sin DOM, fácil de probar.
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
export const maxImpostors = (n) => Math.max(1, n - 2); // siempre quedan al menos 2 jugadores normales

function randInt(n) {
  const buf = new Uint32Array(1);
  const limit = Math.floor(2 ** 32 / n) * n; // evita sesgo de módulo
  let x;
  do { crypto.getRandomValues(buf); x = buf[0]; } while (x >= limit);
  return x % n;
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickWord(pool, last) {
  const options = pool.filter((w) => w !== last);
  const list = options.length ? options : pool;
  return list[randInt(list.length)];
}

// Devuelve un array de booleanos: true = impostor.
export function assignRoles(n, count) {
  const k = Math.min(Math.max(1, count), maxImpostors(n));
  const chosen = new Set(shuffle([...Array(n).keys()]).slice(0, k));
  return Array.from({ length: n }, (_, i) => chosen.has(i));
}

export function tally(votes, n) {
  const counts = Array(n).fill(0);
  votes.forEach((v) => { if (v != null) counts[v]++; });
  return counts;
}

// Resultado transparente: más votos = sospechoso; empate = sin sospechoso único.
export function resolve(votes, roles) {
  const counts = tally(votes, roles.length);
  const top = Math.max(...counts);
  const leaders = counts.flatMap((c, i) => (c === top ? [i] : []));
  const tie = leaders.length > 1;
  return { counts, leaders, tie, found: !tie && roles[leaders[0]] === true };
}

// Valida nombres: no vacíos ni repetidos (sin distinguir mayúsculas).
export function checkNames(names) {
  const clean = names.map((n) => n.trim());
  const seen = new Map();
  const dupes = new Set();
  clean.forEach((n, i) => {
    const key = n.toLowerCase();
    if (n && seen.has(key)) { dupes.add(i); dupes.add(seen.get(key)); }
    else if (n) seen.set(key, i);
  });
  const blank = clean.some((n) => !n);
  return {
    ok: clean.length >= MIN_PLAYERS && !blank && dupes.size === 0,
    blank,
    dupes,
    message: dupes.size ? 'Hay nombres repetidos' : blank ? 'Escribe el nombre de todos los jugadores' : '',
  };
}
