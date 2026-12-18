'use client';

import { useEffect, useRef, useState } from 'react';
import { Scissors, Sparkles } from 'lucide-react';
import { CustomerNPC } from '@/types/game';

interface Props {
  customer: CustomerNPC;
  hasProClipper: boolean;
  soundEnabled: boolean;
  onToolChange?: (toolIdx: number) => void;
  onCutBurst?: (stageIdx: number, score: number) => void;
  onComplete: (score: number) => void;
  onCancel: () => void;
}

const ROUND_TOOLS = [
  { name: 'Clipper Dasar', desc: 'Ratakan samping & bentuk base fade.' },
  { name: 'Trimmer Fade', desc: 'Haluskan gradasi belakang & tengkuk.' },
  { name: 'Gunting Styling', desc: 'Pangkas panjang atas & rapikan.' },
];

function playCutSound(isPerfect: boolean, isScissor: boolean) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isScissor ? 'square' : 'sawtooth';
    osc.frequency.setValueAtTime(isScissor ? 1200 : isPerfect ? 280 : 165, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(isScissor ? 380 : 105, ctx.currentTime + 0.11);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.14);
  } catch {}
}

export default function HaircutMinigame({
  customer,
  hasProClipper,
  soundEnabled,
  onToolChange,
  onCutBurst,
  onComplete,
  onCancel,
}: Props) {
  const [cursor, setCursor] = useState(0);
  const [direction, setDirection] = useState(1);
  const [round, setRound] = useState(1);
  const [scores, setScores] = useState<number[]>([]);
  const [hitLabel, setHitLabel] = useState('');
  const rafRef = useRef<number>();

  const baseZoneWidth = Math.max(12, 26 - customer.difficulty * 3) + (hasProClipper ? 8 : 0);
  const targetStart = 50 - baseZoneWidth / 2;
  const targetEnd = 50 + baseZoneWidth / 2;
  const speed = 1.45 + customer.difficulty * 0.35 + (round - 1) * 0.25;

  useEffect(() => {
    onToolChange?.(round - 1);
  }, [round, onToolChange]);

  useEffect(() => {
    const animate = () => {
      setCursor((prev) => {
        const next = prev + direction * speed;
        if (next >= 100) {
          setDirection(-1);
          return 100;
        }
        if (next <= 0) {
          setDirection(1);
          return 0;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [direction, speed]);

  const handleCut = () => {
    const center = 50;
    const distance = Math.abs(cursor - center);
    const halfZone = baseZoneWidth / 2;
    const roundScore =
      distance <= halfZone * 0.4
        ? 100
        : Math.max(25, Math.round(100 - (distance - halfZone * 0.4) * 2.1));

    setHitLabel(roundScore >= 90 ? 'SEMPURNA!' : roundScore >= 70 ? 'BAGUS!' : 'KURANG RAPI');
    onCutBurst?.(round - 1, roundScore);

    if (soundEnabled) {
      playCutSound(roundScore >= 85, round === 3);
    }

    const updated = [...scores, roundScore];
    setScores(updated);

    if (round >= 3) {
      const finalAvg = Math.round(updated.reduce((a, b) => a + b, 0) / updated.length);
      setTimeout(() => onComplete(finalAvg), 360);
    } else {
      setRound((r) => r + 1);
    }
  };

  const tool = ROUND_TOOLS[round - 1];

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex justify-center p-3 sm:p-4 pointer-events-none">
      <div className="pointer-events-auto w-full max-w-xl rounded-2xl bg-slate-900/92 backdrop-blur-md border border-amber-500/40 p-4 text-white shadow-2xl">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <Scissors className="text-amber-400 shrink-0" size={18} />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold truncate">
                {customer.serviceName} · {customer.name}
              </h3>
              <p className="text-[11px] text-sky-300 flex items-center gap-1">
                <Sparkles size={12} /> {tool.name}: {tool.desc}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {hitLabel && (
              <span
                className={`text-[11px] font-black px-2 py-0.5 rounded ${
                  hitLabel === 'KURANG RAPI'
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                {hitLabel}
              </span>
            )}
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-amber-300 font-semibold">
              {round}/3
            </span>
          </div>
        </div>

        <div className="relative h-9 w-full rounded-full bg-slate-950 overflow-hidden mb-3 border border-slate-700">
          <div
            className="absolute top-0 bottom-0 bg-emerald-500/40 border-x-2 border-emerald-400"
            style={{ left: `${targetStart}%`, width: `${targetEnd - targetStart}%` }}
          />
          <div className="absolute top-0 bottom-0 w-0.5 bg-white/50" style={{ left: '50%' }} />
          <div
            className="absolute top-1 bottom-1 w-2.5 rounded-full bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.95)]"
            style={{ left: `calc(${cursor}% - 5px)` }}
          />
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleCut}
            className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-black text-sm tracking-wide transition"
          >
            POTONG ({tool.name.toUpperCase()})
          </button>
          <button
            onClick={onCancel}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
