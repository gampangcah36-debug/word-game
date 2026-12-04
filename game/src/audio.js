// Word Forge — all sound is synthesized with WebAudio: no audio files, no
// network. Every call is safe when audio is unavailable (headless runs).

export function createAudio() {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!enabled || ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) {
        enabled = false;
        return null;
      }
      ctx = new AC();
    } catch {
      enabled = false;
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gainValue, when = 0) {
    const ac = ensure();
    if (!ac) return;
    try {
      if (ac.state === 'suspended') void ac.resume();
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(gainValue, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      enabled = false;
    }
  }

  return {
    /** A soft tick for picking a tile. */
    click() {
      tone(660, 0.07, 'triangle', 0.12);
    },
    /** The anvil clang for a forged word. */
    forge() {
      tone(196, 0.35, 'square', 0.14);
      tone(392, 0.28, 'triangle', 0.12, 0.02);
      tone(587, 0.2, 'sine', 0.1, 0.05);
    },
    /** A low buzz for a word the forge rejects. */
    error() {
      tone(140, 0.18, 'sawtooth', 0.1);
      tone(110, 0.22, 'sawtooth', 0.08, 0.06);
    },
    /** A rising arpeggio for meeting the demand. */
    demand() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.11, i * 0.07));
    },
    /** A short fanfare for the end screen. */
    fanfare() {
      [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, i * 0.12));
    },
  };
}
