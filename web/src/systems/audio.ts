import type { TimePhase } from '../types/game';

interface StepPattern {
  stepMs: number;
  filterHz: number;
  chords: number[][];
  bass: (number | null)[];
  melody: (number | null)[];
  perc: ('k' | 's' | 'h' | null)[];
}

// 16 steps = 2 bars of 8th notes per chord cycle, repeated across 4 chords (64 steps total)
const PHASE_MUSIC: Record<TimePhase, StepPattern> = {
  // Pagi Cerah (~114 BPM): Kalimba ceria, bas ringan, dan ketukan kayu pagi
  morning: {
    stepMs: 262,
    filterHz: 4200,
    chords: [
      [523.25, 659.25, 783.99], // C
      [392.0, 493.88, 587.33],  // G
      [440.0, 523.25, 659.25],  // Am
      [349.23, 440.0, 523.25],  // F
    ],
    bass: [
      130.81, null, null, 196.0, null, null, 130.81, null,
      98.0,   null, null, 146.83, null, null, 98.0,   null,
      110.0,  null, null, 164.81, null, null, 110.0,  null,
      87.31,  null, null, 130.81, null, null, 98.0,   null,
    ],
    melody: [
      523.25, null, 659.25, 783.99, null, 880.0, 783.99, 659.25,
      587.33, null, 659.25, 783.99, null, 587.33, 493.88, null,
      523.25, 659.25, 880.0, null, 783.99, 659.25, 523.25, null,
      440.0,  null, 523.25, 659.25, 783.99, null, 659.25, 587.33,
    ],
    perc: [
      'k', 'h', 's', 'h', 'k', 'h', 's', 'h',
      'k', 'h', 's', 'h', 'k', 's', 'h', 'h',
    ],
  },

  // Siang Petualangan (~122 BPM): Marimba pulau tropis + ritme ceria
  day: {
    stepMs: 245,
    filterHz: 4800,
    chords: [
      [523.25, 659.25, 783.99], // C
      [349.23, 440.0, 523.25],  // F
      [392.0, 493.88, 587.33],  // G
      [523.25, 659.25, 880.0],  // C6
    ],
    bass: [
      130.81, null, 196.0, null, 130.81, null, 196.0, 164.81,
      87.31,  null, 130.81, null, 87.31, null, 130.81, 146.83,
      98.0,   null, 146.83, null, 98.0,  null, 146.83, 196.0,
      130.81, null, 196.0, null, 130.81, 164.81, 196.0, null,
    ],
    melody: [
      783.99, null, 659.25, 523.25, 659.25, null, 783.99, 1046.5,
      880.0,  null, 783.99, 659.25, 523.25, null, 659.25, null,
      587.33, 659.25, 783.99, null, 880.0, 783.99, 659.25, 587.33,
      523.25, null, 659.25, 783.99, 1046.5, null, 880.0, 783.99,
    ],
    perc: [
      'k', 'h', 's', 'h', 'k', 'k', 's', 'h',
      'k', 'h', 's', 'h', 'k', 'h', 's', 's',
    ],
  },

  // Senja Hangat (~96 BPM): Electric piano lo-fi hangat & santai
  golden_hour: {
    stepMs: 312,
    filterHz: 2600,
    chords: [
      [349.23, 440.0, 523.25, 659.25], // Fmaj7
      [329.63, 392.0, 493.88, 587.33], // Em7
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
    ],
    bass: [
      87.31,  null, null, 130.81, null, null, 87.31, null,
      82.41,  null, null, 123.47, null, null, 82.41, null,
      73.42,  null, null, 110.0,  null, null, 73.42, null,
      65.41,  null, null, 98.0,   null, 110.0, 123.47, null,
    ],
    melody: [
      659.25, null, 587.33, 523.25, null, 440.0, 523.25, null,
      587.33, null, 493.88, 392.0,  null, 493.88, 587.33, null,
      523.25, null, 440.0,  392.0,  null, 440.0, 523.25, 587.33,
      493.88, null, 392.0,  null,   523.25, null, null, null,
    ],
    perc: [
      'k', null, 'h', null, 's', null, 'h', null,
      'k', null, 'h', 'k',  's', null, 'h', null,
    ],
  },

  // Malam Tenang (~78 BPM): Kotak musik & harpa berbintang yang lembut
  night: {
    stepMs: 385,
    filterHz: 2200,
    chords: [
      [440.0, 523.25, 659.25, 987.77], // Am9
      [349.23, 440.0, 523.25, 659.25], // Fmaj7
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [392.0, 493.88, 587.33, 659.25], // G6
    ],
    bass: [
      110.0, null, null, null, 164.81, null, null, null,
      87.31, null, null, null, 130.81, null, null, null,
      65.41, null, null, null, 98.0,   null, null, null,
      98.0,  null, null, null, 146.83, null, null, null,
    ],
    melody: [
      880.0, null, 659.25, null, 783.99, null, 987.77, null,
      659.25, null, 523.25, null, 659.25, null, 880.0, null,
      783.99, null, 659.25, null, 523.25, null, 493.88, null,
      587.33, null, 659.25, null, 783.99, null, null, null,
    ],
    perc: [
      null, null, 'h', null, null, null, null, null,
      null, null, 'h', null, null, null, 'h', null,
    ],
  },
};

