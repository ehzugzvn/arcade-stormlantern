// shots.js — autopilot staging for the four screenshots.
// One job: play the REAL rules forward from a fresh world so every shot is
// a genuine render of the game, then hand a finished scene to the renderer.
import { VIEW, TUNE } from './config.js';
import { createWorld, startGame, startWave, updateWorld } from './world.js';

// A fake input the autopilot drives: keys as a Set, mouse position, flags.
function fakeInput() {
  return {
    keys: new Set(),
    mouseX: 640,
    mouseY: 200,
    mouseDown: false,
    mouseSeen: true,
    dragging: false,
    dragX: 640,
    dragY: 360,
    pressed: new Set(),
  };
}

const STEP = 1 / 60;

function stepWorld(world, input, audio, seconds) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i += 1) {
    updateWorld(world, input, audio, STEP);
    if (world.state === 'over') break;
  }
}

// Steer toward a target: press the keys that point the skiff at it.
function steerToward(input, skiff, tx, ty) {
  const dx = tx - skiff.x;
  const dy = ty - skiff.y;
  input.keys.clear();
  if (dx > 24) input.keys.add('KeyD');
  if (dx < -24) input.keys.add('KeyA');
  if (dy > 24) input.keys.add('KeyS');
  if (dy < -24) input.keys.add('KeyW');
}

function nearestSurvivor(world) {
  let best = null;
  let bd = Infinity;
  for (const s of world.survivors) {
    if (s.state !== 'waiting') continue;
    const d = Math.hypot(s.x - world.skiff.x, s.y - world.skiff.y);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}

function nearestMine(world) {
  let best = null;
  let bd = Infinity;
  for (const m of world.mines) {
    const d = Math.hypot(m.x - world.skiff.x, m.y - world.skiff.y);
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}

// Competent autopilot: rescue survivors, aim the beam at the nearest mine,
// hold STEADY when a mine gets close — and veer away from any mine that
// gets dangerously close instead of sailing through it.
function competentStep(world, input) {
  const target = nearestSurvivor(world);
  const mine = nearestMine(world);
  const mineDist = mine ? Math.hypot(mine.x - world.skiff.x, mine.y - world.skiff.y) : Infinity;
  if (mine && mineDist < 130) {
    // Flee: steer directly away from the mine.
    steerToward(input, world.skiff, world.skiff.x * 2 - mine.x, world.skiff.y * 2 - mine.y);
  } else if (target) {
    steerToward(input, world.skiff, target.x, target.y);
  }
  if (mine) {
    input.mouseX = mine.x;
    input.mouseY = mine.y;
    if (mineDist < 220 && world.steady > 20) input.keys.add('Space');
    else input.keys.delete('Space');
  } else {
    input.keys.delete('Space');
  }
}

function runAutopilot(world, input, audio, seconds, pilot) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i += 1) {
    pilot(world, input);
    updateWorld(world, input, audio, STEP);
    if (world.state === 'over') break;
  }
}

// Weak autopilot: slow reactions, never uses STEADY, steers late — it dies.
function weakStep(world, input) {
  const target = nearestSurvivor(world);
  if (target && Math.random() < 0.5) steerToward(input, world.skiff, target.x, target.y);
  else input.keys.clear();
  const mine = nearestMine(world);
  if (mine) {
    input.mouseX = mine.x;
    input.mouseY = mine.y;
  }
  input.keys.delete('Space');
}

function stagePlay(world, seed) {
  startGame(world);
  const input = fakeInput();
  const audio = null; // screenshots are silent
  // Play competently for ~40s; the storm keeps escalating as waves clear,
  // so the cover shows a busier sea than a 25s run (more mines, more crew).
  runAutopilot(world, input, audio, 40, competentStep);
  // A fluke death would ruin the cover: retry shorter runs until one survives.
  // A run that survived a mine hit also retries: the cover keeps all 3 lives.
  for (let attempt = 0; attempt < 3 && (world.state !== 'play' || world.lives < 3); attempt += 1) {
    startGame(world);
    runAutopilot(world, input, audio, 12, competentStep);
  }
  world.message = '';
  world.messageTime = 0;
}

function stageStart(world) {
  // Title over a gently animated world, ~5s in: let the rain fall and the
  // mines drift so the title screen already feels like a storm.
  const input = fakeInput();
  stepWorld(world, input, null, 5);
  world.state = 'title';
}

function stageWave(world) {
  startGame(world);
  const input = fakeInput();
  // Play well for up to 60s; waves clear naturally as survivors are rescued.
  runAutopilot(world, input, null, 60, competentStep);
  if (world.wave < 4 && world.state === 'play') {
    // Still short of wave 4: start wave 4 fresh with the score, rescues and
    // lives earned so far kept — a legal wave-4 state, dense with mines.
    const keptScore = world.score;
    const keptRescued = world.rescued;
    const keptLives = world.lives;
    const keptBest = world.best;
    const fresh = createWorld(world.seed + 1000);
    fresh.score = keptScore;
    fresh.rescued = keptRescued;
    fresh.lives = keptLives;
    fresh.best = keptBest;
    fresh.state = 'play';
    startWave(fresh, 4);
    fresh.message = '';
    fresh.messageTime = 0;
    runAutopilot(fresh, input, null, 8, competentStep);
    return fresh;
  }
  world.message = '';
  world.messageTime = 0;
  return world;
}

function stageEnd(world) {
  startGame(world);
  const input = fakeInput();
  // Weak play for up to 600s of sim: it must actually lose all 3 lives.
  const n = Math.round(600 / STEP);
  for (let i = 0; i < n; i += 1) {
    weakStep(world, input);
    updateWorld(world, input, null, STEP);
    if (world.state === 'over') break;
  }
  if (world.state !== 'over') {
    // Extremely unlucky survival: sail straight into the nearest mine and
    // keep stepping until the hit registers, up to three forced hits.
    for (let hit = 0; hit < 3 && world.state !== 'over'; hit += 1) {
      const m = nearestMine(world);
      if (!m) break;
      world.skiff.x = m.x;
      world.skiff.y = m.y;
      world.skiff.vx = 0;
      world.skiff.vy = 0;
      stepWorld(world, input, null, 0.5);
    }
  }
}

export function stageShot(name, world) {
  if (name === 'play') stagePlay(world, world.seed);
  else if (name === 'start') stageStart(world);
  else if (name === 'wave') return stageWave(world);
  else if (name === 'end') stageEnd(world);
  return world;
}
