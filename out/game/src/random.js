// random.js — seeded RNG (mulberry32) plus the small helpers the world uses.
// One job: deterministic randomness so ?seed=N replays the same storm.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    range(min, max) {
      return min + next() * (max - min);
    },
    int(min, max) {
      return Math.floor(min + next() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    angle() {
      return next() * Math.PI * 2;
    },
  };
}

export function seedFromQuery(search) {
  const params = new URLSearchParams(search || '');
  const raw = params.get('seed');
  const n = raw === null ? 0 : parseInt(raw, 10);
  if (Number.isFinite(n) && n !== 0) return Math.abs(n) >>> 0;
  return (Math.random() * 0xffffffff) >>> 0;
}

export function shotFromQuery(search) {
  const params = new URLSearchParams(search || '');
  return params.get('shot') || '';
}

// A tiny deterministic shuffle, used to scatter survivors and mines fairly.
export function shuffle(rng, list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng.next() * (i + 1));
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}