/**
 * Child-Friendly Web Audio API Synthesizer + Adaptive Time-of-Day BGM + Web Speech TTS.
 * Zero harsh buzzers on wrong answers (only gentle wooden `plop` / `hmm`).
 */
class AudioEngine {
  private ctx: AudioContext | null = null;
  private bgmBus: GainNode | null = null;
  private bgmFilter: BiquadFilterNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private bgmEnabled = true;
  private sfxEnabled = true;
  private phase: TimePhase = 'day';
  private bgmTimer: number | null = null;
  private stepIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    if (!this.bgmBus || !this.bgmFilter) {
      this.bgmFilter = this.ctx.createBiquadFilter();
      this.bgmFilter.type = 'lowpass';
      this.bgmFilter.frequency.value = PHASE_MUSIC[this.phase].filterHz;
      this.bgmBus = this.ctx.createGain();
      this.bgmBus.gain.value = 0.78;
      this.bgmFilter.connect(this.bgmBus);
      this.bgmBus.connect(this.ctx.destination);
    }
    if (!this.noiseBuf) {
      const len = Math.floor(this.ctx.sampleRate * 0.08);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) {
        ch[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buf;
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && this.bgmEnabled && this.bgmTimer === null) {
      this.startBgmLoop();
    }
  }

  public setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    if (!enabled) {
      this.stopBgmLoop();
    } else if (this.ctx) {
      this.startBgmLoop();
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
  }

  public setTimePhase(phase: TimePhase): void {
    const changed = this.phase !== phase;
    this.phase = phase;
    if (this.ctx && this.bgmFilter) {
      this.bgmFilter.frequency.setTargetAtTime(
        PHASE_MUSIC[phase].filterHz,
        this.ctx.currentTime,
        0.15
      );
    }
    if (changed && this.bgmEnabled && this.bgmTimer !== null) {
      this.stepIndex = 0;
      this.stopBgmLoop();
      this.startBgmLoop();
    }
  }

  private startBgmLoop(): void {
    if (this.bgmTimer !== null || !this.bgmEnabled) return;
    const pattern = PHASE_MUSIC[this.phase];

    const tick = () => {
      if (!this.bgmEnabled || !this.ctx || !this.bgmFilter || this.ctx.state !== 'running') return;
      const ctx = this.ctx;
      const dest = this.bgmFilter;
      const pat = PHASE_MUSIC[this.phase];
      const step = this.stepIndex % 32;
      const localStep = this.stepIndex % 8;
      const chordIdx = Math.floor(step / 8) % pat.chords.length;
      const now = ctx.currentTime + 0.015;

      // 1. Warm Chord Pluck / Pad on bar start (and playful off-beat stab in day/morning)
      if (localStep === 0 || ((this.phase === 'day' || this.phase === 'morning') && localStep === 5)) {
        const chord = pat.chords[chordIdx];
        const isStab = localStep === 5;
        const chordDur = this.phase === 'night' ? 1.4 : isStab ? 0.22 : 0.85;
        const chordPeak = this.phase === 'night' ? 0.016 : isStab ? 0.018 : 0.024;
        const chordWave: OscillatorType = this.phase === 'golden_hour' || this.phase === 'night' ? 'sine' : 'triangle';
        chord.forEach((f) => {
          this.playBgmVoice(ctx, dest, f, now, chordDur, chordPeak, chordWave);
        });
      }

      // 2. Bouncy Bassline
      const bassFreq = pat.bass[step];
      if (bassFreq) {
        const bassDur = this.phase === 'night' ? 0.65 : 0.28;
        const bassPeak = this.phase === 'night' ? 0.04 : 0.065;
        this.playBgmVoice(ctx, dest, bassFreq, now, bassDur, bassPeak, 'triangle');
      }

      // 3. Lead Melody (Kalimba / Marimba / Rhodes / Music Box)
      const melFreq = pat.melody[step];
      if (melFreq) {
        if (this.phase === 'night') {
          this.playBgmVoice(ctx, dest, melFreq, now, 0.72, 0.032, 'sine');
          this.playBgmVoice(ctx, dest, melFreq * 2, now, 0.35, 0.01, 'sine');
        } else if (this.phase === 'golden_hour') {
          this.playBgmVoice(ctx, dest, melFreq, now, 0.48, 0.036, 'sine');
          this.playBgmVoice(ctx, dest, melFreq * 1.003, now, 0.42, 0.018, 'triangle');
        } else {
          this.playBgmVoice(ctx, dest, melFreq, now, 0.26, 0.045, 'triangle');
          this.playBgmVoice(ctx, dest, melFreq * 2, now, 0.12, 0.014, 'sine');
        }
      }

      // 4. Soft Percussion Groove (Kick / Woodblock Rim / Brushed Shaker)
      const hit = pat.perc[step % pat.perc.length];
      if (hit) {
        this.playBgmPerc(ctx, dest, hit, now, this.phase);
      }

      this.stepIndex += 1;
    };

    tick();
    this.bgmTimer = window.setInterval(tick, pattern.stepMs);
  }

