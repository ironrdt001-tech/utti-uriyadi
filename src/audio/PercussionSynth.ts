import { createPanNode } from './audioUtils';

interface CrowdBedNodes {
  ctx: AudioContext;
  source: AudioBufferSourceNode;
  lfo: OscillatorNode;
  gain: GainNode;
}

/**
 * Procedural Web Audio synthesizer for South Indian Parai/Dappu percussion,
 * gentle outdoor courtyard crowd murmur ambience, and one-shot festival SFX.
 * ZERO external audio files required.
 */
export class PercussionSynth {
  private noiseBuffer: AudioBuffer | null = null;
  private crowdBed: CrowdBedNodes | null = null;
  private beatTimer = 0;
  private beatStep = 0;
  private lastFillPattern = -1;

  /** Resets the drum groove timer at round start. */
  public resetDrum(): void {
    this.beatTimer = 0.15;
    this.beatStep = 0;
  }

  /**
   * Maintains a subtle, warm outdoor courtyard crowd murmur bed (stereo pink
   * noise shaped by vocal-formant filters + gentle LFO swell) so human voices
   * live inside a real street atmosphere instead of sterile silence.
   */
  public updateCrowdBed(
    ctx: AudioContext,
    dest: AudioNode,
    targetGain: number
  ): void {
    if (!this.crowdBed || this.crowdBed.ctx !== ctx) {
      if (targetGain <= 0.0005) return;
      this.crowdBed = this.startCrowdBed(ctx, dest);
    }
    this.crowdBed.gain.gain.setTargetAtTime(
      Math.max(0, targetGain),
      ctx.currentTime,
      0.18
    );
  }

  /** Cleanly stops and releases the procedural crowd bed loop. */
  public dispose(): void {
    if (!this.crowdBed) return;
    try {
      this.crowdBed.source.stop();
      this.crowdBed.lfo.stop();
      this.crowdBed.gain.disconnect();
    } catch {
      // Ignore already-stopped nodes.
    }
    this.crowdBed = null;
  }

  /**
   * Advances the accelerating Parai/Dappu drum pulse during `PLAYING`.
   * Tempo climbs smoothly from ~94 BPM at round start up to ~168 BPM near 0s.
   */
  public updateDrum(
    ctx: AudioContext,
    dest: AudioNode,
    dt: number,
    timeRemaining: number,
    durationSeconds: number,
    gainScale = 1
  ): void {
    const urgency = Math.max(
      0,
      Math.min(1, 1 - timeRemaining / Math.max(1, durationSeconds))
    );
    const bpm = 94 + urgency * urgency * 74;
    const stepDuration = 60 / bpm / 2;

    this.beatTimer -= dt;
    if (this.beatTimer > 0) return;
    this.beatTimer = Math.max(0.04, this.beatTimer + stepDuration);

    const now = ctx.currentTime;
    const step = this.beatStep % 8;
    this.beatStep += 1;

    if (step === 0 || step === 3 || step === 6) {
      const accent = step === 0 ? 1.0 : 0.72;
      this.triggerParaiBody(
        ctx,
        dest,
        now,
        accent * (0.24 + urgency * 0.14) * gainScale
      );
    }
    if (step === 2 || step === 4 || step === 7) {
      this.triggerParaiSnap(ctx, dest, now, (0.08 + urgency * 0.06) * gainScale);
    }
  }

  /** Swirling filtered noise whoosh for the 1.2s 3x spin intro. */
  public playSpinWhoosh(ctx: AudioContext, dest: AudioNode): void {
    const buf = this.getNoiseBuffer(ctx);
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.6;
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(920, now + 0.35);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.75);
    filter.frequency.exponentialRampToValueAtTime(640, now + 1.05);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

