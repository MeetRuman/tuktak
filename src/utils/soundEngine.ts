/**
 * Zero-dependency Web Audio API tactile audio engine.
 * Synthesizes authentic mechanical rubber-dome keypad clicks ("tuk")
 * and a tiny non-musical two-tone electronic SMS ping.
 * Zero external files, zero melodies, zero copyright issues.
 */

export type KeySoundVariant = 'num' | 'nav' | 'soft' | 'end';

const STORAGE_KEY = 'tuktak_sound_muted_v1';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private noiseBuffer: AudioBuffer | null = null;

  constructor() {
    this.muted = this.readPersistedMute();
  }

  private readPersistedMute(): boolean {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  private persistMute(muted: boolean): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
    } catch {
      // Ignore storage errors in private browsing modes
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.persistMute(muted);
  }

  public toggleMute(): boolean {
    const next = !this.muted;
    this.setMuted(next);
    return next;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      if (!this.noiseBuffer && this.ctx) {
        const sampleRate = this.ctx.sampleRate;
        const length = Math.floor(sampleRate * 0.025);
        const buffer = this.ctx.createBuffer(1, length, sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          // Fast exponential decay for crisp rubber snap
          const env = Math.pow(1 - i / length, 2.2);
          data[i] = (Math.random() * 2 - 1) * env;
        }
        this.noiseBuffer = buffer;
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  /**
   * Soft tactile rubber-dome button click ("tuk").
   */
  public playKeyClick(variant: KeySoundVariant = 'num'): void {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;

    // Slight natural frequency nuances by physical key type
    const pitchMap: Record<KeySoundVariant, { freq: number; filter: number }> =
      {
        num: { freq: 215, filter: 1900 },
        nav: { freq: 245, filter: 2250 },
        soft: { freq: 270, filter: 2400 },
        end: { freq: 185, filter: 1650 },
      };
    const { freq, filter } = pitchMap[variant];

    try {
      // 1. Subtle physical dome thump
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(72, now + 0.022);

      oscGain.gain.setValueAtTime(0.085, now);
      oscGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.024);

      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.026);

      // 2. Crisp micro-switch tactile snap
      if (this.noiseBuffer) {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;

        const bandpass = ctx.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.setValueAtTime(filter, now);
        bandpass.Q.setValueAtTime(2.6, now);

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.07, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.016);

        noise.connect(bandpass);
        bandpass.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.018);
      }
    } catch {
      // Fail silently if browser blocks audio scheduling
    }
  }

  /**
   * Tiny classic non-musical two-tone electronic SMS alert ping.
   * Returns true if audio played, false if muted or waiting for user gesture.
   */
  public playMessageAlert(): boolean {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return false;

    const now = ctx.currentTime;

    const schedulePulse = (startOffset: number, freq: number, dur: number) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      // Soft piezo square-ish feel rounded through lowpass
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + startOffset);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3400, now + startOffset);

      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.linearRampToValueAtTime(0.065, now + startOffset + 0.007);
      gain.gain.setValueAtTime(0.055, now + startOffset + dur - 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.005);
    };

    try {
      // Classic short electronic double-beep (non-melodic notification ping)
      schedulePulse(0, 1760, 0.062);
      schedulePulse(0.095, 2217, 0.088);
      return true;
    } catch {
      return false;
    }
  }
}

export const soundEngine = new SoundEngine();

/**
 * Gentle mobile haptic tick when supported.
 */
export function triggerHaptic(durationMs = 10): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(durationMs);
    }
  } catch {
    // Ignore unsupported platforms
  }
}
