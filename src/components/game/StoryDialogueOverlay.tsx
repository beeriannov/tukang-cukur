'use client';

import { useEffect, useState } from 'react';
import { Volume2, VolumeX, SkipForward, ChevronRight, Sparkles, SlidersHorizontal } from 'lucide-react';
import type { AudioSettings, StoryChoice, StoryEmotion, StoryLine, StoryScene } from '@/types/game';
import { storyAudioManager } from '@/lib/audioManager';

interface Props {
  scene: StoryScene;
  audioSettings: AudioSettings;
  soundEnabled: boolean;
  onUpdateAudio: (patch: Partial<AudioSettings>) => void;
  onShotChange?: (
    shot: NonNullable<StoryLine['cinematicShot']>,
    emotion: StoryEmotion,
    speakerName: string
  ) => void;
  onApplyChoiceEffect: (choice: StoryChoice) => void;
  onFinish: () => void;
}

const EMOTION_META: Record<StoryEmotion, { label: string; color: string }> = {
  neutral: { label: 'Tenang', color: 'bg-slate-800 text-slate-300' },
  happy: { label: 'Senang', color: 'bg-emerald-500/20 text-emerald-300' },
  serious: { label: 'Serius', color: 'bg-sky-500/20 text-sky-300' },
  joke: { label: 'Bercanda', color: 'bg-amber-500/20 text-amber-300' },
  angry: { label: 'Kesal', color: 'bg-rose-500/20 text-rose-300' },
  surprised: { label: 'Kaget', color: 'bg-purple-500/20 text-purple-300' },
  disappointed: { label: 'Kecewa', color: 'bg-orange-500/20 text-orange-300' },
  proud: { label: 'Bangga', color: 'bg-amber-500/25 text-amber-200' },
};

const AVATAR_COLOR: Record<string, string> = {
  narator: 'from-slate-700 to-slate-900 border-slate-500',
  player: 'from-amber-500 to-orange-700 border-amber-300',
  mentor: 'from-sky-600 to-indigo-800 border-sky-300',
  owner: 'from-emerald-600 to-teal-900 border-emerald-300',
  customer: 'from-pink-600 to-rose-800 border-pink-300',
  coworker: 'from-violet-600 to-purple-900 border-violet-300',
  supplier: 'from-yellow-600 to-amber-900 border-yellow-300',
};

