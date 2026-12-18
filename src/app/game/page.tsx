'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { Users, Wallet, Star, Award, Plus } from 'lucide-react';
import { useGameStore } from '@/store/useGameStore';
import HaircutMinigame from '@/components/game/HaircutMinigame';
import { CustomerNPC } from '@/types/game';

const BarbershopScene = dynamic(() => import('@/components/game/BarbershopScene'), { ssr: false });

const SAMPLE_NAMES = ['Budi', 'Rizky', 'Fajar', 'Dimas', 'Andi', 'Kevin', 'Bagas', 'Reza'];
const SAMPLE_SERVICES = [
  { slug: 'basic-haircut', name: 'Basic Haircut', price: 30000 },
  { slug: 'buzz-cut', name: 'Buzz Cut', price: 25000 },
  { slug: 'low-fade', name: 'Low Fade', price: 45000 },
  { slug: 'beard-trim', name: 'Beard Trim', price: 25000 },
];

export default function GamePage() {
  const {
    characterName,
    level,
    xp,
    reputation,
    balance,
    dailyRevenue,
    customersServed,
    queue,
    activeCustomer,
    isMinigameOpen,
    spawnCustomer,
    callNextCustomer,
    closeMinigame,
    finishCustomer,
  } = useGameStore();

  const [lastFeedback, setLastFeedback] = useState<string>('');

  const handleSpawn = () => {
    const name = SAMPLE_NAMES[Math.floor(Math.random() * SAMPLE_NAMES.length)];
    const svc = SAMPLE_SERVICES[Math.floor(Math.random() * SAMPLE_SERVICES.length)];
    const npc: CustomerNPC = {
      id: crypto.randomUUID(),
      name,
      category: 'regular',
      serviceSlug: svc.slug,
      serviceName: svc.name,
      price: svc.price,
      patience: 100,
      state: 'waiting',
    };
    spawnCustomer(npc);
  };

  const handleMinigameComplete = (score: number) => {
    if (!activeCustomer) return;
    const tip = score >= 90 ? Math.round(activeCustomer.price * 0.25) : score >= 75 ? Math.round(activeCustomer.price * 0.1) : 0;
    const totalPaid = activeCustomer.price + tip;
    const xpEarned = Math.max(10, Math.round(25 * (0.5 + score / 100)));
    const repAdded = score >= 80 ? 2 : 1;
    const newLevel = Math.min(10, 1 + Math.floor((xp + xpEarned) / 500));

    finishCustomer(totalPaid, xpEarned, repAdded, newLevel);
    setLastFeedback(`Selesai! ${activeCustomer.name} memberi skor ${score}/100 (+Rp${totalPaid.toLocaleString('id-ID')}, +${xpEarned} XP)`);
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Top HUD */}
        <header className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 flex items-center gap-3">
            <Wallet className="text-emerald-400" size={20} />
            <div>
              <p className="text-xs text-slate-400">Saldo</p>
              <p className="font-bold text-sm sm:text-base">Rp{balance.toLocaleString('id-ID')}</p>
            </div>
          </div>
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 flex items-center gap-3">
            <Award className="text-amber-400" size={20} />
            <div>
              <p className="text-xs text-slate-400">{characterName}</p>
              <p className="font-bold text-sm sm:text-base">Lv.{level} · {xp} XP</p>
            </div>
          </div>
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 flex items-center gap-3">
            <Star className="text-sky-400" size={20} />
            <div>
              <p className="text-xs text-slate-400">Reputasi</p>
              <p className="font-bold text-sm sm:text-base">{reputation}</p>
            </div>
          </div>
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 flex items-center gap-3">
            <Users className="text-violet-400" size={20} />
            <div>
              <p className="text-xs text-slate-400">Dilayani / Omzet</p>
              <p className="font-bold text-sm sm:text-base">{customersServed} · Rp{dailyRevenue.toLocaleString('id-ID')}</p>
            </div>
          </div>
        </header>

        {/* 3D Barbershop Scene */}
        <BarbershopScene activeCustomer={activeCustomer} queueCount={queue.length} chairCount={1} />

        {/* Controls & Queue */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-900 border border-slate-800 p-4">
          <div className="flex items-center gap-3">
            <button
              onClick={handleSpawn}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold border border-slate-700"
            >
              <Plus size={16} /> Datangkan Pelanggan
            </button>
            <button
              onClick={callNextCustomer}
              disabled={queue.length === 0 || !!activeCustomer}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-sm"
            >
              Panggil Antrean ({queue.length})
            </button>
          </div>
          {lastFeedback && <p className="text-sm text-emerald-400">{lastFeedback}</p>}
        </div>
      </div>

      {isMinigameOpen && activeCustomer && (
        <HaircutMinigame
          customer={activeCustomer}
          onComplete={handleMinigameComplete}
          onCancel={closeMinigame}
        />
      )}
    </main>
  );
}
