import type { TimePhase } from '../types/game';

/**
 * Child-Friendly Web Audio API Synthesizer + Adaptive Time-of-Day BGM + Web Speech TTS.
 * Zero harsh buzzers on wrong answers (only gentle wooden `plop` / `hmm`).
 */
class AudioEngine {
  private ctx: AudioContext | null = null;
  private bgmEnabled = true;
  private sfxEnabled = true;
  private phase: TimePhase = 'day';
  private bgmTimer: number | null = null;
  private noteIndex = 0;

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
    this.phase = phase;
  }

  private startBgmLoop(): void {
    if (this.bgmTimer !== null || !this.bgmEnabled) return;
    // Gentle pentatonic wooden-toy arpeggio adapted to time of day
    const scales: Record<TimePhase, number[]> = {
      morning: [523.25, 587.33, 659.25, 783.99, 880.0, 659.25], // Kalimba bright
      day: [440.0, 523.25, 587.33, 659.25, 783.99, 587.33], // Marimba warm
      golden_hour: [392.0, 493.88, 587.33, 659.25, 587.33, 493.88], // Electric piano
      night: [523.25, 659.25, 783.99, 987.77, 783.99, 659.25], // Lullaby music box
    };
    const tick = () => {
      if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const notes = scales[this.phase];
      const freq = notes[this.noteIndex % notes.length];
      this.noteIndex += 1;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = this.phase === 'night' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      const now = this.ctx.currentTime;
      const peak = this.phase === 'night' ? 0.028 : 0.036;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 1.0);
    };
    this.bgmTimer = window.setInterval(tick, this.phase === 'night' ? 1450 : 1050);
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
