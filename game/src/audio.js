// Tiny synthesised sounds (Web Audio, no files): a plip when the bobber lands, a
// splash on the bite, a clicking reel while you pull, and a short fanfare on a catch.
// Sound is created on the first user gesture; M toggles mute.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function tone(freq, dur, type, gain, when) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + (when || 0));
    amp.gain.setValueAtTime(gain, ctx.currentTime + (when || 0));
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (when || 0) + dur);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(ctx.currentTime + (when || 0));
    osc.stop(ctx.currentTime + (when || 0) + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    plip() { tone(620, 0.09, 'sine', 0.12); tone(880, 0.07, 'sine', 0.08, 0.05); },
    splash() { tone(300, 0.16, 'triangle', 0.18); tone(180, 0.2, 'sine', 0.14, 0.04); },
    bite() { tone(980, 0.1, 'square', 0.1); tone(1240, 0.12, 'square', 0.1, 0.09); },
    click() { tone(1500, 0.02, 'square', 0.05); },
    snap() { tone(140, 0.25, 'sawtooth', 0.2); },
    fanfare() {
      [523, 659, 784, 1047].forEach((freq, i) => tone(freq, 0.16, 'triangle', 0.14, i * 0.09));
    },
  };
}
