// world.js — state, skiff, survivors, mines, fog, rain, waves, scoring, slow-mo.
// One job: the whole simulation. Rendering never mutates state; this does.
import { VIEW, TUNE, waveSpec } from './config.js';
import { makeRng } from './random.js';

export function loadBest() {
  try {
    const raw = window.localStorage.getItem('storm-lantern-best');
    const n = parseInt(raw || '0', 10);
    return Number.isFinite(n) ? n : 0;
  } catch (err) {
    return 0;
  }
}

export function saveBest(score) {
  try {
    window.localStorage.setItem('storm-lantern-best', String(score));
  } catch (err) {
    // Best score is a nicety; a blocked storage must never break play.
  }
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    state: 'title', // 'title' | 'play' | 'pause' | 'over'
    time: 0,
    wave: 1,
    waveTime: 0,
    score: 0,
    best: loadBest(),
    lives: TUNE.lives,
    rescued: 0,
    rescuedWave: 0,
    lostWave: 0,
    multiplier: 1,
    combo: 0,
    steady: TUNE.steadyMax,
    steadyActive: false,
    timeScale: 1,
    deathReason: '',
    message: '',
    messageTime: 0,
    flash: 0,
    skiff: {
      x: VIEW.w / 2,
      y: VIEW.h - 120,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      beamAngle: -Math.PI / 2,
      tilt: 0,
    },
    survivors: [],
    mines: [],
    rain: [],
    surgePhase: rng.range(0, Math.PI * 2),
    surgeDir: 1,
    spec: waveSpec(1),
    stats: { grazes: 0, rescues: 0, wavesCleared: 0 },
  };
  spawnRain(world);
  startWave(world, 1, true);
  return world;
}

function spawnRain(world) {
  world.rain = [];
  for (let i = 0; i < 220; i += 1) {
    world.rain.push({
      x: world.rng.range(0, VIEW.w),
      y: world.rng.range(0, VIEW.h),
      len: world.rng.range(14, 30),
      speed: world.rng.range(520, 900),
      slant: world.rng.range(-0.22, -0.08),
    });
  }
}

function freeSpot(world, margin, others, minGap) {
  for (let tries = 0; tries < 60; tries += 1) {
    const x = world.rng.range(margin, VIEW.w - margin);
    const y = world.rng.range(70, VIEW.h - margin);
    let ok = true;
    for (const o of others) {
      if (Math.hypot(o.x - x, o.y - y) < minGap) { ok = false; break; }
    }
    if (ok) return { x, y };
  }
  return { x: world.rng.range(margin, VIEW.w - margin), y: world.rng.range(70, VIEW.h - margin) };
}

export function startWave(world, wave, first = false) {
  world.wave = wave;
  world.spec = waveSpec(wave);
  world.waveTime = 0;
  world.rescuedWave = 0;
  world.lostWave = 0;
  world.survivors = [];
  world.mines = [];
  const placed = [{ x: world.skiff.x, y: world.skiff.y }];
  for (let i = 0; i < world.spec.survivors; i += 1) {
    const p = freeSpot(world, 70, placed, 90);
    placed.push(p);
    world.survivors.push({
      x: p.x,
      y: p.y,
      rock: world.rng.range(16, 26),
      bob: world.rng.range(0, Math.PI * 2),
      state: 'waiting', // 'waiting' | 'rescued' | 'lost'
      wave: 0,
      driftVx: world.rng.range(-8, 8),
    });
  }
  for (let i = 0; i < world.spec.mines; i += 1) {
    const p = freeSpot(world, 60, placed, 110);
    placed.push(p);
    const a = world.rng.angle();
    world.mines.push({
      x: p.x,
      y: p.y,
      vx: Math.cos(a) * world.spec.drift * 0.5,
      vy: Math.sin(a) * world.spec.drift * 0.4,
      r: TUNE.mineRadius,
      revealed: false,
      grazed: false,
      spin: world.rng.range(-1.4, 1.4),
      phase: world.rng.range(0, Math.PI * 2),
    });
  }
  if (!first) {
    world.message = `WAVE ${wave}`;
    world.messageTime = 2.2;
  }
}

export function startGame(world) {
  world.state = 'play';
  world.score = 0;
  world.lives = TUNE.lives;
  world.rescued = 0;
  world.multiplier = 1;
  world.combo = 0;
  world.steady = TUNE.steadyMax;
  world.deathReason = '';
  world.stats = { grazes: 0, rescues: 0, wavesCleared: 0 };
  world.skiff.x = VIEW.w / 2;
  world.skiff.y = VIEW.h - 120;
  world.skiff.vx = 0;
  world.skiff.vy = 0;
  startWave(world, 1, true);
  world.message = 'LIGHT THE MINES — RESCUE THE SURVIVORS';
  world.messageTime = 2.6;
}

