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

class StoryAudioManager {
  private voiceAudio: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private ambientGain: GainNode | null = null;
  private ambientSrc: AudioBufferSourceNode | null = null;
  private ambientWeather: WeatherType | null = null;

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
          // Graceful fallback if .mp3 asset hasn't been uploaded yet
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
