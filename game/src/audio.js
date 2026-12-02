export function createAudioEngine() {
  const engine = {
    ctx: null,
    muted: false,
    ready: false,
    masterGain: null,
    engineOscA: null,
    engineOscB: null,
    engineGain: null,
    screechFilter: null,
    screechGain: null,
    gravelGain: null,
  };

  function ensureStarted() {
    if (engine.muted) return;
    if (!engine.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = 0.24;
      master.connect(ctx.destination);

      // Dual-oscillator procedural racing engine synth
      const engGain = ctx.createGain();
      engGain.gain.value = 0.0001;
      const engFilter = ctx.createBiquadFilter();
      engFilter.type = 'lowpass';
      engFilter.frequency.value = 460;

      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscB.type = 'triangle';
      oscA.frequency.value = 80;
      oscB.frequency.value = 160;
      oscA.connect(engFilter);
      oscB.connect(engFilter);
      engFilter.connect(engGain);
      engGain.connect(master);
      oscA.start();
      oscB.start();

      // Shared white-noise buffer for tire screech & gravel rumble
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const screechSrc = ctx.createBufferSource();
      screechSrc.buffer = noiseBuf;
      screechSrc.loop = true;
      const screechFilter = ctx.createBiquadFilter();
      screechFilter.type = 'bandpass';
      screechFilter.frequency.value = 1350;
      screechFilter.Q.value = 5.5;
      const screechGain = ctx.createGain();
      screechGain.gain.value = 0.0001;
      screechSrc.connect(screechFilter);
      screechFilter.connect(screechGain);
      screechGain.connect(master);
      screechSrc.start();

      const gravelSrc = ctx.createBufferSource();
      gravelSrc.buffer = noiseBuf;
      gravelSrc.loop = true;
      const gravelFilter = ctx.createBiquadFilter();
      gravelFilter.type = 'lowpass';
      gravelFilter.frequency.value = 320;
      const gravelGain = ctx.createGain();
      gravelGain.gain.value = 0.0001;
      gravelSrc.connect(gravelFilter);
      gravelFilter.connect(gravelGain);
      gravelGain.connect(master);
      gravelSrc.start();

      engine.ctx = ctx;
      engine.masterGain = master;
      engine.engineOscA = oscA;
      engine.engineOscB = oscB;
      engine.engineGain = engGain;
      engine.screechFilter = screechFilter;
      engine.screechGain = screechGain;
      engine.gravelGain = gravelGain;
      engine.ready = true;
    }

    if (engine.ctx && engine.ctx.state === 'suspended') {
      engine.ctx.resume().catch(() => {});
    }
  }

  function setMuted(mute) {
    engine.muted = Boolean(mute);
    if (engine.masterGain && engine.ctx) {
      engine.masterGain.gain.setTargetAtTime(engine.muted ? 0 : 0.24, engine.ctx.currentTime, 0.03);
    }
  }

  function updateContinuous(car, phase) {
    if (!engine.ready || !engine.ctx || engine.muted) return;
    const now = engine.ctx.currentTime;
    const active = phase === 'racing' || phase === 'countdown';
    if (!active || !car) {
      engine.engineGain.gain.setTargetAtTime(0.0001, now, 0.08);
      engine.screechGain.gain.setTargetAtTime(0.0001, now, 0.05);
      engine.gravelGain.gain.setTargetAtTime(0.0001, now, 0.05);
      return;
    }

    const p = car.physics;
    engine.engineOscA.type = p.engineWave;
    const normRpm =
      phase === 'countdown'
        ? car.launchRpm
        : Math.min(1.18, car.speed / Math.max(1, p.maxSpeed) + (car.isBoosting ? 0.18 : 0));
    const baseFreq = p.engineBaseHz + normRpm * p.enginePitchScale;

    engine.engineOscA.frequency.setTargetAtTime(baseFreq, now, 0.04);
    engine.engineOscB.frequency.setTargetAtTime(baseFreq * 2.01, now, 0.04);
    engine.engineGain.gain.setTargetAtTime(0.16 + normRpm * 0.14, now, 0.05);

    const screechTarget =
      phase === 'racing' && car.isDrifting ? Math.min(0.22, 0.05 + car.slipRatio * 0.18) : 0.0001;
    engine.screechFilter.frequency.setTargetAtTime(1180 + car.slipRatio * 480, now, 0.04);
    engine.screechGain.gain.setTargetAtTime(screechTarget, now, 0.04);

    const gravelTarget =
      phase === 'racing' && car.surface === 'gravel' && car.speed > 50
        ? Math.min(0.28, (car.speed / 350) * 0.28)
        : 0.0001;
    engine.gravelGain.gain.setTargetAtTime(gravelTarget, now, 0.05);
  }

  function playTone(freq, duration, type = 'sine', volume = 0.2, endFreq = null) {
    if (!engine.ready || !engine.ctx || engine.muted) return;
    const now = engine.ctx.currentTime;
    const osc = engine.ctx.createOscillator();
    const gain = engine.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(engine.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playCountdownLight(lightIndex) {
    playTone(440 + lightIndex * 32, 0.13, 'triangle', 0.22);
  }

  function playLightsOut() {
    playTone(880, 0.34, 'triangle', 0.28, 1040);
    playTone(660, 0.28, 'sine', 0.18);
  }

  function playScrape(intensity = 0.6) {
    playTone(260 + intensity * 180, 0.11, 'sawtooth', 0.14 * intensity, 95);
  }

  function playApexChime() {
    playTone(680, 0.12, 'triangle', 0.15, 920);
  }

  function playLapChime(isFinal = false) {
    playTone(isFinal ? 740 : 620, 0.16, 'triangle', 0.22);
    setTimeout(() => playTone(isFinal ? 988 : 830, 0.24, 'triangle', 0.22), 110);
  }

  function playFinishFanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((note, idx) => {
      setTimeout(() => playTone(note, 0.28, 'triangle', 0.22), idx * 95);
    });
  }

  return {
    ensureStarted,
    setMuted,
    updateContinuous,
    playCountdownLight,
    playLightsOut,
    playScrape,
    playApexChime,
    playLapChime,
    playFinishFanfare,
  };
}
