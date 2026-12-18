'use client';

import { useEffect, useRef, useState } from 'react';
import { Scissors } from 'lucide-react';
import { CustomerNPC } from '@/types/game';

interface Props {
  customer: CustomerNPC;
  onComplete: (score: number) => void;
  onCancel: () => void;
}

export default function HaircutMinigame({ customer, onComplete, onCancel }: Props) {
  const [cursor, setCursor] = useState(0);
  const [direction, setDirection] = useState(1);
  const [round, setRound] = useState(1);
  const [scores, setScores] = useState<number[]>([]);
  const targetStart = 40;
  const targetEnd = 60;
  const rafRef = useRef<number>();

  useEffect(() => {
    const animate = () => {
      setCursor((prev) => {
        const next = prev + direction * 1.8;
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
  }, [direction]);

  const handleCut = () => {
    const center = (targetStart + targetEnd) / 2;
    const distance = Math.abs(cursor - center);
    const roundScore = Math.max(20, Math.round(100 - distance * 2.2));
    const updated = [...scores, roundScore];
    setScores(updated);

    if (round >= 3) {
      const finalAvg = Math.round(updated.reduce((a, b) => a + b, 0) / updated.length);
      onComplete(finalAvg);
    } else {
      setRound((r) => r + 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 text-white shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Scissors className="text-amber-400" size={20} />
            Cukur: {customer.serviceName}
          </h3>
          <span className="text-xs px-2 py-1 rounded bg-slate-800 text-amber-300">
            Tahap {round}/3
          </span>
        </div>

        <p className="text-sm text-slate-300 mb-5">
          Pelanggan: <strong>{customer.name}</strong> · Target zona hijau untuk hasil sempurna!
        </p>

        <div className="relative h-10 w-full rounded-full bg-slate-800 overflow-hidden mb-6 border border-slate-600">
          <div
            className="absolute top-0 bottom-0 bg-emerald-500/40 border-x-2 border-emerald-400"
            style={{ left: `${targetStart}%`, width: `${targetEnd - targetStart}%` }}
          />
          <div
            className="absolute top-0 bottom-0 w-2 bg-amber-400 shadow-lg"
            style={{ left: `calc(${cursor}% - 4px)` }}
          />
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleCut}
            className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition"
          >
            POTONG SEKARANG
          </button>
          <button
            onClick={onCancel}
            className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
