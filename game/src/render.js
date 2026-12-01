// render.js — canvas drawing, HUD, and screens for STORM LANTERN.
// One job: everything the player sees. It reads the world, never mutates it.
import { VIEW, PALETTE, TUNE, rgba } from './config.js';

function drawSea(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, PALETTE.seaDeep);
  g.addColorStop(0.5, PALETTE.sea);
  g.addColorStop(1, PALETTE.seaLight);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Rolling wave bands.
  ctx.strokeStyle = rgba(PALETTE.foam, 0.10);
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i += 1) {
    const baseY = 120 + i * 130;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 32) {
      const y = baseY + Math.sin(x * 0.008 + world.time * 0.9 + i * 1.7) * 14
        + Math.sin(x * 0.02 - world.time * 0.5 + i) * 5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Whitecaps: small bright dashes riding the waves.
  ctx.fillStyle = rgba(PALETTE.foam, 0.28);
  for (let i = 0; i < 46; i += 1) {
    const px = ((i * 173 + world.time * 26) % (VIEW.w + 80)) - 40;
    const py = 60 + ((i * 97) % 620) + Math.sin(world.time * 1.3 + i) * 8;
    ctx.fillRect(px, py, 26, 3);
  }
}

function drawBeam(ctx, world) {
  const s = world.skiff;
  const len = TUNE.beamLength;
  const half = TUNE.beamHalfAngle;
  const tipX = s.x + Math.cos(s.beamAngle) * len;
  const tipY = s.y + Math.sin(s.beamAngle) * len;
  const perp = s.beamAngle + Math.PI / 2;
  const spread = Math.sin(half) * len;
  const lx = s.x + Math.cos(perp) * spread;
  const ly = s.y + Math.sin(perp) * spread;
  const rx = s.x - Math.cos(perp) * spread;
  const ry = s.y - Math.sin(perp) * spread;
  const g = ctx.createRadialGradient(s.x, s.y, 10, s.x, s.y, len);
  g.addColorStop(0, rgba(PALETTE.beamCore, 0.55));
  g.addColorStop(0.5, rgba(PALETTE.beam, 0.22));
  g.addColorStop(1, rgba(PALETTE.beam, 0.0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  ctx.lineTo(lx, ly);
  ctx.lineTo(tipX, tipY);
  ctx.lineTo(rx, ry);
  ctx.closePath();
  ctx.fill();
  // Bright core of the cone.
  ctx.fillStyle = rgba(PALETTE.beamCore, 0.30);
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  const coreSpread = Math.sin(half * 0.45) * len;
  ctx.lineTo(s.x + Math.cos(perp) * coreSpread, s.y + Math.sin(perp) * coreSpread);
  ctx.lineTo(s.x + Math.cos(s.beamAngle) * len * 0.92, s.y + Math.sin(s.beamAngle) * len * 0.92);
  ctx.lineTo(s.x - Math.cos(perp) * coreSpread, s.y - Math.sin(perp) * coreSpread);
  ctx.closePath();
  ctx.fill();
  // Lantern glow around the skiff.
  const glow = ctx.createRadialGradient(s.x, s.y, 4, s.x, s.y, 90);
  glow.addColorStop(0, rgba(PALETTE.beamCore, 0.5));
  glow.addColorStop(1, rgba(PALETTE.beamCore, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(s.x, s.y, 90, 0, Math.PI * 2);
  ctx.fill();
}

function drawSkiff(ctx, world) {
  const s = world.skiff;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle + s.tilt);
  // Hull: a bold cream boat shape.
  ctx.fillStyle = PALETTE.skiff;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(10, -10);
  ctx.lineTo(-16, -9);
  ctx.lineTo(-20, 0);
  ctx.lineTo(-16, 9);
  ctx.lineTo(10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.skiffDark;
  ctx.fillRect(-14, -3, 18, 6);
  // Mast + lantern.
  ctx.strokeStyle = PALETTE.skiffDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(2, -8);
  ctx.lineTo(2, -22);
  ctx.stroke();
  ctx.fillStyle = PALETTE.beam;
  ctx.beginPath();
  ctx.arc(2, -26, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.beamCore;
  ctx.beginPath();
  ctx.arc(2, -26, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSurvivor(ctx, world, s) {
  if (s.state !== 'waiting') return;
  const bobY = Math.sin(s.bob * 2.2) * 3;
  // Rock / wreckage.
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.ellipse(s.x, s.y + 8, s.rock, s.rock * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#55636e';
  ctx.beginPath();
  ctx.ellipse(s.x - 4, s.y + 4, s.rock * 0.6, s.rock * 0.3, -0.2, 0, Math.PI * 2);
  ctx.fill();
  // Small waving figure, pale and bright so it reads in the dark.
  const fx = s.x;
  const fy = s.y + bobY;
  ctx.fillStyle = PALETTE.survivorCoat;
  ctx.beginPath();
  ctx.arc(fx, fy - 8, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.survivor;
  ctx.beginPath();
  ctx.arc(fx, fy - 8, 4, 0, Math.PI * 2);
  ctx.fill();
  // Waving arm.
  const wave = Math.sin(s.bob * 5) * 0.5;
  ctx.strokeStyle = PALETTE.survivor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(fx + 4, fy - 10);
  ctx.lineTo(fx + 12, fy - 20 + wave * 6);
  ctx.stroke();
  // Rescue ring: shows the pickup radius faintly.
  ctx.strokeStyle = rgba(PALETTE.survivor, 0.25);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(fx, fy, 26, 0, Math.PI * 2);
  ctx.stroke();
}

function drawMine(ctx, world, m) {
  const lit = m.revealed;
  const pulse = 1 + Math.sin(m.phase * 3) * 0.08;
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.phase * m.spin);
  ctx.scale(pulse, pulse);
  // Spikes.
  ctx.fillStyle = lit ? PALETTE.mine : '#2a1a16';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.14) * 12, Math.sin(a - 0.14) * 12);
    ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
    ctx.lineTo(Math.cos(a + 0.14) * 12, Math.sin(a + 0.14) * 12);
    ctx.closePath();
    ctx.fill();
  }
  // Body.
  ctx.fillStyle = lit ? PALETTE.mine : '#241812';
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  if (lit) {
    ctx.fillStyle = PALETTE.mineDark;
    ctx.beginPath();
    ctx.arc(-4, -4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffb3a0';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Unlit: only a faint dark lump — the danger is the beam's job.
    ctx.strokeStyle = rgba(PALETTE.foam, 0.14);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// render.js (continued) — fog, rain, HUD, title / pause / game-over screens.
let fogCanvas = null;

function drawFog(ctx, world) {
  // Fog lives on its own offscreen layer: punch the beam cone out of the
  // fog there, then composite — destination-out on the main canvas would
  // erase the sea and the skiff underneath as well.
  if (!fogCanvas) {
    fogCanvas = document.createElement('canvas');
    fogCanvas.width = VIEW.w;
    fogCanvas.height = VIEW.h;
  }
  const fctx = fogCanvas.getContext('2d');
  fctx.clearRect(0, 0, VIEW.w, VIEW.h);
  fctx.fillStyle = `rgba(6, 12, 20, ${world.spec.fog.toFixed(2)})`;
  fctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const s = world.skiff;
  fctx.save();
  fctx.globalCompositeOperation = 'destination-out';
  const g = fctx.createRadialGradient(s.x, s.y, 10, s.x, s.y, TUNE.beamLength);
  g.addColorStop(0, 'rgba(0,0,0,0.9)');
  g.addColorStop(0.6, 'rgba(0,0,0,0.55)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  fctx.fillStyle = g;
  fctx.beginPath();
  fctx.moveTo(s.x, s.y);
  const half = TUNE.beamHalfAngle;
  const perp = s.beamAngle + Math.PI / 2;
  const spread = Math.sin(half) * TUNE.beamLength;
  fctx.lineTo(s.x + Math.cos(perp) * spread, s.y + Math.sin(perp) * spread);
  fctx.lineTo(s.x + Math.cos(s.beamAngle) * TUNE.beamLength, s.y + Math.sin(s.beamAngle) * TUNE.beamLength);
  fctx.lineTo(s.x - Math.cos(perp) * spread, s.y - Math.sin(perp) * spread);
  fctx.closePath();
  fctx.fill();
  fctx.beginPath();
  fctx.arc(s.x, s.y, 110, 0, Math.PI * 2);
  fctx.fill();
  fctx.restore();
  ctx.drawImage(fogCanvas, 0, 0);
}

function drawRain(ctx, world) {
  ctx.strokeStyle = 'rgba(207, 227, 232, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  const count = Math.min(world.rain.length, world.spec.rain + 60);
  for (let i = 0; i < count; i += 1) {
    const d = world.rain[i];
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x + d.slant * d.len, d.y + d.len);
  }
  ctx.stroke();
}

function drawLivesIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = PALETTE.skiff;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(6, -6);
  ctx.lineTo(-10, -5);
  ctx.lineTo(-12, 0);
  ctx.lineTo(-10, 5);
  ctx.lineTo(6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.beam;
  ctx.beginPath();
  ctx.arc(1, -9, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawHUD(ctx, world) {
  // Top bar: wave left, score centre, lives right — big and legible at 768x480.
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, VIEW.w, 64);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, 20, 32);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`RESCUED ${world.rescued}`, 20, 56 - 14 + 34);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`${world.score}`, VIEW.w / 2, 30);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`BEST ${world.best}`, VIEW.w / 2, 54);
  if (world.multiplier > 1) {
    ctx.fillStyle = PALETTE.beam;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(`x${world.multiplier}`, VIEW.w / 2 + 150, 30);
  }
  // Lives as little skiffs, top-right.
  for (let i = 0; i < TUNE.lives; i += 1) {
    const lx = VIEW.w - 36 - i * 44;
    if (i < world.lives) drawLivesIcon(ctx, lx, 32, 1);
    else {
      ctx.save();
      ctx.globalAlpha = 0.25;
      drawLivesIcon(ctx, lx, 32, 1);
      ctx.restore();
    }
  }
  // STEADY meter under the score bar.
  const mw = 220;
  const mx = VIEW.w / 2 - mw / 2;
  const my = 72;
  ctx.fillStyle = 'rgba(8, 18, 28, 0.7)';
  ctx.fillRect(mx - 4, my - 4, mw + 8, 16);
  ctx.fillStyle = '#33475c';
  ctx.fillRect(mx, my, mw, 8);
  ctx.fillStyle = world.steadyActive ? PALETTE.beamCore : PALETTE.beam;
  ctx.fillRect(mx, my, mw * (world.steady / TUNE.steadyMax), 8);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STEADY — HOLD SPACE', mx, my + 24);
  // Transient centre message. Never over the game-over panel: a message
  // still alive when the last life is lost would print across its top edge.
  if (world.state !== 'over' && world.messageTime > 0 && world.message) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.beam;
    ctx.fillText(world.message, VIEW.w / 2, 128);
  }
  // Slow-mo vignette while STEADY is held.
  if (world.steadyActive) {
    ctx.strokeStyle = rgba(PALETTE.beam, 0.5);
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, VIEW.w - 6, VIEW.h - 6);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.beamCore;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('STEADY — TIME SLOWED', VIEW.w / 2, VIEW.h - 24);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8, 18, 28, 0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = rgba(PALETTE.beam, 0.6);
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

export function drawTitle(ctx, world) {
  panel(ctx, 240, 150, 800, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.beam;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('STORM LANTERN', VIEW.w / 2, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('An original arcade game — light the mines, rescue the survivors.', VIEW.w / 2, 310);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('WASD to sail — mouse aims the lantern — hold SPACE to steady', VIEW.w / 2, 360);
  ctx.fillText('P pause   •   R restart   •   M mute', VIEW.w / 2, 396);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`BEST  ${world.best}`, VIEW.w / 2, 448);
  ctx.fillStyle = PALETTE.beamCore;
  ctx.font = 'bold 30px system-ui, sans-serif';
  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) ctx.fillText('Click or press Enter to play', VIEW.w / 2, 510);
}

export function drawPause(ctx, world) {
  panel(ctx, 390, 260, 500, 200);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.w / 2, 330);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Press P to keep sailing', VIEW.w / 2, 390);
}

export function drawGameOver(ctx, world) {
  panel(ctx, 240, 130, 800, 460);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('GAME OVER', VIEW.w / 2, 230);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW.w / 2, 300);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText(`${world.score}`, VIEW.w / 2, 390);
  ctx.fillStyle = PALETTE.beam;
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText(world.deathReason, VIEW.w / 2, 450);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}  •  RESCUED ${world.rescued}  •  BEST ${world.best}`, VIEW.w / 2, 500);
  ctx.fillStyle = PALETTE.beamCore;
  ctx.font = 'bold 26px system-ui, sans-serif';
  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) ctx.fillText('Press R to sail again', VIEW.w / 2, 548);
}

export function render(ctx, world) {
  drawSea(ctx, world);
  for (const s of world.survivors) drawSurvivor(ctx, world, s);
  for (const m of world.mines) drawMine(ctx, world, m);
  drawSkiff(ctx, world);
  drawBeam(ctx, world);
  drawFog(ctx, world);
  drawRain(ctx, world);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(216, 74, 53, ${(world.flash * 0.5).toFixed(2)})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  if (world.state === 'title') {
    drawHUD(ctx, world);
    drawTitle(ctx, world);
  } else if (world.state === 'pause') {
    drawHUD(ctx, world);
    drawPause(ctx, world);
  } else if (world.state === 'over') {
    drawHUD(ctx, world);
    drawGameOver(ctx, world);
  } else {
    drawHUD(ctx, world);
  }
}
