'use client';

import type { AudioSettings, StorySpeakerId, WeatherType } from '@/types/game';

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  voiceVolume: 0.9,
  musicVolume: 0.3,
  ambientVolume: 0.4,
  sfxVolume: 0.7,
  useBrowserVoiceFallback: true,
};

const SPEAKER_VOICE_PROFILE: Record<StorySpeakerId, { pitch: number; rate: number }> = {
  narator: { pitch: 0.88, rate: 0.93 },
  player: { pitch: 1.02, rate: 1.02 },
  mentor: { pitch: 0.82, rate: 0.95 },
  owner: { pitch: 0.9, rate: 0.98 },
  customer: { pitch: 1.08, rate: 1.05 },
  coworker: { pitch: 1.06, rate: 1.08 },
  supplier: { pitch: 0.94, rate: 1.02 },
};

// Warm barbershop lo-fi jazz chord progression (Hz)
const LOFI_CHORDS: number[][] = [
  [220.0, 261.63, 329.63, 392.0], // Am7
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [196.0, 246.94, 293.66, 392.0], // G6
  [164.81, 196.0, 246.94, 329.63], // Em7
];

class StoryAudioManager {
  private voiceAudio: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private ambientGain: GainNode | null = null;
  private ambientSrc: AudioBufferSourceNode | null = null;
  private ambientWeather: WeatherType | null = null;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicChordIdx = 0;
  private musicMood: 'calm' | 'busy' | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  stopVoice() {
    if (this.voiceAudio) {
      this.voiceAudio.pause();
      this.voiceAudio.currentTime = 0;
      this.voiceAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
  }

  playVoiceLine(opts: {
    text: string;
    speaker: StorySpeakerId;
    voiceUrl?: string;
    settings: AudioSettings;
    onEnd?: () => void;
  }): 'file' | 'fallback' | 'none' {
    this.stopVoice();
    if (typeof window === 'undefined' || opts.settings.voiceVolume <= 0.01) {
      return 'none';
    }

    if (opts.voiceUrl) {
      try {
        const audio = new Audio(opts.voiceUrl);
        audio.volume = Math.max(0, Math.min(1, opts.settings.voiceVolume));
        audio.onended = () => opts.onEnd?.();
        audio.onerror = () => {
          if (opts.settings.useBrowserVoiceFallback) {
            this.speakFallback(opts.text, opts.speaker, opts.settings.voiceVolume, opts.onEnd);
          }
        };
        this.voiceAudio = audio;
        audio.play().catch(() => {
          if (opts.settings.useBrowserVoiceFallback) {
            this.speakFallback(opts.text, opts.speaker, opts.settings.voiceVolume, opts.onEnd);
          }
        });
        return 'file';
      } catch {
        // continue to fallback
      }
    }

    if (opts.settings.useBrowserVoiceFallback) {
      this.speakFallback(opts.text, opts.speaker, opts.settings.voiceVolume, opts.onEnd);
      return 'fallback';
    }

    return 'none';
  }

  private speakFallback(
    text: string,
    speaker: StorySpeakerId,
    volume: number,
    onEnd?: () => void
  ) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'id-ID';
      const profile = SPEAKER_VOICE_PROFILE[speaker] ?? { pitch: 1, rate: 1 };
      utter.pitch = profile.pitch;
      utter.rate = profile.rate;
      utter.volume = Math.max(0, Math.min(1, volume));
      const voices = window.speechSynthesis.getVoices();
      const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
      if (idVoice) utter.voice = idVoice;
      utter.onend = () => onEnd?.();
      window.speechSynthesis.speak(utter);
    } catch {}
  }

  playDoorChime(volume: number, enabled: boolean) {
    if (!enabled || volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [880, 1174.66].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.12);
        gain.gain.setValueAtTime(0.001, now + i * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.06 * volume, now + i * 0.12 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.12);
        osc.stop(now + i * 0.12 + 0.58);
      });
    } catch {}
  }

  playToolSfx(
    kind: 'clipper' | 'scissors' | 'dryer' | 'sweep' | 'cash',
    volume: number,
    enabled: boolean
  ) {
    if (!enabled || volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      if (kind === 'cash') {
        [1046.5, 1318.51].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.08);
          gain.gain.setValueAtTime(0.08 * volume, now + i * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.28);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.08);
          osc.stop(now + i * 0.08 + 0.3);
        });
        return;
      }

      if (kind === 'clipper') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(115, now);
        osc.frequency.linearRampToValueAtTime(98, now + 0.18);
        gain.gain.setValueAtTime(0.05 * volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.22);
        return;
      }

      const len = Math.floor(ctx.sampleRate * (kind === 'dryer' ? 0.32 : 0.16));
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = kind === 'dryer' ? 'lowpass' : 'bandpass';
      filter.frequency.value = kind === 'scissors' ? 2800 : kind === 'sweep' ? 900 : 620;
      const gain = ctx.createGain();
      gain.gain.value = 0.09 * volume;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    } catch {}
  }

  updateMusic(volume: number, enabled: boolean, mood: 'calm' | 'busy' = 'calm') {
    if (!enabled || volume <= 0.01) {
      this.stopMusic();
      return;
    }
    if (this.musicTimer && this.musicMood === mood) return;
    this.stopMusic();
    this.musicMood = mood;

    const intervalMs = mood === 'busy' ? 2600 : 3800;
    const playChord = () => {
      const ctx = this.ensureContext();
      if (!ctx) return;
      try {
        const chord = LOFI_CHORDS[this.musicChordIdx % LOFI_CHORDS.length];
        this.musicChordIdx += 1;
        const now = ctx.currentTime;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = mood === 'busy' ? 920 : 640;
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.001, now);
        master.gain.linearRampToValueAtTime(0.022 * volume, now + 0.35);
        master.gain.exponentialRampToValueAtTime(0.001, now + intervalMs / 1000 - 0.15);
        filter.connect(master);
        master.connect(ctx.destination);

        chord.forEach((freq) => {
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          osc.connect(filter);
          osc.start(now);
          osc.stop(now + intervalMs / 1000);
        });
      } catch {}
    };

    playChord();
    this.musicTimer = setInterval(playChord, intervalMs);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.musicMood = null;
  }

  updateAmbient(weather: WeatherType, volume: number, enabled: boolean) {
    if (!enabled || volume <= 0.01) {
      this.stopAmbient();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.ambientSrc && this.ambientWeather === weather && this.ambientGain) {
      this.ambientGain.gain.value = (weather === 'rain' ? 0.09 : 0.025) * volume;
      return;
    }

    this.stopAmbient();
    try {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = weather === 'rain' ? 'bandpass' : 'lowpass';
      filter.frequency.value = weather === 'rain' ? 1150 : 280;

      const gain = ctx.createGain();
      gain.gain.value = (weather === 'rain' ? 0.09 : 0.025) * volume;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.ambientSrc = src;
      this.ambientGain = gain;
      this.ambientWeather = weather;
    } catch {}
  }

  stopAmbient() {
    if (this.ambientSrc) {
      try {
        this.ambientSrc.stop();
        this.ambientSrc.disconnect();
      } catch {}
      this.ambientSrc = null;
    }
    if (this.ambientGain) {
      try {
        this.ambientGain.disconnect();
      } catch {}
      this.ambientGain = null;
    }
    this.ambientWeather = null;
  }
}

export const storyAudioManager = new StoryAudioManager();