    src.connect(filter).connect(gain).connect(dest);
    src.start(now);
    src.stop(now + 1.18);
  }

  /** Snappy bamboo stick upward air whoosh (130ms). */
  public playStickWhoosh(ctx: AudioContext, dest: AudioNode): void {
    const buf = this.getNoiseBuffer(ctx);
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.2;
    filter.frequency.setValueAtTime(290, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + 0.055);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.15);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    src.connect(filter).connect(gain).connect(dest);
    src.start(now);
    src.stop(now + 0.17);
  }

  /** Cold wet turmeric water splash ("Chhapp!") + bubbly droplets. */
  public playTurmericSplash(ctx: AudioContext, dest: AudioNode): void {
    const buf = this.getNoiseBuffer(ctx);
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.85;
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(480, now + 0.28);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    src.connect(filter).connect(gain).connect(dest);
    src.start(now);
    src.stop(now + 0.34);

    const freqs = [460, 690, 920, 1180];
    freqs.forEach((base, idx) => {
      const t = now + 0.04 + idx * 0.045;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.65, t + 0.06);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.075, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(g).connect(dest);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  }

  /** Assassin's Creed Eagle Vision golden sonar pulse chime. */
  public playEagleVision(ctx: AudioContext, dest: AudioNode): void {
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118, now);
    sub.frequency.exponentialRampToValueAtTime(44, now + 0.55);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.34, now + 0.025);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    sub.connect(subGain).connect(dest);
    sub.start(now);
    sub.stop(now + 0.65);

    const harmonics = [523.25, 783.99, 1046.5, 1567.98];
    harmonics.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.018);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.015, now + 0.62);
      const peak = 0.14 / (idx + 1);
      g.gain.setValueAtTime(0.001, now + idx * 0.018);
      g.gain.linearRampToValueAtTime(peak, now + 0.04 + idx * 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
      osc.connect(g).connect(dest);
      osc.start(now + idx * 0.018);
      osc.stop(now + 0.72);
    });
  }

  /** Subtle shimmering gold-coin jingle tail triggered after pot impact. */
  public playCoinJingleTail(
    ctx: AudioContext,
    dest: AudioNode,
    startTime: number
  ): void {
    const coinNotes = [2637, 3136, 3520, 4186, 4698];
    coinNotes.forEach((freq, idx) => {
      const t = startTime + idx * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.07, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(g).connect(dest);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  /**
   * Terracotta clay pot shatter + gold coin jingles + procedural fallbacks
   * (skipped automatically when the matching real MP3 buffer is loaded).
   */
  public playPotShatter(
    ctx: AudioContext,
    dest: AudioNode,
    hasLiveCrowdRoar = false,
    hasLiveCelebrationDrums = false,
    hasLivePotShatter = false
  ): void {
    const buf = this.getNoiseBuffer(ctx);
    const now = ctx.currentTime;

    if (!hasLivePotShatter) {
      // Fallback procedural ceramic crack impulse.
      const crack = ctx.createBufferSource();
      crack.buffer = buf;
      const crackFilter = ctx.createBiquadFilter();
      crackFilter.type = 'highpass';
      crackFilter.frequency.value = 1100;
      const crackGain = ctx.createGain();
      crackGain.gain.setValueAtTime(0.34, now);
      crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      crack.connect(crackFilter).connect(crackGain).connect(dest);
      crack.start(now);
      crack.stop(now + 0.24);

      this.triggerParaiBody(ctx, dest, now, 0.3);

      for (let i = 0; i < 6; i += 1) {
        const t = now + 0.03 + i * 0.038 + Math.random() * 0.025;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        const f = 920 + Math.random() * 1750;
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.78, t + 0.07);
        g.gain.setValueAtTime(0.085, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
        osc.connect(g).connect(dest);
        osc.start(t);
        osc.stop(t + 0.09);
      }
    }

    // Subtle spinning gold-coin jingle tail (t+110ms) pairs nicely with real shatter.
    this.playCoinJingleTail(ctx, dest, now + 0.11);

    // Fallback procedural Parai celebration fill when real celebration drums MP3 isn't loaded.
    if (!hasLiveCelebrationDrums) {
      let patternIdx = Math.floor(Math.random() * 3);
      if (patternIdx === this.lastFillPattern) {
        patternIdx = (patternIdx + 1) % 3;
      }
      this.lastFillPattern = patternIdx;

      const fills: Array<Array<{ offset: number; body: number; snap: number }>> = [
        // Pattern 0: Rapid Escalating Roll
        [
          { offset: 0.08, body: 0.22, snap: 0.07 },
          { offset: 0.22, body: 0.18, snap: 0.08 },
          { offset: 0.35, body: 0.2, snap: 0.08 },
          { offset: 0.47, body: 0.0, snap: 0.09 },
          { offset: 0.58, body: 0.23, snap: 0.08 },
          { offset: 0.68, body: 0.2, snap: 0.09 },
          { offset: 0.77, body: 0.22, snap: 0.09 },
          { offset: 0.86, body: 0.0, snap: 0.1 },
          { offset: 0.94, body: 0.24, snap: 0.1 },
          { offset: 1.02, body: 0.22, snap: 0.1 },
          { offset: 1.1, body: 0.24, snap: 0.11 },
          { offset: 1.18, body: 0.2, snap: 0.11 },
          { offset: 1.26, body: 0.25, snap: 0.11 },
          { offset: 1.35, body: 0.24, snap: 0.12 },
          { offset: 1.47, body: 0.27, snap: 0.12 },
          { offset: 1.6, body: 0.3, snap: 0.13 },
        ],
        // Pattern 1: Syncopated Street Double-Time
        [
          { offset: 0.08, body: 0.25, snap: 0.08 },
          { offset: 0.16, body: 0.0, snap: 0.1 },
          { offset: 0.24, body: 0.0, snap: 0.09 },
          { offset: 0.33, body: 0.24, snap: 0.08 },
          { offset: 0.42, body: 0.0, snap: 0.1 },
          { offset: 0.5, body: 0.21, snap: 0.07 },
          { offset: 0.58, body: 0.0, snap: 0.11 },
          { offset: 0.68, body: 0.25, snap: 0.09 },
          { offset: 0.77, body: 0.0, snap: 0.1 },
          { offset: 0.86, body: 0.22, snap: 0.08 },
          { offset: 0.95, body: 0.0, snap: 0.11 },
          { offset: 1.03, body: 0.0, snap: 0.1 },
          { offset: 1.12, body: 0.26, snap: 0.09 },
          { offset: 1.24, body: 0.21, snap: 0.11 },
          { offset: 1.38, body: 0.24, snap: 0.11 },
          { offset: 1.58, body: 0.3, snap: 0.13 },
        ],
        // Pattern 2: Punchy 3-Hit Finale Cadence
        [
          { offset: 0.09, body: 0.27, snap: 0.09 },
          { offset: 0.26, body: 0.0, snap: 0.11 },
          { offset: 0.38, body: 0.25, snap: 0.08 },
          { offset: 0.54, body: 0.2, snap: 0.1 },
          { offset: 0.64, body: 0.0, snap: 0.1 },
          { offset: 0.76, body: 0.26, snap: 0.09 },
          { offset: 0.92, body: 0.0, snap: 0.11 },
          { offset: 1.02, body: 0.22, snap: 0.1 },
          { offset: 1.18, body: 0.28, snap: 0.11 },
          { offset: 1.38, body: 0.29, snap: 0.12 },
          { offset: 1.58, body: 0.32, snap: 0.14 },
        ],
      ];

      for (const hit of fills[patternIdx]) {
        const t = now + 0.08 + hit.offset;
        if (hit.body > 0) this.triggerParaiBody(ctx, dest, t, hit.body * 0.85);
        if (hit.snap > 0) this.triggerParaiSnap(ctx, dest, t, hit.snap * 0.85);
      }
    }

    // 30% chance of a soft festive crowd-whistle chirp after the lead cheer onset.
    if (Math.random() < 0.3) {
      this.playCrowdWhistle(ctx, dest, now + 0.28 + Math.random() * 0.1);
    }

    // Procedural stereo applause/cheer fallback when live crowd-roar MP3 is absent.
    if (!hasLiveCrowdRoar) {
      for (const [pan, freq, peak] of [
        [-0.55, 840, 0.11],
        [0.55, 1180, 0.1],
      ] as const) {
        const swell = ctx.createBufferSource();
        swell.buffer = buf;
        swell.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 0.75;
        filter.frequency.setValueAtTime(freq * 0.8, now + 0.18);
        filter.frequency.linearRampToValueAtTime(freq * 1.18, now + 0.88);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + 0.18);
        g.gain.linearRampToValueAtTime(peak, now + 0.45);
        g.gain.setValueAtTime(peak * 0.9, now + 1.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.82);

        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'triangle';
        lfo.frequency.value = pan < 0 ? 7.4 : 8.1;
        lfoGain.gain.value = 0.028;
        lfo.connect(lfoGain).connect(g.gain);

        const panner = createPanNode(ctx, pan);
        swell.connect(filter).connect(g).connect(panner).connect(dest);
        swell.start(now + 0.18);
        swell.stop(now + 1.85);
        lfo.start(now + 0.18);
        lfo.stop(now + 1.85);
      }
    }
  }

  /** Quick festive high street crowd-whistle chirp. */
  private playCrowdWhistle(
    ctx: AudioContext,
    dest: AudioNode,
    startTime: number
  ): void {
    const pan = Math.random() < 0.5 ? -0.55 : 0.55;
    const panner = createPanNode(ctx, pan);
    panner.connect(dest);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1850, startTime);
    osc.frequency.exponentialRampToValueAtTime(2650, startTime + 0.11);
    osc.frequency.exponentialRampToValueAtTime(2200, startTime + 0.21);
    osc.frequency.exponentialRampToValueAtTime(2950, startTime + 0.34);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, startTime);
    g.gain.linearRampToValueAtTime(0.06, startTime + 0.03);
    g.gain.setValueAtTime(0.052, startTime + 0.24);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.37);

    osc.connect(g).connect(panner);
    osc.start(startTime);
    osc.stop(startTime + 0.38);

    // Subtle airy breath noise reinforcing the whistle tone.
    const breath = ctx.createBufferSource();
    breath.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 6.0;
    bp.frequency.setValueAtTime(2200, startTime);
    bp.frequency.exponentialRampToValueAtTime(2800, startTime + 0.34);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.001, startTime);
    bg.gain.linearRampToValueAtTime(0.032, startTime + 0.04);
    bg.gain.exponentialRampToValueAtTime(0.001, startTime + 0.36);

    breath.connect(bp).connect(bg).connect(panner);
    breath.start(startTime);
    breath.stop(startTime + 0.38);
  }

  /** Hollow decoy pot thud + dry straw poof + dull downward sting. */
  public playDecoyHit(ctx: AudioContext, dest: AudioNode): void {
    const buf = this.getNoiseBuffer(ctx);
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.16);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g).connect(dest);
    osc.start(now);
    osc.stop(now + 0.24);

    const straw = ctx.createBufferSource();
    straw.buffer = buf;
    const sf = ctx.createBiquadFilter();
    sf.type = 'bandpass';
    sf.Q.value = 1.6;
    sf.frequency.setValueAtTime(2400, now);
    sf.frequency.exponentialRampToValueAtTime(950, now + 0.32);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.24, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    straw.connect(sf).connect(sg).connect(dest);
    straw.start(now);
    straw.stop(now + 0.36);

    const sting = ctx.createOscillator();
    const stg = ctx.createGain();
    sting.type = 'sawtooth';
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 600;
    sting.frequency.setValueAtTime(260, now + 0.08);
    sting.frequency.exponentialRampToValueAtTime(165, now + 0.36);
    stg.gain.setValueAtTime(0.001, now + 0.08);
    stg.gain.linearRampToValueAtTime(0.11, now + 0.11);
    stg.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    sting.connect(lp).connect(stg).connect(dest);
    sting.start(now + 0.08);
    sting.stop(now + 0.42);
  }

  /** Soft whiff stinger when a swing misses the pot. */
  public playWhiff(ctx: AudioContext, dest: AudioNode): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.14);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.1, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(g).connect(dest);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  /** Gentle stereo-panned fallback chirp when a voice buffer isn't ready yet. */
  public playCrowdShout(ctx: AudioContext, dest: AudioNode, pan: number): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const panner = createPanNode(ctx, Math.max(-0.85, Math.min(0.85, pan)));

    osc.type = 'triangle';
    const base = 360 + Math.random() * 140;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.28, now + 0.065);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.042, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(g).connect(panner).connect(dest);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /** Subtle click-stamp cue when tuning out a faction. */
  public playTuneOut(ctx: AudioContext, dest: AudioNode): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.09);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g).connect(dest);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  private startCrowdBed(ctx: AudioContext, dest: AudioNode): CrowdBedNodes {
    const length = Math.floor(ctx.sampleRate * 3);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

    // Independent stereo Paul Kellet pink noise for natural outdoor murmur.
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const formantLow = ctx.createBiquadFilter();
    formantLow.type = 'bandpass';
    formantLow.frequency.value = 380;
    formantLow.Q.value = 0.9;

    const formantHigh = ctx.createBiquadFilter();
    formantHigh.type = 'bandpass';
    formantHigh.frequency.value = 950;
    formantHigh.Q.value = 1.2;

    const merge = ctx.createGain();
    merge.gain.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    // Gentle 0.35Hz breathing modulation on the murmur level.
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.35;
    lfoDepth.gain.value = 0.012;
    lfo.connect(lfoDepth).connect(gain.gain);

    source.connect(formantLow).connect(merge);
    source.connect(formantHigh).connect(merge);
    merge.connect(gain).connect(dest);

    source.start();
    lfo.start();

    return { ctx, source, lfo, gain };
  }

  private triggerParaiBody(
    ctx: AudioContext,
    dest: AudioNode,
    time: number,
    volume: number
  ): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, time);
    osc.frequency.exponentialRampToValueAtTime(58, time + 0.032);
    osc.frequency.exponentialRampToValueAtTime(22, time + 0.19);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(volume, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.21);
    osc.connect(g).connect(dest);
    osc.start(time);
    osc.stop(time + 0.22);
  }

  private triggerParaiSnap(
    ctx: AudioContext,
    dest: AudioNode,
    time: number,
    volume: number
  ): void {
    const buf = this.getNoiseBuffer(ctx);
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.0;
    filter.frequency.value = 2350;

    const g = ctx.createGain();
    g.gain.setValueAtTime(volume, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

    src.connect(filter).connect(g).connect(dest);
    src.start(time);
    src.stop(time + 0.045);
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = Math.floor(ctx.sampleRate * 1.2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }
}
