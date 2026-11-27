// Synthesised sound effects with plain WebAudio: no sound file is ever
// loaded, so the game stays offline and self-contained. Every call is
// guarded: with no user gesture yet, or no AudioContext, it stays silent.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      if (c.state === 'suspended') void c.resume();
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      osc.connect(gain).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + dur);
    } catch {
      // Sound is garnish: a failure never breaks the game.
    }
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      if (c.state === 'suspended') void c.resume();
      const len = Math.floor(c.sampleRate * dur);
      const buffer = c.createBuffer(1, len, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buffer;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = c.createGain();
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      src.connect(filter).connect(gain).connect(c.destination);
      src.start();
    } catch {
      // Sound is garnish.
    }
  }

  return {
    /** Call from a user gesture so the browser lets sound start. */
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get isMuted() {
      return muted;
    },
    gobble() {
      tone(520, 0.09, 'square', 0.1, 300);
      setTimeout(() => tone(430, 0.1, 'square', 0.1, 260), 90);
    },
    jump() {
      tone(280, 0.14, 'sine', 0.12, 620);
    },
    clink() {
      tone(1900, 0.08, 'triangle', 0.08, 900);
      noise(0.05, 0.05, 6000);
    },
    thud() {
      tone(140, 0.16, 'sine', 0.2, 60);
      noise(0.12, 0.12, 500);
    },
    corn() {
      tone(880, 0.07, 'sine', 0.1);
      setTimeout(() => tone(1320, 0.09, 'sine', 0.1), 70);
    },
    combo(level) {
      // The chain climbs: higher combo, higher chime.
      const base = 880 + level * 110;
      tone(base, 0.07, 'sine', 0.11);
      setTimeout(() => tone(base * 1.5, 0.1, 'sine', 0.11), 70);
    },
    warn() {
      // Two-tone alarm for the farmer's lunge wind-up: impossible to miss.
      tone(988, 0.1, 'square', 0.11, 988);
      setTimeout(() => tone(988, 0.1, 'square', 0.11, 988), 130);
    },
    bell() {
      // One strike of the pardon bell: a bright fundamental with a
      // shimmering partial above it.
      tone(1046, 0.9, 'sine', 0.14);
      tone(1568, 0.7, 'sine', 0.07);
    },
    toll() {
      // The pardon ceremony: three slow tolls under the fanfare.
      [0, 300, 600].forEach((delay, i) => {
        setTimeout(() => {
          tone(1046 - i * 100, 0.9, 'sine', 0.13);
          tone(1568 - i * 150, 0.7, 'sine', 0.06);
        }, delay);
      });
    },
    spot() {
      tone(660, 0.12, 'square', 0.09, 990);
    },
    hiss() {
      noise(0.5, 0.05, 2400);
    },
    fanfare() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((n, i) => setTimeout(() => tone(n, 0.22, 'triangle', 0.12), i * 110));
    },
    sting() {
      const notes = [392, 330, 262, 196];
      notes.forEach((n, i) => setTimeout(() => tone(n, 0.25, 'sawtooth', 0.07), i * 130));
    },
    stage() {
      tone(523, 0.1, 'triangle', 0.1);
      setTimeout(() => tone(784, 0.16, 'triangle', 0.1), 100);
    },
  };
}
