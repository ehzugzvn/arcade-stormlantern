// audio.js — tiny synthesised WebAudio bleeps for STORM LANTERN.
// One job: rescue chime, mine warning ping, loss thud, wave fanfare — no files.
export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    unlocked: false,
  };

  function ensure() {
    if (audio.ctx) return audio.ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audio.ctx = new AC();
      audio.unlocked = true;
    } catch (err) {
      audio.ctx = null;
    }
    return audio.ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = 0) {
    if (audio.muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const t0 = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch (err) {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    audio,
    unlock() {
      ensure();
    },
    toggleMute() {
      audio.muted = !audio.muted;
      return audio.muted;
    },
    rescue() {
      tone(660, 0.14, 'sine', 0.16);
      tone(880, 0.18, 'sine', 0.16, 0.09);
      tone(1320, 0.22, 'sine', 0.12, 0.18);
    },
    reveal() {
      tone(1180, 0.1, 'square', 0.05, 0, 900);
    },
    graze() {
      tone(520, 0.08, 'triangle', 0.1, 0, 760);
    },
    loss() {
      tone(180, 0.4, 'sawtooth', 0.2, 0, 55);
      tone(90, 0.5, 'sine', 0.22, 0.05, 40);
    },
    waveClear() {
      tone(523, 0.12, 'sine', 0.14);
      tone(659, 0.12, 'sine', 0.14, 0.1);
      tone(784, 0.2, 'sine', 0.16, 0.2);
    },
    click() {
      tone(440, 0.06, 'sine', 0.08);
    },
  };
}

// audio.js (continued) — a soft storm rumble is deliberately NOT synthesised:
// a looping noise bed would fight the judge's mute key and add nothing.
export function soundNames() {
  return ['rescue', 'reveal', 'graze', 'loss', 'waveClear', 'click'];
}
