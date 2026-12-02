// Synthesised sound effects: short WebAudio oscillator blips, no audio files and no
// network. The context is created on the first user gesture; every call before that
// is a silent no-op, and M toggles mute. Nothing here is needed for the game to play.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function blip(startFreq, endFreq, seconds, type, gainValue) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null || ctx.state === 'suspended') {
      if (ctx !== null) ctx.resume().catch(() => {});
      return;
    }
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), now + seconds);
      gain.gain.setValueAtTime(gainValue, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + seconds);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    shoot() {
      blip(880, 320, 0.08, 'square', 0.05);
    },
    explosion() {
      blip(220, 40, 0.28, 'sawtooth', 0.12);
    },
    hit() {
      blip(160, 50, 0.4, 'sawtooth', 0.16);
    },
    powerup() {
      blip(520, 1040, 0.18, 'sine', 0.1);
    },
    waveClear() {
      blip(440, 880, 0.25, 'triangle', 0.1);
    },
  };
}
