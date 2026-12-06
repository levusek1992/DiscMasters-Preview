/**
 * Synthesized Arcade Audio Engine (Web Audio API — zero external dependencies).
 * Includes crisp sports SFX, crowd goal cheer, UI clicks, and an optional synthwave stadium beat.
 */
export function createAudioEngine() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let sfxVolume = 0.75;
  let musicVolume = 0.35;
  let musicEnabled = false;
  let beatTimer = null;
  let beatStep = 0;

  function ensureCtx() {
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, endFreq, dur, type = 'triangle', gainVal = 0.16, delay = 0) {
    if (sfxVolume <= 0.01) return;
    const c = ensureCtx();
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(35, endFreq), t0 + dur);
    g.gain.setValueAtTime(gainVal * sfxVolume, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(c.destination);
    osc.start(t0); osc.stop(t0 + dur);
  }

  function noiseBurst(dur, filterFreq, gainVal) {
    if (sfxVolume <= 0.01) return;
    const c = ensureCtx();
    const bufSize = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const g = c.createGain();
    g.gain.setValueAtTime(gainVal * sfxVolume, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    src.connect(filter); filter.connect(g); g.connect(c.destination);
    src.start();
  }

  // Synthwave arcade stadium loop (118 BPM)
  const bassNotes = [55, 55, 65.4, 55, 73.4, 73.4, 65.4, 49];
  function startMusicLoop() {
    if (beatTimer) return;
    beatTimer = setInterval(() => {
      if (!musicEnabled || musicVolume <= 0.01 || !ctx || ctx.state !== 'running') return;
      const t0 = ctx.currentTime;
      const step = beatStep % 8;
      beatStep++;

      // Punchy kick on 0, 2, 4, 6
      if (step % 2 === 0) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.setValueAtTime(125, t0);
        osc.frequency.exponentialRampToValueAtTime(38, t0 + 0.14);
        g.gain.setValueAtTime(0.18 * musicVolume, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t0); osc.stop(t0 + 0.17);
      }

      // Driving synthwave bassline
      const bOsc = ctx.createOscillator();
      const bFilt = ctx.createBiquadFilter();
      const bGain = ctx.createGain();
      bOsc.type = 'sawtooth';
      bOsc.frequency.setValueAtTime(bassNotes[step], t0);
      bFilt.type = 'lowpass';
      bFilt.frequency.setValueAtTime(420, t0);
      bGain.gain.setValueAtTime(0.11 * musicVolume, t0);
      bGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
      bOsc.connect(bFilt); bFilt.connect(bGain); bGain.connect(ctx.destination);
      bOsc.start(t0); bOsc.stop(t0 + 0.23);
    }, 254);
  }

  return {
    unlock: () => { ensureCtx(); if (musicEnabled) startMusicLoop(); },
    setSfxVolume: v => { sfxVolume = Math.max(0, Math.min(1, v)); },
    setMusicVolume: v => { musicVolume = Math.max(0, Math.min(1, v)); },
    setMusicEnabled: on => {
      musicEnabled = on;
      if (on) { ensureCtx(); startMusicLoop(); }
    },
    playClick: () => tone(680, 920, 0.055, 'sine', 0.1),
    playThrow: () => { tone(320, 160, 0.13, 'triangle', 0.15); noiseBurst(0.09, 1400, 0.08); },
    playPerfect: () => { tone(520, 980, 0.16, 'triangle', 0.18); tone(780, 1280, 0.16, 'sine', 0.14, 0.04); },
    playSuper: () => { tone(160, 940, 0.28, 'sawtooth', 0.22); noiseBurst(0.22, 900, 0.16); },
    playLob: () => tone(300, 740, 0.22, 'sine', 0.15),
    playCatch: () => { tone(620, 860, 0.08, 'sine', 0.15); noiseBurst(0.05, 2200, 0.07); },
    playWallBounce: () => { tone(520, 260, 0.1, 'square', 0.12); noiseBurst(0.06, 1800, 0.09); },
    playSlide: () => { tone(200, 85, 0.16, 'sawtooth', 0.09); noiseBurst(0.18, 950, 0.12); },
    playShield: () => { tone(380, 1180, 0.18, 'triangle', 0.18); tone(760, 1520, 0.15, 'sine', 0.12, 0.03); },
    playBatSwing: () => { noiseBurst(0.11, 1600, 0.14); tone(260, 110, 0.1, 'triangle', 0.1); },
    playBatCrack: () => {
      // Classic metallic aluminum baseball bat PING-CRACK!
      tone(1480, 920, 0.22, 'sine', 0.24);
      tone(2150, 1780, 0.18, 'triangle', 0.16);
      noiseBurst(0.08, 2600, 0.22);
    },
    playGoal: (isPlayer) => {
      if (isPlayer) {
        tone(440, 554, 0.14, 'triangle', 0.18, 0);
        tone(554, 659, 0.14, 'triangle', 0.18, 0.1);
        tone(659, 880, 0.32, 'triangle', 0.22, 0.2);
        noiseBurst(0.45, 1100, 0.14); // Crowd cheer swell
      } else {
        tone(310, 220, 0.18, 'sawtooth', 0.16, 0);
        tone(220, 130, 0.3, 'sawtooth', 0.16, 0.12);
      }
    }
  };
}
