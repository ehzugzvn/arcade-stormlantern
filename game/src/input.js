// input.js — keyboard + mouse state for STORM LANTERN.
// One job: turn raw DOM events into a small, frame-stable input snapshot.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    mouseX: 640,
    mouseY: 200,
    mouseDown: false,
    mouseSeen: false,
    dragging: false,
    dragX: 640,
    dragY: 360,
    pressed: new Set(), // edge-triggered keys, consumed once per frame
  };

  function codeOf(e) {
    return e.code || e.key || '';
  }

  window.addEventListener('keydown', (e) => {
    const c = codeOf(e);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(c)) {
      e.preventDefault();
    }
    if (!keys.has(c)) input.pressed.add(c);
    keys.add(c);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(codeOf(e));
  });
  window.addEventListener('blur', () => {
    keys.clear();
    input.mouseDown = false;
    input.dragging = false;
  });

  function trackMouse(e) {
    const rect = canvas.getBoundingClientRect();
    const sx = canvas.width / Math.max(1, rect.width);
    const sy = canvas.height / Math.max(1, rect.height);
    input.mouseX = (e.clientX - rect.left) * sx;
    input.mouseY = (e.clientY - rect.top) * sy;
    input.mouseSeen = true;
  }

  canvas.addEventListener('mousemove', trackMouse);
  canvas.addEventListener('mousedown', (e) => {
    trackMouse(e);
    input.mouseDown = true;
    input.dragging = true;
    input.dragX = input.mouseX;
    input.dragY = input.mouseY;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
    input.dragging = false;
  });
  canvas.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    if (t) {
      input.mouseX = t.clientX;
      input.mouseY = t.clientY;
      input.mouseSeen = true;
      input.dragging = true;
      input.dragX = input.mouseX;
      input.dragY = input.mouseY;
    }
    e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if (t) {
      input.mouseX = t.clientX;
      input.mouseY = t.clientY;
      input.dragX = input.mouseX;
      input.dragY = input.mouseY;
    }
    e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchend', () => {
    input.dragging = false;
  });

  return input;
}

export function moveVector(input) {
  let x = 0;
  let y = 0;
  const k = input.keys;
  if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
  if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
  if (k.has('KeyW') || k.has('ArrowUp')) y -= 1;
  if (k.has('KeyS') || k.has('ArrowDown')) y += 1;
  if (x !== 0 && y !== 0) {
    const inv = 1 / Math.hypot(x, y);
    x *= inv;
    y *= inv;
  }
  return { x, y };
}

export function steadyHeld(input) {
  return input.keys.has('Space');
}

export function consumePress(input, code) {
  if (input.pressed.has(code)) {
    input.pressed.delete(code);
    return true;
  }
  return false;
}

export function endFrame(input) {
  input.pressed.clear();
}

// input.js (continued) — drag steering helper: when the player drags the mouse
// the skiff sails toward the pointer, so the game plays with mouse alone too.
export function dragVector(input, skiff) {
  if (!input.dragging) return { x: 0, y: 0, active: false };
  const dx = input.dragX - skiff.x;
  const dy = input.dragY - skiff.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 12) return { x: 0, y: 0, active: false };
  return { x: dx / dist, y: dy / dist, active: true };
}
