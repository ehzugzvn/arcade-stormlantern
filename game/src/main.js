// main.js — loop, shot mode, and screens for STORM LANTERN.
// One job: own the frame loop and wire input, audio, world and renderer.
import { VIEW } from './config.js';
import { seedFromQuery, shotFromQuery } from './random.js';
import { createInput, consumePress, endFrame } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, startGame, updateWorld } from './world.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const seed = seedFromQuery(window.location.search);
const shot = shotFromQuery(window.location.search);
let world = createWorld(seed);
const input = createInput(canvas);
const sound = createAudio();

function handleKeys() {
  if (consumePress(input, 'KeyM')) {
    sound.toggleMute();
  }
  if (consumePress(input, 'KeyR')) {
    if (world.state === 'over' || world.state === 'play' || world.state === 'pause') {
      sound.click();
      startGame(world);
    }
  }
  if (consumePress(input, 'KeyP') || consumePress(input, 'Escape')) {
    if (world.state === 'play') world.state = 'pause';
    else if (world.state === 'pause') world.state = 'play';
  }
  if (consumePress(input, 'Enter') || consumePress(input, 'Space')) {
    if (world.state === 'title') {
      sound.unlock();
      sound.click();
      startGame(world);
    }
  }
  if (input.mouseDown && world.state === 'title') {
    sound.unlock();
    startGame(world);
  }
}

// Shot mode: stage a real scene, paint it twice, then signal readiness.
// The screenshot driver waits for window.__shotReady before capturing.
if (shot) {
  world = stageShot(shot, world) || world;
  render(ctx, world);
  render(ctx, world);
  window.__shotReady = true;
  window.__world = world;
} else {
  const STEP = 1 / 60;
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    handleKeys();
    sound.unlock();
    if (world.state === 'play' || world.state === 'title') {
      acc += dt;
      let guard = 0;
      while (acc >= STEP && guard < 8) {
        updateWorld(world, input, sound, STEP);
        acc -= STEP;
        guard += 1;
      }
      if (guard >= 8) acc = 0;
    }
    render(ctx, world);
    endFrame(input);
  }
  requestAnimationFrame(frame);
}

// Exposed for the headless playthrough check: state, score, lives, wave.
window.__world = world;
window.__stormLantern = {
  state: () => world.state,
  score: () => world.score,
  lives: () => world.lives,
  wave: () => world.wave,
  start: () => startGame(world),
};

// Note: the canvas is fixed at 1280x720 internally and scaled by CSS, so the
// HUD stays exactly where the screenshots promise it, at any window size.
