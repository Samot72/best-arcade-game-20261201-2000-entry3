// Synthesised sound effects with the WebAudio API: no audio assets, nothing fetched. Short
// oscillator blips cover pickups (rising with the chain), hunter wrecks, hits and wave clears.
// The context is created lazily on first use and M toggles mute.

export function makeAudio() {
  let context = null;
  let muted = false;

  function openContext() {
    if (context === null) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function tone(startFreq, duration, wave, gainPeak, endFreq) {
    if (muted) return;
    const ctx = openContext();
    if (ctx === null) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime;
    osc.type = wave;
    osc.frequency.setValueAtTime(startFreq, start);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
    gain.gain.setValueAtTime(gainPeak, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration);
  }

  return {
    collected(chain) { tone(500 + chain * 65, 0.09, 'square', 0.06); },
    wrecked() { tone(230, 0.16, 'sawtooth', 0.08, 55); },
    damaged() { tone(150, 0.25, 'triangle', 0.12, 48); },
    waveCleared() { tone(440, 0.12, 'square', 0.07); setTimeout(() => tone(660, 0.15, 'square', 0.07), 95); },
    flipMute() { muted = !muted; return muted; },
  };
}
