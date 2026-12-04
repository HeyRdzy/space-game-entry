// Synthesized WebAudio sound: no audio files, no network. Every sound is
// an oscillator shaped in code. The context starts on the first user
// gesture, so headless runs stay silent without errors.

export function createSound() {
  let ctx = null;
  let thrustOsc = null;
  let thrustGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function blip(freq, dur, type = 'sine', vol = 0.08, slideTo = null) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
      g.gain.setValueAtTime(vol, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + dur);
    } catch { /* sound is decoration; never break the game */ }
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (muted) this.thrust(false);
      return muted;
    },
    thrust(on) {
      if (muted) on = false;
      const c = ensure();
      if (!c) return;
      try {
        if (on && !thrustOsc) {
          thrustOsc = c.createOscillator();
          thrustGain = c.createGain();
          thrustOsc.type = 'sawtooth';
          thrustOsc.frequency.setValueAtTime(52, c.currentTime);
          thrustGain.gain.setValueAtTime(0.0, c.currentTime);
          thrustGain.gain.linearRampToValueAtTime(0.035, c.currentTime + 0.15);
          thrustOsc.connect(thrustGain).connect(c.destination);
          thrustOsc.start();
        } else if (!on && thrustOsc) {
          const o = thrustOsc;
          const g = thrustGain;
          thrustOsc = null; thrustGain = null;
          g.gain.linearRampToValueAtTime(0.0, c.currentTime + 0.1);
          o.stop(c.currentTime + 0.12);
        }
      } catch { /* ignore */ }
    },
    ping() { blip(880, 0.25, 'sine', 0.07, 1320); },
    chime() {
      blip(523, 0.3, 'sine', 0.08);
      setTimeout(() => blip(659, 0.3, 'sine', 0.08), 90);
      setTimeout(() => blip(784, 0.45, 'sine', 0.09), 180);
    },
    thud() { blip(90, 0.25, 'triangle', 0.12, 55); },
    coin() { blip(988, 0.12, 'square', 0.04); blip(1319, 0.2, 'square', 0.04); },
  };
}