  private playBgmVoice(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    start: number,
    dur: number,
    peak: number,
    type: OscillatorType
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  private playBgmPerc(
    ctx: AudioContext,
    dest: AudioNode,
    hit: 'k' | 's' | 'h',
    start: number,
    phase: TimePhase
  ): void {
    if (hit === 'k') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, start);
      osc.frequency.exponentialRampToValueAtTime(46, start + 0.09);
      const peak = phase === 'golden_hour' ? 0.055 : 0.075;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(start);
      osc.stop(start + 0.13);
      return;
    }

    if (hit === 's' && (phase === 'morning' || phase === 'day')) {
      // Soft wooden clave / marimba click
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const pitch = phase === 'morning' ? 760 : 640;
      osc.frequency.setValueAtTime(pitch, start);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.72, start + 0.045);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.026, start + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.055);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(start);
      osc.stop(start + 0.07);
      return;
    }

    // Soft filtered shaker / brush
    if (!this.noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = phase === 'night' ? 4200 : 5400;
    bp.Q.value = 1.6;
    const gain = ctx.createGain();
    const peak = phase === 'night' ? 0.006 : hit === 's' ? 0.018 : 0.011;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.048);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(dest);
    src.start(start);
    src.stop(start + 0.06);
  }

  private stopBgmLoop(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public playSfx(cue: string): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    switch (cue) {
      case 'pop':
        this.playSweep(ctx, 480, 780, 0.09, 0.14, 'sine');
        break;
      case 'boing':
        this.playSweep(ctx, 240, 620, 0.24, 0.18, 'triangle');
        break;
      case 'coin':
        this.playSweep(ctx, 880, 1318.5, 0.14, 0.14, 'sine');
        break;
      case 'chime':
        this.playChord(ctx, [523.25, 659.25, 783.99], 0.34, 0.12, 'triangle');
        break;
      case 'sparkle':
        this.playChord(ctx, [783.99, 1046.5, 1318.5], 0.32, 0.10, 'sine');
        break;
      case 'fanfare':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this.playNoteAt(ctx, f, now + idx * 0.09, 0.34, 0.13, 'triangle');
        });
        break;
      case 'plop':
      case 'hmm':
        // Gentle non-punitive soft wooden plop
        this.playSweep(ctx, 300, 205, 0.16, 0.12, 'sine');
        break;
      default:
        this.playSweep(ctx, 500, 720, 0.08, 0.12, 'sine');
    }
  }

  public playTone(freq: number, dur = 0.26): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoteAt(ctx, freq, now, dur, 0.14, 'triangle');
    this.playNoteAt(ctx, freq * 2, now, dur * 0.55, 0.04, 'sine');
  }

  private playSweep(
    ctx: AudioContext,
    startHz: number,
    endHz: number,
    dur: number,
    peak: number,
    type: OscillatorType
  ): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private playChord(
    ctx: AudioContext,
    freqs: number[],
    dur: number,
    peak: number,
    type: OscillatorType
  ): void {
    const now = ctx.currentTime;
    freqs.forEach((f) => this.playNoteAt(ctx, f, now, dur, peak / freqs.length, type));
  }

  private playNoteAt(
    ctx: AudioContext,
    freq: number,
    start: number,
    dur: number,
    peak: number,
    type: OscillatorType
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  public speakText(text: string): void {
    if (!text) return;
    this.playSfx('pop');
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'id-ID';
      utter.rate = 0.96;
      utter.pitch = 1.06;
      window.speechSynthesis.speak(utter);
    } catch {
      // Gracefully ignore browser speech restrictions
    }
  }

  public stopSpeech(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Gracefully ignore browser speech restrictions
    }
  }
}

export const audioEngine = new AudioEngine();