export default function StoryDialogueOverlay({
  scene,
  audioSettings,
  soundEnabled,
  onUpdateAudio,
  onShotChange,
  onApplyChoiceEffect,
  onFinish,
}: Props) {
  const [lineIdx, setLineIdx] = useState(0);
  const [replyMode, setReplyMode] = useState<StoryChoice | null>(null);
  const [typedLen, setTypedLen] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceSource, setVoiceSource] = useState<'file' | 'fallback' | 'none'>('none');
  const [showMixer, setShowMixer] = useState(false);

  const currentLine = scene.lines[lineIdx];
  const displaySpeaker = replyMode ? replyMode.replySpeaker : currentLine.speaker;
  const displayName = replyMode ? replyMode.replySpeakerName : currentLine.speakerName;
  const displayRole = replyMode ? 'Respons' : currentLine.roleLabel;
  const displayEmotion = replyMode ? replyMode.replyEmotion : currentLine.emotion;
  const displayText = replyMode ? replyMode.replyText : currentLine.text;

  // Typewriter subtitle + voice playback sync
  useEffect(() => {
    setTypedLen(0);
    const total = displayText.length;
    const stepMs = 22;
    const timer = setInterval(() => {
      setTypedLen((prev) => {
        if (prev + 2 >= total) {
          clearInterval(timer);
          return total;
        }
        return prev + 2;
      });
    }, stepMs);

    if (soundEnabled) {
      setIsSpeaking(true);
      const src = storyAudioManager.playVoiceLine({
        text: displayText,
        speaker: displaySpeaker,
        voiceUrl: replyMode ? undefined : currentLine.voiceUrl,
        settings: audioSettings,
        onEnd: () => setIsSpeaking(false),
      });
      setVoiceSource(src);
      if (src === 'none') setIsSpeaking(false);
    } else {
      storyAudioManager.stopVoice();
      setIsSpeaking(false);
      setVoiceSource('none');
    }

    return () => {
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineIdx, replyMode, soundEnabled, displayEmotion, displayName]);

  useEffect(() => {
    if (!replyMode && currentLine.cinematicShot) {
      onShotChange?.(currentLine.cinematicShot, displayEmotion, displayName);
    }
  }, [currentLine.cinematicShot, displayEmotion, displayName, onShotChange, replyMode]);

  // Ensure voice stops when overlay unmounts
  useEffect(() => {
    return () => {
      storyAudioManager.stopVoice();
    };
  }, []);

  const hasPendingChoices = !replyMode && !!currentLine.choices?.length;
  const em = EMOTION_META[displayEmotion] ?? EMOTION_META.neutral;
  const avClass = AVATAR_COLOR[displaySpeaker] ?? AVATAR_COLOR.narator;

  const handleNext = () => {
    if (typedLen < displayText.length) {
      setTypedLen(displayText.length);
      return;
    }
    if (replyMode) {
      setReplyMode(null);
    }
    if (lineIdx < scene.lines.length - 1) {
      setLineIdx((i) => i + 1);
    } else {
      storyAudioManager.stopVoice();
      onFinish();
    }
  };

  const handlePickChoice = (ch: StoryChoice) => {
    onApplyChoiceEffect(ch);
    setReplyMode(ch);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/75 backdrop-blur-sm p-3 sm:p-6">
      <div className="w-full max-w-2xl rounded-2xl bg-slate-900/95 border border-amber-500/40 shadow-2xl overflow-hidden text-white">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 px-4 py-2 bg-slate-950/80 border-b border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[10px] font-black tracking-wider px-2 py-0.5 rounded bg-amber-500 text-slate-950">
              {scene.tag}
            </span>
            <span className="text-xs font-semibold text-slate-200 truncate">{scene.title}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setShowMixer((v) => !v)}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300"
              title="Pengaturan Volume Audio"
            >
              <SlidersHorizontal size={14} />
            </button>
            <button
              onClick={() => {
                storyAudioManager.stopVoice();
                onFinish();
              }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 font-semibold"
            >
              <SkipForward size={13} /> Lewati
            </button>
          </div>
        </div>

        {/* Collapsible Audio Mixer */}
        {showMixer && (
          <div className="px-4 py-2.5 bg-slate-950/90 border-b border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
            {[
              { key: 'voiceVolume', label: 'Voice' },
              { key: 'musicVolume', label: 'Music' },
              { key: 'ambientVolume', label: 'Ambient' },
              { key: 'sfxVolume', label: 'SFX' },
            ].map((item) => {
              const k = item.key as 'voiceVolume' | 'musicVolume' | 'ambientVolume' | 'sfxVolume';
              return (
                <label key={item.key} className="flex flex-col gap-1">
                  <span className="text-slate-300 flex justify-between">
                    {item.label}
                    <strong className="text-amber-300">{Math.round(audioSettings[k] * 100)}%</strong>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={audioSettings[k]}
                    onChange={(e) => onUpdateAudio({ [k]: Number(e.target.value) })}
                    className="accent-amber-400"
                  />
                </label>
              );
            })}
          </div>
        )}

        {/* Dialogue Content */}
        <div className="p-4 sm:p-5 space-y-3">
          <div className="flex items-start gap-3.5">
            {/* Animated Character Portrait Badge with Lip-Sync Mouth */}
            <div className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br border-2 ${avClass} shrink-0 flex flex-col items-center justify-center shadow-lg`}>
              <div className="flex gap-2 mb-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
              </div>
              {/* Mouth animation syncs while speaking */}
              <span
                className={`block w-5 rounded-full bg-slate-950 transition-all duration-150 ${
                  isSpeaking && typedLen < displayText.length ? 'h-2.5 animate-pulse' : 'h-1'
                }`}
              />
              {isSpeaking && (
                <span className="absolute -bottom-1 -right-1 p-1 rounded-full bg-emerald-500 text-slate-950">
                  <Volume2 size={10} />
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center flex-wrap gap-2 mb-1">
                <h4 className="font-black text-sm sm:text-base text-amber-300">{displayName}</h4>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-semibold">
                  {displayRole}
                </span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${em.color}`}>
                  {em.label}
                </span>
                {voiceSource === 'fallback' && (
                  <span className="text-[10px] text-slate-500">(VO Browser)</span>
                )}
                {!soundEnabled && (
                  <span className="text-[10px] text-rose-400 flex items-center gap-0.5">
                    <VolumeX size={11} /> Mute
                  </span>
                )}
              </div>

              <p className="text-sm sm:text-[15px] leading-relaxed text-slate-100 min-h-[3.2rem]">
                {displayText.slice(0, typedLen)}
                {typedLen < displayText.length && (
                  <span className="inline-block w-1.5 h-4 ml-0.5 bg-amber-400 align-middle animate-pulse" />
                )}
              </p>
            </div>
          </div>

          {/* Interactive Player Choices */}
          {hasPendingChoices ? (
            <div className="grid gap-2 pt-1">
              {currentLine.choices!.map((ch) => (
                <button
                  key={ch.id}
                  onClick={() => handlePickChoice(ch)}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl bg-slate-800/90 hover:bg-amber-500 hover:text-slate-950 border border-slate-700 hover:border-amber-300 text-xs sm:text-sm font-semibold transition flex items-center gap-2"
                >
                  <Sparkles size={14} className="shrink-0 opacity-80" />
                  <span>{ch.label}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-500">
                Dialog {lineIdx + 1} / {scene.lines.length}
              </span>
              <button
                onClick={handleNext}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm transition"
              >
                {lineIdx < scene.lines.length - 1 ? 'Lanjut' : 'Mulai Bermain'}
                <ChevronRight size={15} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
