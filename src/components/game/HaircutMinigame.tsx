'use client';

import { useEffect, useRef, useState } from 'react';
import { Scissors, Sparkles } from 'lucide-react';
import { CustomerNPC } from '@/types/game';

interface Props {
  customer: CustomerNPC;
  hasProClipper: boolean;
  soundEnabled: boolean;
  onComplete: (score: number) => void;
  onCancel: () => void;
}

const ROUND_TOOLS = [
  { name: 'Clipper Dasar', desc: 'Ratakan bagian samping & belakang.' },
  { name: 'Trimmer Fade', desc: 'Bentuk gradasi tipis yang halus.' },
  { name: 'Gunting & Styling', desc: 'Rapikan bagian atas & finishing.' },
];

function playBeep(freq: number, duration = 0.08) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.value = 0.1;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {}
}

export default function HaircutMinigame({
  customer,
  hasProClipper,
  soundEnabled,
  onComplete,
  onCancel,
}: Props) {
  const [cursor, setCursor] = useState(0);
  const [direction, setDirection] = useState(1);
  const [round, setRound] = useState(1);
  const [scores, setScores] = useState<number[]>([]);
  const rafRef = useRef<number>();

  // Kesulitan mengatur lebar zona hijau & kecepatan kursor
  const baseZoneWidth = Math.max(12, 26 - customer.difficulty * 3) + (hasProClipper ? 8 : 0);
  const targetStart = 50 - baseZoneWidth / 2;
  const targetEnd = 50 + baseZoneWidth / 2;
  const speed = 1.4 + customer.difficulty * 0.35 + (round - 1) * 0.25;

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

    if (soundEnabled) {
      playBeep(roundScore >= 85 ? 660 : roundScore >= 60 ? 440 : 220, 0.12);
    }

    const updated = [...scores, roundScore];
    setScores(updated);

    if (round >= 3) {
      const finalAvg = Math.round(updated.reduce((a, b) => a + b, 0) / updated.length);
      onComplete(finalAvg);
    } else {
      setRound((r) => r + 1);
    }
  };

  const tool = ROUND_TOOLS[round - 1];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 text-white shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Scissors className="text-amber-400" size={20} />
            {customer.serviceName}
          </h3>
          <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 text-amber-300 font-semibold">
            Tahap {round}/3
          </span>
        </div>

        <p className="text-sm text-slate-300 mb-1">
          Pelanggan: <strong className="text-white">{customer.name}</strong> · Rp{customer.price.toLocaleString('id-ID')}
        </p>
        <p className="text-xs text-sky-300 mb-5 flex items-center gap-1.5">
          <Sparkles size={14} /> {tool.name}: {tool.desc}
        </p>

        {/* Precision Bar */}
        <div className="relative h-12 w-full rounded-full bg-slate-950 overflow-hidden mb-4 border-2 border-slate-700">
          <div
            className="absolute top-0 bottom-0 bg-emerald-500/35 border-x-2 border-emerald-400"
            style={{ left: `${targetStart}%`, width: `${targetEnd - targetStart}%` }}
          />
          <div
            className="absolute top-0 bottom-0 w-1 bg-white/40"
            style={{ left: '50%' }}
          />
          <div
            className="absolute top-1 bottom-1 w-2.5 rounded-full bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.9)]"
            style={{ left: `calc(${cursor}% - 5px)` }}
          />
        </div>

        {/* Round Score Badges */}
        <div className="flex gap-2 mb-5">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="flex-1 text-center py-1.5 rounded-lg bg-slate-800 text-xs font-semibold"
            >
              {scores[idx] !== undefined ? (
                <span className={scores[idx] >= 85 ? 'text-emerald-400' : 'text-amber-300'}>
                  Tahap {idx + 1}: {scores[idx]}
                </span>
              ) : (
                <span className="text-slate-500">Tahap {idx + 1}</span>
              )}
            </div>
          ))}
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleCut}
            className="flex-1 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-black tracking-wide transition"
          >
            POTONG!
          </button>
          <button
            onClick={onCancel}
            className="px-4 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
