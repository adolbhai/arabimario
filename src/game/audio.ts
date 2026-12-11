import { WorldTheme } from './types';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private stepIdx = 0;
  private musicVolume = 0.45;
  private sfxVolume = 0.7;
  private muted = false;
  private activeTheme: WorldTheme = 'grass';
  private musicRunning = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public setVolumes(music: number, sfx: number) {
    this.musicVolume = Math.max(0, Math.min(1, music));
    this.sfxVolume = Math.max(0, Math.min(1, sfx));
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted() {
    return this.muted;
  }

  public startMusic(theme: WorldTheme) {
    this.activeTheme = theme;
    if (this.musicRunning) return;
    this.musicRunning = true;
    this.stepIdx = 0;

    const melodies: Record<WorldTheme, number[]> = {
      grass: [523.25, 659.25, 783.99, 659.25, 880, 783.99, 659.25, 587.33],
      forest: [392.0, 493.88, 587.33, 493.88, 659.25, 587.33, 493.88, 440.0],
      desert: [440.0, 554.37, 587.33, 659.25, 587.33, 554.37, 440.0, 392.0],
      snow: [587.33, 739.99, 880.0, 739.99, 987.77, 880.0, 739.99, 659.25],
      lava: [293.66, 349.23, 440.0, 415.3, 349.23, 329.63, 293.66, 261.63],
    };

    const tickMusic = () => {
      if (!this.musicRunning) return;
      if (!this.muted && this.musicVolume > 0.02 && this.ctx && this.ctx.state === 'running') {
        const notes = melodies[this.activeTheme];
        const freq = notes[this.stepIdx % notes.length];
        const bass = freq * 0.5;
        this.playTone(freq, 0.14, 'triangle', this.musicVolume * 0.12);
        if (this.stepIdx % 2 === 0) {
          this.playTone(bass, 0.22, 'sine', this.musicVolume * 0.11);
        }
        this.stepIdx += 1;
      }
      this.musicTimer = window.setTimeout(tickMusic, this.activeTheme === 'lava' ? 230 : 270);
    };

    this.musicTimer = window.setTimeout(tickMusic, 220);
  }

  public stopMusic() {
    this.musicRunning = false;
    if (this.musicTimer !== null) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public setTheme(theme: WorldTheme) {
    this.activeTheme = theme;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    endFreq?: number,
    delay = 0
  ) {
    if (this.muted || gainPeak <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
    }

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(gainPeak, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  public playJump() {
    const jitter = 0.96 + Math.random() * 0.08;
    this.playTone(320 * jitter, 0.16, 'square', this.sfxVolume * 0.14, 680 * jitter);
  }

  public playBounce() {
    this.playTone(260, 0.24, 'triangle', this.sfxVolume * 0.22, 880);
  }

  public playLand() {
    this.playTone(130, 0.07, 'sine', this.sfxVolume * 0.12, 70);
  }

  public playCoin() {
    this.playTone(987.77, 0.07, 'square', this.sfxVolume * 0.14);
    this.playTone(1318.51, 0.18, 'square', this.sfxVolume * 0.14, undefined, 0.065);
  }

  public playGem() {
    this.playTone(659.25, 0.09, 'triangle', this.sfxVolume * 0.2);
    this.playTone(880.0, 0.1, 'triangle', this.sfxVolume * 0.2, undefined, 0.08);
    this.playTone(1318.51, 0.24, 'triangle', this.sfxVolume * 0.22, undefined, 0.16);
  }

  public playBlockBump() {
    this.playTone(210, 0.1, 'triangle', this.sfxVolume * 0.18, 120);
  }

  public playHeart() {
    this.playTone(523.25, 0.09, 'sine', this.sfxVolume * 0.2);
    this.playTone(659.25, 0.09, 'sine', this.sfxVolume * 0.2, undefined, 0.08);
    this.playTone(1046.5, 0.22, 'sine', this.sfxVolume * 0.2, undefined, 0.16);
  }

  public playStomp() {
    this.playTone(240, 0.13, 'sawtooth', this.sfxVolume * 0.18, 90);
    this.playTone(520, 0.08, 'triangle', this.sfxVolume * 0.14, 720, 0.04);
  }

  public playHurt() {
    this.playTone(240, 0.24, 'sawtooth', this.sfxVolume * 0.22, 80);
  }

  public playCheckpoint() {
    this.playTone(523.25, 0.1, 'triangle', this.sfxVolume * 0.2);
    this.playTone(659.25, 0.1, 'triangle', this.sfxVolume * 0.2, undefined, 0.09);
    this.playTone(783.99, 0.22, 'triangle', this.sfxVolume * 0.2, undefined, 0.18);
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', this.sfxVolume * 0.22, undefined, idx * 0.11);
    });
  }

  public playGameOver() {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.25, 'sawtooth', this.sfxVolume * 0.16, undefined, idx * 0.14);
    });
  }

  public dispose() {
    this.stopMusic();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
