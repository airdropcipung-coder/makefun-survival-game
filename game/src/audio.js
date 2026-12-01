// Synthesised sound: every effect is WebAudio, no audio files, no network.
// The context starts on the first user gesture; before that every call is a no-op.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let crackleTimer = null;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.25;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted || ctx.state === 'suspended') return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (!ensure() || muted || ctx.state === 'suspended') return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t);
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    chop() {
      noise(0.09, 0.5, 900);
      tone(140, 0.08, 'triangle', 0.25, 70);
    },
    pickup() {
      tone(660, 0.09, 'sine', 0.3, 990);
    },
    craft() {
      tone(220, 0.07, 'square', 0.18);
      setTimeout(() => tone(330, 0.07, 'square', 0.18), 90);
      setTimeout(() => tone(440, 0.12, 'square', 0.18), 180);
    },
    eat() {
      noise(0.12, 0.3, 500);
      tone(300, 0.1, 'sine', 0.2, 180);
    },
    hurt() {
      tone(180, 0.25, 'sawtooth', 0.3, 60);
      noise(0.15, 0.35, 400);
    },
    growl() {
      tone(70, 0.6, 'sawtooth', 0.22, 45);
    },
    wolfDie() {
      tone(320, 0.3, 'sawtooth', 0.2, 50);
    },
    spear() {
      noise(0.12, 0.3, 2400);
    },
    fire() {
      noise(0.2, 0.2, 1200);
      tone(90, 0.3, 'sine', 0.15, 60);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.25), i * 130));
    },
    lose() {
      [400, 340, 280, 180].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.22), i * 160));
    },
    startFireLoop() {
      if (crackleTimer || !ensure()) return;
      crackleTimer = setInterval(() => {
        if (!muted && ctx.state === 'running') noise(0.05, 0.05, 3000);
      }, 240);
    },
  };
}