// world.js (continued) — the per-frame simulation: movement, beam, pickups,
// mine hits, grazes, drifting survivors, wave clear, slow-mo and game over.
import { moveVector, dragVector, steadyHeld } from './input.js';

function beamHits(world, x, y) {
  const s = world.skiff;
  const dx = x - s.x;
  const dy = y - s.y;
  const dist = Math.hypot(dx, dy);
  if (dist > TUNE.beamLength) return false;
  if (dist < 60) return true; // the lantern glow lights everything nearby
  let diff = Math.atan2(dy, dx) - s.beamAngle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const half = TUNE.beamHalfAngle + TUNE.beamRevealRadius / Math.max(80, dist);
  return Math.abs(diff) < half;
}

function loseLife(world, audio) {
  world.lives -= 1;
  world.flash = 0.5;
  world.combo = 0;
  world.multiplier = 1;
  if (audio) audio.loss();
  if (world.lives <= 0) {
    world.state = 'over';
    world.deathReason = `Struck a mine — ${world.rescued} soul${world.rescued === 1 ? '' : 's'} rescued`;
    if (world.score > world.best) {
      world.best = world.score;
      saveBest(world.score);
    }
  } else {
    world.message = 'HULL HIT — A LIFE LOST';
    world.messageTime = 1.8;
    // Give the player a breath: shove the skiff clear of the minefield.
    world.skiff.x = VIEW.w / 2;
    world.skiff.y = VIEW.h - 120;
    world.skiff.vx = 0;
    world.skiff.vy = 0;
  }
}

