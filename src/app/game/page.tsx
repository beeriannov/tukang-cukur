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
  UserPlus,
  Building2,
  Trophy,
  RotateCcw,
  Brush,
  Camera,
} from 'lucide-react';
import { useGameStore } from '@/store/useGameStore';
import HaircutMinigame from '@/components/game/HaircutMinigame';
import type { GraphicsQuality } from '@/components/game/BarbershopScene';
import { CAREER_TITLES, CustomerNPC, TIME_LABELS } from '@/types/game';
import {
  BRANCHES_CATALOG,
  EMPLOYEE_ROLES_CATALOG,
  NPC_NAMES,
  NPC_SHIRT_COLORS,
  SERVICES_CATALOG,
  UPGRADES_CATALOG,
} from '@/lib/gameData';

const BarbershopScene = dynamic(() => import('@/components/game/BarbershopScene'), { ssr: false });

type ActiveTab = 'studio' | 'missions' | 'upgrades' | 'employees' | 'branches' | 'finance' | 'career';

let sweepAudioCtx: AudioContext | null = null;
function playSweepSound() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sweepAudioCtx || sweepAudioCtx.state === 'closed') {
      sweepAudioCtx = new AudioCtx();
    }
    if (sweepAudioCtx.state === 'suspended') {
      sweepAudioCtx.resume().catch(() => {});
    }
    const ctx = sweepAudioCtx;
    const bufferSize = ctx.sampleRate * 0.25;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.value = 0.14;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  } catch {}
}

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
    employees,
    ownedBranches,
    transactions,
    missions,
    achievements,
    soundEnabled,
    spawnCustomer,
    callNextCustomer,
    closeMinigame,
    finishCustomer,
    buyUpgrade,
    hireEmployee,
    trainEmployee,
    fireEmployee,
    openBranch,
    claimMission,
    advanceTime,
    toggleSound,
    resetLocalProgress,
  } = useGameStore();

  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('studio');
  const [autoQueue, setAutoQueue] = useState(true);
  const [lastFeedback, setLastFeedback] = useState('');
  const [cutToolIndex, setCutToolIndex] = useState(0);
  const [cutBurstKey, setCutBurstKey] = useState(0);
  const [cutStageProgress, setCutStageProgress] = useState<[number, number, number]>([0, 0, 0]);
  const [lastReaction, setLastReaction] = useState<'neutral' | 'happy' | 'wince'>('neutral');
  const [hairPileCount, setHairPileCount] = useState(0);
  const [quality, setQuality] = useState<GraphicsQuality>('high');
  const [cameraView, setCameraView] = useState<'mirror' | 'side'>('mirror');

  useEffect(() => {
    setMounted(true);
  }, []);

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

  useEffect(() => {
    if (!mounted || !autoQueue) return;
    const interval = setInterval(() => {
      if (useGameStore.getState().queue.length < 4) {
        spawnCustomer(createRandomCustomer());
      }
    }, 9000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, autoQueue, level, reputation]);

  const handleCallNext = () => {
    setCutStageProgress([0, 0, 0]);
    setLastReaction('neutral');
    callNextCustomer();
  };

  const handleCutBurst = (stageIdx: number, score: number) => {
    setCutBurstKey((k) => k + 1);
    const slug = activeCustomer?.serviceSlug ?? '';
    // Only pile up hair clippings on actual cutting services (NOT hair-wash / styling / coloring!)
    if (slug !== 'hair-wash' && slug !== 'hair-styling' && slug !== 'hair-coloring') {
      setHairPileCount((c) => Math.min(80, c + 12));
    }
    setCutStageProgress((prev) => {
      const next: [number, number, number] = [...prev];
      next[stageIdx] = Math.min(1, Math.max(0.45, score / 100));
      return next;
    });
    setLastReaction(score >= 70 ? 'happy' : 'wince');
  };

  const handleSweep = () => {
    if (hairPileCount === 0) return;
    if (soundEnabled) playSweepSound();
    setHairPileCount(0);
    setLastFeedback('Sisa potongan rambut di lantai sudah disapu bersih!');
  };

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
    setCutToolIndex(0);
    setCutStageProgress([0, 0, 0]);
    setLastReaction('neutral');
    setLastFeedback(
      `Selesai! ${activeCustomer.name} beri skor ${score}/100 (+Rp${totalPaid.toLocaleString('id-ID')}, +${xpEarned} XP)`
    );
  };

  if (!mounted) {
    return (
      <main className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-sm">
        Memuat studio TUKANG CUKUR...
      </main>
    );
  }

  const xpProgressPct = ((xp % 500) / 500) * 100;
  const careerTitle = CAREER_TITLES[level] ?? 'Beginner Barber';
  const claimableMissionsCount = missions.filter((m) => !m.claimed && m.progress >= m.target).length;
  const passiveDailyNet =
    employees.reduce((s, e) => s + e.passiveIncomePerDay - e.salaryPerDay, 0) +
    ownedBranches.reduce((s, id) => {
      const b = BRANCHES_CATALOG.find((x) => x.id === id);
      return s + (b ? b.dailyRevenueBase - b.rentPerDay : 0);
    }, 0);

  return (
    <main className="min-h-screen bg-slate-950 text-white px-3 pt-3 pb-6 sm:px-5 sm:pt-4">
      <div className="max-w-6xl mx-auto space-y-3">
        <header className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <div className="rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 flex items-center gap-2.5">
            <Wallet className="text-emerald-400 shrink-0" size={17} />
            <div className="min-w-0">
              <p className="text-[10px] text-slate-400 leading-none mb-0.5">Saldo</p>
              <p className="font-bold text-xs sm:text-sm truncate">Rp{balance.toLocaleString('id-ID')}</p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 flex items-center gap-2.5">
            <Award className="text-amber-400 shrink-0" size={17} />
            <div className="w-full min-w-0">
              <p className="text-[10px] text-slate-400 leading-none mb-0.5 truncate">{careerTitle}</p>
              <p className="font-bold text-xs sm:text-sm leading-tight">Lv.{level} · {xp} XP</p>
              <div className="h-1 w-full bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-amber-400 transition-all" style={{ width: `${xpProgressPct}%` }} />
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 flex items-center gap-2.5">
            <Star className="text-sky-400 shrink-0" size={17} />
            <div className="min-w-0">
              <p className="text-[10px] text-slate-400 leading-none mb-0.5">Reputasi / Tim</p>
              <p className="font-bold text-xs sm:text-sm">{reputation} · {employees.length} Staf</p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Clock className="text-amber-300 shrink-0" size={16} />
              <div className="min-w-0">
                <p className="text-[10px] text-slate-400 leading-none mb-0.5">Hari {inGameDay} · {TIME_LABELS[timeOfDay]}</p>
                <p className="font-bold text-xs truncate">Rp{dailyRevenue.toLocaleString('id-ID')}</p>
              </div>
            </div>
            <div className="flex gap-1 shrink-0">
              <button
                onClick={() => setLastFeedback(advanceTime())}
                className="text-[11px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold"
              >
                Lanjut
              </button>
              <button
                onClick={toggleSound}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                title="Suara"
              >
                {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              </button>
            </div>
          </div>
        </header>

        <nav className="flex gap-2 overflow-x-auto pb-1">
          {[
            { id: 'studio', label: 'Studio 3D', icon: Scissors },
            { id: 'missions', label: `Misi${claimableMissionsCount ? ` (${claimableMissionsCount})` : ''}`, icon: Target },
            { id: 'upgrades', label: `Upgrade (${installedUpgrades.length}/${UPGRADES_CATALOG.length})`, icon: ShoppingBag },
            { id: 'employees', label: `Karyawan (${employees.length})`, icon: UserPlus },
            { id: 'branches', label: `Cabang (${ownedBranches.length}/${BRANCHES_CATALOG.length})`, icon: Building2 },
            { id: 'career', label: 'Karier', icon: Trophy },
            { id: 'finance', label: 'Kas', icon: ReceiptText },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as ActiveTab)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap border transition ${
                  active
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                }`}
              >
                <Icon size={14} /> {tab.label}
              </button>
            );
          })}
        </nav>

        {activeTab === 'studio' && (
          <div className="space-y-3">
            <BarbershopScene
              activeCustomer={activeCustomer}
              queue={queue}
              installedUpgrades={installedUpgrades}
              employees={employees}
              timeOfDay={timeOfDay}
              isCutting={isMinigameOpen && !!activeCustomer}
              cutToolIndex={cutToolIndex}
              cutBurstKey={cutBurstKey}
              cutStageProgress={cutStageProgress}
              lastReaction={lastReaction}
              hairPileCount={hairPileCount}
              quality={quality}
              cameraView={cameraView}
            />
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl bg-slate-900 border border-slate-800 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => spawnCustomer(createRandomCustomer())}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs sm:text-sm font-semibold border border-slate-700"
                >
                  <Plus size={15} /> Datangkan Pelanggan
                </button>
                <button
                  onClick={handleCallNext}
                  disabled={queue.length === 0 || !!activeCustomer}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-xs sm:text-sm"
                >
                  Panggil Antrean ({queue.length})
                </button>
                <button
                  onClick={handleSweep}
                  disabled={hairPileCount === 0}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold border border-slate-700"
                >
                  <Brush size={14} className="text-amber-300" /> Sapu ({hairPileCount})
                </button>
                <button
                  onClick={() => setCameraView((v) => (v === 'mirror' ? 'side' : 'mirror'))}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold border border-slate-700"
                >
                  <Camera size={14} className="text-sky-300" /> {cameraView === 'mirror' ? 'POV Cermin' : 'POV Samping'}
                </button>
                <button
                  onClick={() => setAutoQueue((v) => !v)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border ${
                    autoQueue
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  Auto NPC: {autoQueue ? 'ON' : 'OFF'}
                </button>
                <select
                  value={quality}
                  onChange={(e) => setQuality(e.target.value as GraphicsQuality)}
                  className="px-2.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200"
                  title="Kualitas Grafis 3D"
                >
                  <option value="low">Grafis: Low</option>
                  <option value="medium">Grafis: Medium</option>
                  <option value="high">Grafis: High</option>
                  <option value="ultra">Grafis: Ultra</option>
                </select>
              </div>
              {lastFeedback && <p className="text-xs sm:text-sm text-emerald-400 font-medium">{lastFeedback}</p>}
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

        {activeTab === 'employees' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-base flex items-center gap-2">
                  <Users size={18} className="text-amber-400" /> Tim Saat Ini ({employees.length}/6)
                </h3>
                <span className="text-xs text-emerald-400 font-semibold">
                  Net Pasif/Hari: {passiveDailyNet >= 0 ? '+' : ''}Rp{passiveDailyNet.toLocaleString('id-ID')}
                </span>
              </div>
              {employees.length === 0 ? (
                <p className="text-sm text-slate-400">Belum ada karyawan. Rekrut di bawah untuk menambah omzet harian otomatis!</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {employees.map((emp) => (
                    <div key={emp.id} className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-bold text-sm">{emp.name}</p>
                          <p className="text-xs text-amber-300">{emp.roleLabel} · Skill {emp.skill}</p>
                        </div>
                        <span className="text-xs text-emerald-400 font-semibold">
                          +Rp{emp.passiveIncomePerDay.toLocaleString('id-ID')}/hr
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Gaji: Rp{emp.salaryPerDay.toLocaleString('id-ID')}/hr · Kepuasan: {emp.satisfaction}%
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setLastFeedback(trainEmployee(emp.id).message)}
                          className="flex-1 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-xs font-semibold"
                        >
                          Training (Rp350rb)
                        </button>
                        <button
                          onClick={() => fireEmployee(emp.id)}
                          className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold"
                        >
                          Berhentikan
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <h3 className="font-bold text-sm text-slate-300">Lowongan & Rekrutmen</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {EMPLOYEE_ROLES_CATALOG.map((cand) => {
                const locked = level < cand.requiredLevel;
                return (
                  <div key={cand.role} className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-start justify-between">
                        <h4 className="font-bold text-base">{cand.roleLabel}</h4>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-semibold">
                          Lv.{cand.requiredLevel}+
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{cand.description}</p>
                      <p className="text-xs text-emerald-400 mt-2">
                        Est. Omzet: +Rp{cand.passiveIncomePerDay.toLocaleString('id-ID')}/hari
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Gaji: Rp{cand.salaryPerDay.toLocaleString('id-ID')}/hari
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                      <span className="font-bold text-xs text-white">
                        Biaya: Rp{cand.hiringFee.toLocaleString('id-ID')}
                      </span>
                      <button
                        disabled={locked || balance < cand.hiringFee}
                        onClick={() => setLastFeedback(hireEmployee(cand.role).message)}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-bold"
                      >
                        {locked ? `Lv.${cand.requiredLevel}` : 'Rekrut'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'branches' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {BRANCHES_CATALOG.map((branch) => {
              const owned = ownedBranches.includes(branch.id);
              const locked = level < branch.requiredLevel;
              const netPerDay = branch.dailyRevenueBase - branch.rentPerDay;
              return (
                <div key={branch.id} className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] text-amber-300 font-semibold">{branch.city}</p>
                        <h3 className="font-bold text-base">{branch.name}</h3>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
                        Lv.{branch.requiredLevel}+
                      </span>
                    </div>
                    <div className="mt-2 space-y-1 text-xs text-slate-400">
                      <p>Persaingan: <strong className="text-slate-200">{branch.competitionLevel}</strong> · Daya beli: <strong className="text-slate-200">{branch.buyingPower}</strong></p>
                      <p>Sewa: Rp{branch.rentPerDay.toLocaleString('id-ID')}/hari</p>
                      {branch.dailyRevenueBase > 0 && (
                        <p className="text-emerald-400">Est. Profit Bersih: +Rp{netPerDay.toLocaleString('id-ID')}/hari</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <span className="font-bold text-sm text-white">
                      {branch.openCost === 0 ? 'Cabang Utama' : `Rp${branch.openCost.toLocaleString('id-ID')}`}
                    </span>
                    <button
                      disabled={owned || locked || balance < branch.openCost}
                      onClick={() => setLastFeedback(openBranch(branch.id).message)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                        owned
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:opacity-40'
                      }`}
                    >
                      {owned ? 'Beroperasi' : locked ? `Butuh Lv.${branch.requiredLevel}` : 'Buka Cabang'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'career' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-slate-400">Posisi Saat Ini ({characterName})</p>
                <h3 className="text-xl font-black text-amber-400">Lv.{level} · {careerTitle}</h3>
                <p className="text-xs text-slate-400 mt-1">Total pelanggan dilayani: {customersServed} · Cabang dimiliki: {ownedBranches.length}</p>
              </div>
              <button
                onClick={resetLocalProgress}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold"
              >
                <RotateCcw size={14} /> Reset Progres Lokal
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {achievements.map((a) => (
                <div
                  key={a.id}
                  className={`rounded-2xl border p-4 ${
                    a.unlocked
                      ? 'bg-emerald-500/10 border-emerald-500/40'
                      : 'bg-slate-900 border-slate-800 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm">{a.title}</h4>
                    <Trophy size={16} className={a.unlocked ? 'text-amber-400' : 'text-slate-600'} />
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{a.description}</p>
                  <p className="text-xs font-semibold text-emerald-400 mt-2">
                    Reward: Rp{a.rewardCash.toLocaleString('id-ID')} {a.unlocked ? '· Terbuka!' : ''}
                  </p>
                </div>
              ))}
            </div>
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
          onToolChange={setCutToolIndex}
          onCutBurst={handleCutBurst}
          onComplete={handleMinigameComplete}
          onCancel={() => {
            setCutToolIndex(0);
            setCutStageProgress([0, 0, 0]);
            setLastReaction('neutral');
            closeMinigame();
          }}
        />
      )}
    </main>
  );
}
