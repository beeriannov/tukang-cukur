'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import {
  Users,
  Wallet,
  Star,
  Award,
  Plus,
  Clock,
  Volume2,
  VolumeX,
  CheckCircle2,
  ShoppingBag,
  ReceiptText,
  Target,
  Scissors,
} from 'lucide-react';
import { useGameStore } from '@/store/useGameStore';
import HaircutMinigame from '@/components/game/HaircutMinigame';
import { CAREER_TITLES, CustomerNPC, TIME_LABELS } from '@/types/game';
import { NPC_NAMES, NPC_SHIRT_COLORS, SERVICES_CATALOG, UPGRADES_CATALOG } from '@/lib/gameData';

const BarbershopScene = dynamic(() => import('@/components/game/BarbershopScene'), { ssr: false });

type ActiveTab = 'studio' | 'missions' | 'upgrades' | 'finance';

export default function GamePage() {
  const {
    characterName,
    level,
    xp,
    reputation,
    balance,
    dailyRevenue,
    customersServed,
    inGameDay,
    timeOfDay,
    queue,
    activeCustomer,
    isMinigameOpen,
    installedUpgrades,
    transactions,
    missions,
    soundEnabled,
    spawnCustomer,
    callNextCustomer,
    closeMinigame,
    finishCustomer,
    buyUpgrade,
    claimMission,
    advanceTime,
    toggleSound,
  } = useGameStore();

  const [activeTab, setActiveTab] = useState<ActiveTab>('studio');
  const [autoQueue, setAutoQueue] = useState(true);
  const [lastFeedback, setLastFeedback] = useState('');

  const createRandomCustomer = (): CustomerNPC => {
    const unlockedServices = SERVICES_CATALOG.filter((s) => s.requiredLevel <= level);
    const svc = unlockedServices[Math.floor(Math.random() * unlockedServices.length)];
    const name = NPC_NAMES[Math.floor(Math.random() * NPC_NAMES.length)];
    const shirtColor = NPC_SHIRT_COLORS[Math.floor(Math.random() * NPC_SHIRT_COLORS.length)];
    return {
      id: crypto.randomUUID(),
      name,
      category: reputation >= 30 && Math.random() > 0.7 ? 'vip' : 'regular',
      serviceSlug: svc.slug,
      serviceName: svc.name,
      price: svc.price,
      difficulty: svc.difficulty,
      patience: 100,
      shirtColor,
      state: 'waiting',
    };
  };

  // Auto-spawn pelanggan berkala seperti AI toko nyata
  useEffect(() => {
    if (!autoQueue) return;
    const interval = setInterval(() => {
      if (useGameStore.getState().queue.length < 4) {
        spawnCustomer(createRandomCustomer());
      }
    }, 9000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoQueue, level, reputation]);

  const handleMinigameComplete = (score: number) => {
    if (!activeCustomer) return;
    const tip =
      score >= 90
        ? Math.round(activeCustomer.price * 0.25)
        : score >= 75
        ? Math.round(activeCustomer.price * 0.1)
        : 0;
    const totalPaid = activeCustomer.price + tip;
    const xpEarned = Math.max(12, Math.round(25 * (0.5 + score / 100)));
    const repAdded = score >= 80 ? 3 : 1;
    const newLevel = Math.min(10, 1 + Math.floor((xp + xpEarned) / 500));

    finishCustomer(
      activeCustomer.name,
      activeCustomer.serviceName,
      score,
      totalPaid,
      xpEarned,
      repAdded,
      newLevel
    );
    setLastFeedback(
      `Selesai! ${activeCustomer.name} beri skor ${score}/100 (+Rp${totalPaid.toLocaleString('id-ID')}, +${xpEarned} XP)`
    );
  };

  const xpProgressPct = ((xp % 500) / 500) * 100;
  const careerTitle = CAREER_TITLES[level] ?? 'Beginner Barber';
  const claimableMissionsCount = missions.filter((m) => !m.claimed && m.progress >= m.target).length;

  return (
    <main className="min-h-screen bg-slate-950 text-white p-3 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Top HUD */}
        <header className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 flex items-center gap-3">
            <Wallet className="text-emerald-400 shrink-0" size={20} />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">Saldo</p>
              <p className="font-bold text-sm truncate">Rp{balance.toLocaleString('id-ID')}</p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 flex items-center gap-3">
            <Award className="text-amber-400 shrink-0" size={20} />
            <div className="w-full min-w-0">
              <p className="text-[11px] text-slate-400 truncate">
                {characterName} · {careerTitle}
              </p>
              <p className="font-bold text-sm">Lv.{level} · {xp} XP</p>
              <div className="h-1 w-full bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-amber-400 transition-all" style={{ width: `${xpProgressPct}%` }} />
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 flex items-center gap-3">
            <Star className="text-sky-400 shrink-0" size={20} />
            <div>
              <p className="text-[11px] text-slate-400">Reputasi</p>
              <p className="font-bold text-sm">{reputation}</p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 flex items-center gap-3">
            <Users className="text-violet-400 shrink-0" size={20} />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">Dilayani / Omzet</p>
              <p className="font-bold text-sm truncate">{customersServed} · Rp{dailyRevenue.toLocaleString('id-ID')}</p>
            </div>
          </div>

          <div className="col-span-2 lg:col-span-1 rounded-xl bg-slate-900 border border-slate-800 p-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="text-amber-300 shrink-0" size={18} />
              <div>
                <p className="text-[11px] text-slate-400">Hari {inGameDay}</p>
                <p className="font-bold text-sm">{TIME_LABELS[timeOfDay]}</p>
              </div>
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={advanceTime}
                className="text-[11px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
              >
                Lanjut
              </button>
              <button
                onClick={toggleSound}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                title="Toggle suara"
              >
                {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              </button>
            </div>
          </div>
        </header>

        {/* Navigation Tabs */}
        <nav className="flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setActiveTab('studio')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap border ${
              activeTab === 'studio'
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            <Scissors size={16} /> Studio 3D
          </button>
          <button
            onClick={() => setActiveTab('missions')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap border ${
              activeTab === 'missions'
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            <Target size={16} /> Misi Harian
            {claimableMissionsCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 text-[10px] rounded-full bg-rose-500 text-white">
                {claimableMissionsCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('upgrades')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap border ${
              activeTab === 'upgrades'
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            <ShoppingBag size={16} /> Upgrade Toko ({installedUpgrades.length}/{UPGRADES_CATALOG.length})
          </button>
          <button
            onClick={() => setActiveTab('finance')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap border ${
              activeTab === 'finance'
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            <ReceiptText size={16} /> Riwayat Kas
          </button>
        </nav>

        {/* Tab Content */}
        {activeTab === 'studio' && (
          <div className="space-y-4">
            <BarbershopScene
              activeCustomer={activeCustomer}
              queue={queue}
              installedUpgrades={installedUpgrades}
              timeOfDay={timeOfDay}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-900 border border-slate-800 p-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={() => spawnCustomer(createRandomCustomer())}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold border border-slate-700"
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
                <button
                  onClick={() => setAutoQueue((v) => !v)}
                  className={`px-3 py-2.5 rounded-xl text-xs font-semibold border ${
                    autoQueue
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  Auto NPC: {autoQueue ? 'ON' : 'OFF'}
                </button>
              </div>
              {lastFeedback && <p className="text-sm text-emerald-400 font-medium">{lastFeedback}</p>}
            </div>
          </div>
        )}

        {activeTab === 'missions' && (
          <div className="grid gap-3">
            {missions.map((m) => {
              const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
              const canClaim = !m.claimed && m.progress >= m.target;
              return (
                <div
                  key={m.id}
                  className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="flex-1 min-w-[220px]">
                    <h3 className="font-bold text-sm sm:text-base flex items-center gap-2">
                      {m.claimed && <CheckCircle2 className="text-emerald-400" size={16} />}
                      {m.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Reward: Rp{m.rewardCash.toLocaleString('id-ID')} + {m.rewardXp} XP
                    </p>
                    <div className="h-2 w-full bg-slate-800 rounded-full mt-2 overflow-hidden">
                      <div className="h-full bg-amber-400 transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {m.progress.toLocaleString('id-ID')} / {m.target.toLocaleString('id-ID')} ({pct}%)
                    </p>
                  </div>
                  <button
                    onClick={() => claimMission(m.id)}
                    disabled={!canClaim}
                    className={`px-4 py-2 rounded-xl text-sm font-bold ${
                      m.claimed
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : canClaim
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {m.claimed ? 'Diklaim' : canClaim ? 'Klaim Reward' : 'Belum Selesai'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'upgrades' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {UPGRADES_CATALOG.map((item) => {
              const owned = installedUpgrades.includes(item.slug);
              const locked = level < item.requiredLevel;
              return (
                <div
                  key={item.slug}
                  className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-base">{item.name}</h3>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-semibold">
                        Lv.{item.requiredLevel}+
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{item.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <span className="font-bold text-sm text-emerald-400">
                      Rp{item.cost.toLocaleString('id-ID')}
                    </span>
                    <button
                      disabled={owned || locked || balance < item.cost}
                      onClick={() => {
                        const res = buyUpgrade(item.slug);
                        setLastFeedback(res.message);
                      }}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                        owned
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:opacity-40'
                      }`}
                    >
                      {owned ? 'Terpasang' : locked ? `Butuh Lv.${item.requiredLevel}` : 'Beli & Pasang'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'finance' && (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
            <h3 className="font-bold mb-3">Riwayat Kas Terbaru</h3>
            {transactions.length === 0 ? (
              <p className="text-sm text-slate-400">Belum ada transaksi tercatat. Layani pelanggan pertamamu!</p>
            ) : (
              <div className="space-y-2">
                {transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between py-2 border-b border-slate-800 last:border-0 text-sm"
                  >
                    <div>
                      <p className="font-medium">{tx.description}</p>
                      <p className="text-[11px] text-slate-400">{tx.timeLabel} · {tx.category}</p>
                    </div>
                    <span
                      className={`font-bold ${
                        tx.txType === 'income' ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {tx.txType === 'income' ? '+' : '-'}Rp{tx.amount.toLocaleString('id-ID')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {isMinigameOpen && activeCustomer && (
        <HaircutMinigame
          customer={activeCustomer}
          hasProClipper={installedUpgrades.includes('clipper-pro')}
          soundEnabled={soundEnabled}
          onComplete={handleMinigameComplete}
          onCancel={closeMinigame}
        />
      )}
    </main>
  );
}