export function updateWorld(world, input, audio, dt) {
  world.time += dt;
  if (world.messageTime > 0) world.messageTime -= dt;
  if (world.flash > 0) world.flash -= dt;

  // Rain always falls, even on the title screen, so the storm never freezes.
  for (const drop of world.rain) {
    drop.y += drop.speed * dt;
    drop.x += drop.speed * drop.slant * dt;
    if (drop.y > VIEW.h + 10) {
      drop.y = -10;
      drop.x = world.rng.range(-40, VIEW.w + 40);
    }
  }

  if (world.state !== 'play') {
    // Gentle title-screen drift: mines and survivors bob in place.
    for (const m of world.mines) {
      m.phase += dt;
      m.x += Math.sin(m.phase * 0.7) * 6 * dt;
    }
    for (const s of world.survivors) s.bob += dt;
    return;
  }

  // --- STEADY (slow-mo): hold SPACE while the meter has charge. ---
  const wantSteady = steadyHeld(input) && world.steady > 0;
  world.steadyActive = wantSteady;
  if (wantSteady) {
    world.steady = Math.max(0, world.steady - TUNE.steadyDrain * dt);
  } else {
    world.steady = Math.min(TUNE.steadyMax, world.steady + TUNE.steadyRefill * dt);
  }
  const scale = wantSteady ? TUNE.steadySlow : 1;
  world.timeScale = scale;
  const sdt = dt * scale; // scaled delta for everything in the storm

  world.waveTime += sdt;
  const skiff = world.skiff;

  // --- Movement: keys, or drag the mouse to sail toward the pointer. ---
  const mv = moveVector(input);
  const drag = dragVector(input, skiff);
  let ax = mv.x;
  let ay = mv.y;
  if (ax === 0 && ay === 0 && drag.active) {
    ax = drag.x;
    ay = drag.y;
  }
  skiff.vx += ax * TUNE.skiffAccel * sdt;
  skiff.vy += ay * TUNE.skiffAccel * sdt;
  // Wave surge: a slow sideways push that grows with the wave.
  world.surgePhase += sdt * 0.55;
  const surge = Math.sin(world.surgePhase) * world.spec.surge;
  skiff.vx += surge * sdt * 0.6;
  const dragF = Math.pow(TUNE.skiffDrag, sdt * 60);
  skiff.vx *= dragF;
  skiff.vy *= dragF;
  const speed = Math.hypot(skiff.vx, skiff.vy);
  if (speed > TUNE.skiffMaxSpeed) {
    skiff.vx = (skiff.vx / speed) * TUNE.skiffMaxSpeed;
    skiff.vy = (skiff.vy / speed) * TUNE.skiffMaxSpeed;
  }
  skiff.x += skiff.vx * sdt;
  skiff.y += skiff.vy * sdt;
  skiff.x = Math.max(24, Math.min(VIEW.w - 24, skiff.x));
  skiff.y = Math.max(56, Math.min(VIEW.h - 24, skiff.y));
  if (speed > 20) {
    skiff.angle = Math.atan2(skiff.vy, skiff.vx);
    skiff.tilt = Math.max(-0.22, Math.min(0.22, (skiff.vx / TUNE.skiffMaxSpeed) * 0.22));
  }

  // --- Lantern beam: follows the mouse, or the direction of travel. ---
  if (input.mouseSeen) {
    skiff.beamAngle = Math.atan2(input.mouseY - skiff.y, input.mouseX - skiff.x);
  } else if (speed > 20) {
    skiff.beamAngle = skiff.angle;
  }

  // --- Mines drift with the waves; the beam reveals them. ---
  for (const m of world.mines) {
    m.x += m.vx * sdt;
    m.y += m.vy * sdt;
    m.phase += sdt;
    if (m.x < 30 || m.x > VIEW.w - 30) m.vx *= -1;
    if (m.y < 60 || m.y > VIEW.h - 30) m.vy *= -1;
    m.x = Math.max(24, Math.min(VIEW.w - 24, m.x));
    m.y = Math.max(52, Math.min(VIEW.h - 24, m.y));
    const lit = beamHits(world, m.x, m.y);
    if (lit && !m.revealed) {
      m.revealed = true;
      if (audio) audio.reveal();
    }
    if (!lit) m.revealed = false;
    // GRAZE: pass close to a lit mine without touching it.
    const d = Math.hypot(m.x - skiff.x, m.y - skiff.y);
    if (lit && !m.grazed && d < TUNE.grazeRadius && d > TUNE.mineRadius + TUNE.skiffRadius) {
      m.grazed = true;
      world.score += TUNE.grazeScore;
      world.stats.grazes += 1;
      world.message = `GRAZE +${TUNE.grazeScore}`;
      world.messageTime = 0.9;
      if (audio) audio.graze();
    }
    if (d > TUNE.grazeRadius + 40) m.grazed = false;
    // Touching a mine costs a life.
    if (d < TUNE.mineRadius + TUNE.skiffRadius - 4) {
      loseLife(world, audio);
      if (world.state !== 'play') return;
      // Remove the mine that hit so the same hit cannot chain.
      m.x = world.rng.range(60, VIEW.w - 60);
      m.y = 70;
      m.vx = world.rng.range(-1, 1) * world.spec.drift * 0.5;
      m.vy = Math.abs(m.vy) + 8;
    }
  }

  // --- Survivors: sail close to pick them up; drifting off-screen loses them. ---
  for (const s of world.survivors) {
    if (s.state !== 'waiting') continue;
    s.bob += sdt;
    // After the wave timer runs out, wreckage drifts away with the storm.
    if (world.waveTime > TUNE.waveTime) {
      s.x += s.driftVx * sdt;
      s.y += 12 * sdt;
      if (s.x < -30 || s.x > VIEW.w + 30 || s.y > VIEW.h + 30) {
        s.state = 'lost';
        world.lostWave += 1;
        world.combo = 0;
        world.multiplier = 1;
        world.message = 'A SURVIVOR WAS LOST — COMBO BROKEN';
        world.messageTime = 1.6;
      }
    }
    const d = Math.hypot(s.x - skiff.x, s.y - skiff.y);
    if (d < TUNE.rescueRadius) {
      s.state = 'rescued';
      world.rescued += 1;
      world.rescuedWave += 1;
      world.combo += 1;
      world.multiplier = Math.max(1, world.combo);
      const gained = TUNE.rescueScore * world.multiplier;
      world.score += gained;
      world.stats.rescues += 1;
      world.message = world.multiplier > 1
        ? `RESCUED +${gained}  (x${world.multiplier})`
        : `RESCUED +${gained}`;
      world.messageTime = 1.2;
      if (audio) audio.rescue();
    }
  }

  // --- Wave clear: every survivor rescued or lost ends the wave. ---
  const done = world.survivors.length > 0
    && world.survivors.every((s) => s.state !== 'waiting');
  if (done) {
    const bonus = TUNE.waveBonus * world.wave;
    world.score += bonus;
    world.stats.wavesCleared += 1;
    world.message = `WAVE ${world.wave} CLEAR  +${bonus}`;
    world.messageTime = 2.0;
    if (audio) audio.waveClear();
    startWave(world, world.wave + 1);
  }
}
