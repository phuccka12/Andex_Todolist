// Web Audio API Sound Generator for Pentatonic Cascade & Zen Ambient Focus Soundscapes

class SoundEngine {
  private ctx: AudioContext | null = null;
  private currentSource: AudioNode | null = null;
  private gainNode: GainNode | null = null;
  private activeAmbient: 'rain' | 'waves' | 'cafe' | 'off' = 'off';
  private masterVolume: number = 0.2;
  private isMuted: boolean = false;
  private felizPlaying: boolean = false;
  private felizTimer: ReturnType<typeof setTimeout> | null = null;
  private felizMasterGain: GainNode | null = null;
  private felizListeners: Set<(playing: boolean) => void> = new Set();

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted && this.felizPlaying) {
      this.stopFelizNavidadChill();
    }
  }

  public setMasterVolume(percent: number) {
    // 0 to 100 -> 0.0 to 0.4
    this.masterVolume = Math.max(0, Math.min(100, percent)) / 250;
  }

  private initCtx() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Pentatonic notes frequencies (C, D, E, G, A in octave 5)
  private pentatonicFreqs = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

  public playPentatonicChime(freqIndex?: number) {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const freq =
        freqIndex !== undefined
          ? this.pentatonicFreqs[freqIndex % this.pentatonicFreqs.length]
          : this.pentatonicFreqs[Math.floor(Math.random() * this.pentatonicFreqs.length)];

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 1.2);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 1.25);
    } catch {}
  }

  public playSoftClick() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(900, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(320, this.ctx.currentTime + 0.04);

      gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.04);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.05);
    } catch {}
  }

  public stopAmbient() {
    if (this.currentSource) {
      try {
        (this.currentSource as any).stop?.();
        this.currentSource.disconnect();
      } catch {}
      this.currentSource = null;
    }
    this.activeAmbient = 'off';
  }

  public setAmbient(type: 'rain' | 'waves' | 'cafe' | 'off'): 'rain' | 'waves' | 'cafe' | 'off' {
    this.initCtx();
    if (!this.ctx) return 'off';

    if (this.activeAmbient === type || type === 'off') {
      this.stopAmbient();
      return 'off';
    }

    this.stopAmbient();

    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    if (type === 'rain') {
      // Pink noise
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        output[i] *= 0.04;
        b6 = white * 0.115926;
      }
    } else if (type === 'waves') {
      // Ocean waves with slow sinusoidal swells
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99 * b0 + white * 0.05;
        b1 = 0.95 * b1 + white * 0.1;
        b2 = 0.9 * b2 + white * 0.15;
        const swell = (Math.sin((i / bufferSize) * Math.PI * 4) + 1) * 0.5;
        output[i] = (b0 + b1 + b2) * 0.03 * (0.3 + swell * 0.7);
      }
    } else {
      // Cafe ambient murmur
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = white * 0.018;
      }
    }

    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    this.gainNode = this.ctx.createGain();
    this.gainNode.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);

    whiteNoise.connect(this.gainNode);
    this.gainNode.connect(this.ctx.destination);
    whiteNoise.start();

    this.currentSource = whiteNoise;
    this.activeAmbient = type;
    return type;
  }

  public getActiveAmbient() {
    return this.activeAmbient;
  }

  public toggleRainSound(): boolean {
    const res = this.setAmbient(this.activeAmbient === 'rain' ? 'off' : 'rain');
    return res === 'rain';
  }

  public playJingleBells() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;
    try {
      const ctx = this.ctx;
      const start = ctx.currentTime + 0.02;
      // "Jingle bells, jingle bells, jingle all the way" (Key of C: E5=659.25, G5=783.99, C5=523.25, D5=587.33)
      const notes: Array<{ freq: number; offset: number; dur: number }> = [
        { freq: 659.25, offset: 0.0, dur: 0.18 },
        { freq: 659.25, offset: 0.2, dur: 0.18 },
        { freq: 659.25, offset: 0.4, dur: 0.34 },
        { freq: 659.25, offset: 0.8, dur: 0.18 },
        { freq: 659.25, offset: 1.0, dur: 0.18 },
        { freq: 659.25, offset: 1.2, dur: 0.34 },
        { freq: 659.25, offset: 1.6, dur: 0.18 },
        { freq: 783.99, offset: 1.8, dur: 0.18 },
        { freq: 523.25, offset: 2.0, dur: 0.26 },
        { freq: 587.33, offset: 2.28, dur: 0.14 },
        { freq: 659.25, offset: 2.45, dur: 0.55 },
      ];

      for (const n of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, start + n.offset);
        gain.gain.setValueAtTime(0.001, start + n.offset);
        gain.gain.linearRampToValueAtTime(0.16, start + n.offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + n.offset + n.dur + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start + n.offset);
        osc.stop(start + n.offset + n.dur + 0.25);
      }
    } catch {}
  }

  public playSleighSparkle() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;
    try {
      const ctx = this.ctx;
      const start = ctx.currentTime + 0.01;
      [1046.5, 1318.5, 1567.98, 2093.0].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start + idx * 0.08);
        gain.gain.setValueAtTime(0.12, start + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, start + idx * 0.08 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start + idx * 0.08);
        osc.stop(start + idx * 0.08 + 0.48);
      });
    } catch {}
  }

  public isFelizNavidadPlaying(): boolean {
    return this.felizPlaying;
  }

  public subscribeFelizNavidad(listener: (playing: boolean) => void): () => void {
    this.felizListeners.add(listener);
    return () => {
      this.felizListeners.delete(listener);
    };
  }

  private notifyFelizListeners() {
    this.felizListeners.forEach((fn) => {
      try {
        fn(this.felizPlaying);
      } catch {}
    });
  }

  public toggleFelizNavidadChill(): boolean {
    if (this.felizPlaying) {
      this.stopFelizNavidadChill();
      return false;
    }
    this.startFelizNavidadChill();
    return true;
  }

  public stopFelizNavidadChill() {
    this.felizPlaying = false;
    if (this.felizTimer) {
      clearTimeout(this.felizTimer);
      this.felizTimer = null;
    }
    if (this.felizMasterGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.felizMasterGain.gain.cancelScheduledValues(now);
        this.felizMasterGain.gain.setValueAtTime(this.felizMasterGain.gain.value, now);
        this.felizMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.3);
        const oldGain = this.felizMasterGain;
        setTimeout(() => {
          try {
            oldGain.disconnect();
          } catch {}
        }, 380);
      } catch {}
      this.felizMasterGain = null;
    }
    this.notifyFelizListeners();
  }

  public startFelizNavidadChill() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    if (this.felizPlaying) return;
    this.felizPlaying = true;
    this.notifyFelizListeners();

    const ctx = this.ctx;
    const master = ctx.createGain();
    const lpFilter = ctx.createBiquadFilter();
    lpFilter.type = 'lowpass';
    lpFilter.frequency.setValueAtTime(1650, ctx.currentTime);
    lpFilter.Q.setValueAtTime(0.7, ctx.currentTime);

    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 0.45);
    lpFilter.connect(master);
    master.connect(ctx.destination);
    this.felizMasterGain = master;

    // C Major note frequencies (exact verified Feliz Navidad melody & jazz chords)
    const N: Record<string, number> = {
      C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
      C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, 'F#4': 369.99, G4: 392.0, A4: 440.0, B4: 493.88,
      C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99,
    };

    const beat = 0.52; // ~115 BPM upbeat chill lo-fi groove

    // Warm Lo-Fi Electric Piano (Rhodes) voice
    const playRhodes = (freq: number, startTime: number, dur: number, vol = 0.24) => {
      if (!this.felizPlaying || this.felizMasterGain !== master) return;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, startTime);
      osc2.frequency.setValueAtTime(freq * 2, startTime);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.16, startTime);
      osc2.connect(g2);

      osc1.connect(g);
      g2.connect(g);
      g.connect(lpFilter);

      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(vol, startTime + 0.018);
      g.gain.exponentialRampToValueAtTime(vol * 0.45, startTime + dur * 0.55);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur + 0.35);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + dur + 0.4);
      osc2.stop(startTime + dur + 0.4);
    };

    // Soft cozy bossa-nova chord comping
    const playChord = (notes: string[], startTime: number, durBeats: number) => {
      const dur = durBeats * beat;
      notes.forEach((n, idx) => {
        const f = N[n];
        if (!f) return;
        playRhodes(f, startTime + idx * 0.02, dur, idx === 0 ? 0.11 : 0.055);
      });
    };

    // Authentic Feliz Navidad 32-beat C-Major progression: Fmaj7 -> G7 -> Cmaj7 -> Am7
    const chords: Array<{ b: number; notes: string[]; d: number }> = [
      // Chorus: Feliz Navidad (x3) + Prospero ano y felicidad
      { b: 0, notes: ['F3', 'A3', 'C4', 'E4'], d: 3.8 },
      { b: 4, notes: ['G3', 'B3', 'D4', 'F4'], d: 3.8 },
      { b: 8, notes: ['C3', 'E3', 'G3', 'B3'], d: 3.8 },
      { b: 12, notes: ['F3', 'A3', 'C4', 'E4'], d: 1.9 },
      { b: 14, notes: ['G3', 'B3', 'D4', 'F4'], d: 1.9 },
      // Verse: I wanna wish you a Merry Christmas (x3) + From the bottom of my heart
      { b: 16, notes: ['F3', 'A3', 'C4', 'E4'], d: 3.8 },
      { b: 20, notes: ['G3', 'B3', 'D4', 'F4'], d: 3.8 },
      { b: 24, notes: ['C3', 'E3', 'G3', 'B3'], d: 2.0 },
      { b: 26, notes: ['A3', 'C4', 'E4', 'G4'], d: 2.0 },
      { b: 28, notes: ['D3', 'F3', 'A3', 'C4'], d: 1.9 },
      { b: 30, notes: ['G3', 'B3', 'D4', 'F4'], d: 1.9 },
    ];

    const melody: Array<{ b: number; n: string; d: number }> = [
      // 1) "Fe-liz Na-vi-dad" (G4 - C5 - B4 - C5 - A4)
      { b: 0.0, n: 'G4', d: 0.45 },
      { b: 0.5, n: 'C5', d: 0.45 },
      { b: 1.0, n: 'B4', d: 0.45 },
      { b: 1.5, n: 'C5', d: 0.45 },
      { b: 2.0, n: 'A4', d: 1.6 },

      // 2) "Fe-liz Na-vi-dad" (A4 - D5 - C5 - A4 - G4)
      { b: 4.0, n: 'A4', d: 0.45 },
      { b: 4.5, n: 'D5', d: 0.45 },
      { b: 5.0, n: 'C5', d: 0.45 },
      { b: 5.5, n: 'A4', d: 0.45 },
      { b: 6.0, n: 'G4', d: 1.6 },

      // 3) "Fe-liz Na-vi-dad" (G4 - C5 - B4 - C5 - A4)
      { b: 8.0, n: 'G4', d: 0.45 },
      { b: 8.5, n: 'C5', d: 0.45 },
      { b: 9.0, n: 'B4', d: 0.45 },
      { b: 9.5, n: 'C5', d: 0.45 },
      { b: 10.0, n: 'A4', d: 1.4 },

      // 4) "Prós-pe-ro a-ño y fe-li-ci-dad" (F4-A4-A4-G4-G4-A4-G4-F4-E4)
      { b: 11.75, n: 'F4', d: 0.35 },
      { b: 12.15, n: 'A4', d: 0.35 },
      { b: 12.5, n: 'A4', d: 0.4 },
      { b: 13.0, n: 'G4', d: 0.35 },
      { b: 13.4, n: 'G4', d: 0.35 },
      { b: 13.8, n: 'A4', d: 0.35 },
      { b: 14.2, n: 'G4', d: 0.35 },
      { b: 14.6, n: 'F4', d: 0.35 },
      { b: 15.0, n: 'E4', d: 0.85 },

      // 5) "I wan-na wish you a Mer-ry Christ-mas" (E5-E5-E5-E5-D5-C5-C5-A4-A4)
      { b: 16.0, n: 'E5', d: 0.35 },
      { b: 16.4, n: 'E5', d: 0.35 },
      { b: 16.8, n: 'E5', d: 0.35 },
      { b: 17.2, n: 'E5', d: 0.35 },
      { b: 17.6, n: 'D5', d: 0.35 },
      { b: 18.0, n: 'C5', d: 0.35 },
      { b: 18.4, n: 'C5', d: 0.35 },
      { b: 18.8, n: 'A4', d: 0.35 },
      { b: 19.2, n: 'A4', d: 0.6 },

      // 6) "I wan-na wish you a Mer-ry Christ-mas" (D5-D5-D5-D5-C5-A4-G4-F#4-G4)
      { b: 20.0, n: 'D5', d: 0.35 },
      { b: 20.4, n: 'D5', d: 0.35 },
      { b: 20.8, n: 'D5', d: 0.35 },
      { b: 21.2, n: 'D5', d: 0.35 },
      { b: 21.6, n: 'C5', d: 0.35 },
      { b: 22.0, n: 'A4', d: 0.35 },
      { b: 22.4, n: 'G4', d: 0.35 },
      { b: 22.8, n: 'F#4', d: 0.35 },
      { b: 23.2, n: 'G4', d: 0.6 },

      // 7) "I wan-na wish you a Mer-ry Christ-mas" (E5-E5-E5-E5-D5-C5-C5-A4-A4)
      { b: 24.0, n: 'E5', d: 0.35 },
      { b: 24.4, n: 'E5', d: 0.35 },
      { b: 24.8, n: 'E5', d: 0.35 },
      { b: 25.2, n: 'E5', d: 0.35 },
      { b: 25.6, n: 'D5', d: 0.35 },
      { b: 26.0, n: 'C5', d: 0.35 },
      { b: 26.4, n: 'C5', d: 0.35 },
      { b: 26.8, n: 'A4', d: 0.35 },
      { b: 27.2, n: 'A4', d: 0.6 },

      // 8) "From the bot-tom of my heart" (D5-C5-B4-C5-D5-E5-D5-C5)
      { b: 28.0, n: 'D5', d: 0.35 },
      { b: 28.4, n: 'C5', d: 0.35 },
      { b: 28.8, n: 'B4', d: 0.4 },
      { b: 29.3, n: 'C5', d: 0.35 },
      { b: 29.7, n: 'D5', d: 0.4 },
      { b: 30.2, n: 'E5', d: 0.4 },
      { b: 30.7, n: 'D5', d: 0.35 },
      { b: 31.1, n: 'C5', d: 0.85 },
    ];

    const loopDurationSec = 32 * beat;

    const scheduleLoop = () => {
      if (!this.felizPlaying || !this.ctx || this.felizMasterGain !== master) return;
      const start = this.ctx.currentTime + 0.06;

      for (const c of chords) {
        playChord(c.notes, start + c.b * beat, c.d);
      }
      for (const m of melody) {
        const f = N[m.n];
        if (f) playRhodes(f, start + m.b * beat, m.d * beat, 0.24);
      }

      this.felizTimer = setTimeout(scheduleLoop, Math.round(loopDurationSec * 1000) - 60);
    };

    scheduleLoop();
  }
}

export const soundEngine = new SoundEngine();
