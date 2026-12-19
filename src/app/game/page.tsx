'use client';
import { makeId } from '@/lib/audio';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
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
  Sun,
  CloudRain,
  Flame,
  TrendingUp,
  Gift,
  MessageSquare,
  Clapperboard,
} from 'lucide-react';
import { useGameStore } from '@/store/useGameStore';
import HaircutMinigame from '@/components/game/HaircutMinigame';
import StoryDialogueOverlay from '@/components/game/StoryDialogueOverlay';
import { buildOpeningScene, getPostCutReaction, LiveReaction, STORY_EVENTS } from '@/lib/storyData';
import { generateCharacterAppearance, generateCustomerBackstory, SPECIAL_VIP_CUSTOMERS } from '@/lib/characterFactory';
import { DEFAULT_AUDIO_SETTINGS, storyAudioManager } from '@/lib/audioManager';
import type { GraphicsQuality } from '@/components/game/BarbershopScene';
import { CAREER_TITLES, CustomerNPC, StoryChoice, StoryScene, TIME_LABELS, WEATHER_LABELS } from '@/types/game';
import {
  BRANCHES_CATALOG,
  CUSTOMER_PERSONALITIES,
  EMPLOYEE_ROLES_CATALOG,
  GAME_BALANCE,
  getUpgradeModifiers,
  NPC_NAMES,
  NPC_SHIRT_COLORS,
  SERVICES_CATALOG,
  SKILL_TREE_CATALOG,
  UPGRADES_CATALOG,
} from '@/lib/gameData';

const BarbershopScene = dynamic(() => import('@/components/game/BarbershopScene'), { ssr: false });

type ActiveTab = 'studio' | 'missions' | 'upgrades' | 'employees' | 'branches' | 'finance' | 'career';
type ReportRange = 'daily' | 'weekly' | 'monthly';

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
    weather,
    priceMultiplier,
    promoActive,
    utilityBillPerDay,
    reviews,
    dailyHistory,
    queue,
    activeCustomer,
    isMinigameOpen,
    installedUpgrades,
    unlockedSkills,
    employees,
    ownedBranches,
    transactions,
    missions,
    achievements,
    soundEnabled,
    storyCompletedOpening,
    storySeenEvents,
    audioSettings,
    setAudioSettings,
    markOpeningComplete,
    markStoryEventSeen,
    customerMemories,
    recordCustomerVisit,
    applyStoryEffect,
    spawnCustomer,
    callNextCustomer,
    closeMinigame,
    finishCustomer,
    buyUpgrade,
    hireEmployee,
    trainEmployee,
    giveBonusEmployee,
    fireEmployee,
    openBranch,
    claimMission,
    unlockSkill,
    advanceTime,
    toggleSound,
    setPriceMultiplier,
    togglePromo,
    cycleWeather,
    resetLocalProgress,
    tickClock,
    registerLostCustomer,
    phaseElapsed,
    lostToday,
  } = useGameStore();

  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('studio');
  const [reportRange, setReportRange] = useState<ReportRange>('daily');
  const [autoQueue, setAutoQueue] = useState(true);
  const [lastFeedback, setLastFeedback] = useState('');
  const [cutToolIndex, setCutToolIndex] = useState(0);
  const [cutBurstKey, setCutBurstKey] = useState(0);
  const [cutStageProgress, setCutStageProgress] = useState<[number, number, number]>([0, 0, 0]);
  const [lastReaction, setLastReaction] = useState<'neutral' | 'happy' | 'wince'>('neutral');
  const [hairPileCount, setHairPileCount] = useState(0);
  const [quality, setQuality] = useState<GraphicsQuality>('high');
  const [cameraView, setCameraView] = useState<'mirror' | 'side'>('mirror');
  const [sceneMode, setSceneMode] = useState<'interior' | 'hybrid' | 'cinematic'>('hybrid');
  const [showPhoneHud, setShowPhoneHud] = useState(false);
  const [burstFeedback, setBurstFeedback] = useState('');
  const [activeStoryScene, setActiveStoryScene] = useState<StoryScene | null>(null);
  const [liveReaction, setLiveReaction] = useState<LiveReaction | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Jam in-game otomatis: berhenti saat dialog cerita terbuka, mini-game berjalan, atau tab disembunyikan.
  const storyActiveRef = useRef(false);
  storyActiveRef.current = !!activeStoryScene;
  useEffect(() => {
    if (!mounted) return;
    const TICK_SECONDS = 2;
    const id = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const res = useGameStore.getState().tickClock(storyActiveRef.current, TICK_SECONDS);
      if (res.leftMessages.length > 0) {
        setLastFeedback(res.leftMessages[res.leftMessages.length - 1]);
      }
      if (res.advanceMessage) {
        setLastFeedback(res.advanceMessage);
        const seen = useGameStore.getState().storySeenEvents ?? [];
        const unseen = STORY_EVENTS.filter((ev) => !seen.includes(ev.id));
        if (unseen.length > 0 && !storyActiveRef.current) {
          setActiveStoryScene(unseen[0]);
        }
      }
    }, TICK_SECONDS * 1000);
    return () => clearInterval(id);
  }, [mounted]);

  // Scene 3D hanya perlu re-render saat susunan antrean berubah, bukan tiap kesabaran turun.
  const queueKey = queue.map((c) => c.id).join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sceneQueue = useMemo(() => queue, [queueKey]);

  const safeReviews = reviews ?? [];
  const safeHistory = dailyHistory ?? [];
  const safeWeather = weather ?? 'sunny';
  const safeAudio = audioSettings ?? DEFAULT_AUDIO_SETTINGS;

  useEffect(() => {
    if (mounted && !storyCompletedOpening) {
      setActiveStoryScene(buildOpeningScene(characterName));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  useEffect(() => {
    if (!mounted) return;
    storyAudioManager.updateAmbient(safeWeather, safeAudio.ambientVolume, soundEnabled);
    return () => {
      storyAudioManager.stopAmbient();
    };
  }, [mounted, safeWeather, safeAudio.ambientVolume, soundEnabled]);

  useEffect(() => {
    if (!mounted) return;
    storyAudioManager.updateMusic(
      safeAudio.musicVolume,
      soundEnabled,
      queue.length >= 3 || isMinigameOpen ? 'busy' : 'calm'
    );
    return () => {
      storyAudioManager.stopMusic();
    };
  }, [mounted, safeAudio.musicVolume, soundEnabled, queue.length, isMinigameOpen]);


  const safePriceMult = priceMultiplier ?? 1.0;
  const safeSkills = unlockedSkills ?? [];
  const spentSkillPoints = safeSkills.reduce((sum, id) => {
    const item = SKILL_TREE_CATALOG.find((x) => x.id === id);
    return sum + (item?.costPoints ?? 1);
  }, 0);
  const availableSkillPoints = Math.max(0, level - spentSkillPoints);

  const avgRating =
    safeReviews.length > 0
      ? (safeReviews.reduce((s, r) => s + r.rating, 0) / safeReviews.length).toFixed(1)
      : '—';

  const createRandomCustomer = (): CustomerNPC | null => {
    const unlockedServices = SERVICES_CATALOG.filter((s) => s.requiredLevel <= level);
    const promoDiscount = promoActive ? 0.85 : 1.0;

    // 15% chance to spawn permanent VIP customer "Bagas" from reference photo
    if (SPECIAL_VIP_CUSTOMERS.length > 0 && Math.random() < 0.15) {
      const vip = SPECIAL_VIP_CUSTOMERS[0];
      const matchedSvc =
        unlockedServices.find((s) => s.slug === vip.serviceSlug) ?? unlockedServices[0];
      const effectivePrice = Math.round(matchedSvc.price * safePriceMult * promoDiscount * 1.2);
      return {
        id: makeId(),
        name: vip.name,
        category: 'vip',
        serviceSlug: matchedSvc.slug,
        serviceName: matchedSvc.name,
        price: effectivePrice,
        difficulty: matchedSvc.difficulty,
        patience: 95,
        shirtColor: vip.shirtColor,
        state: 'waiting',
        age: vip.age,
        personality: vip.personality,
        personalityLabel: vip.personalityLabel,
        quote: vip.quote,
        budget: Math.round(effectivePrice * 1.35),
        appearance: vip.appearance,
        isReturning: !!(customerMemories?.[vip.name]?.visits),
        visitCount: (customerMemories?.[vip.name]?.visits ?? 0) + 1,
        backstory: vip.backstory,
      };
    }
    const svc = unlockedServices[Math.floor(Math.random() * unlockedServices.length)];
    const name = NPC_NAMES[Math.floor(Math.random() * NPC_NAMES.length)];
    const shirtColor = NPC_SHIRT_COLORS[Math.floor(Math.random() * NPC_SHIRT_COLORS.length)];
    const personality =
      CUSTOMER_PERSONALITIES[Math.floor(Math.random() * CUSTOMER_PERSONALITIES.length)];
    const effectivePrice = Math.round(svc.price * safePriceMult * promoDiscount);

    // Anggaran pelanggan ditentukan dari harga dasar layanan (bukan harga yang kamu pasang) + bonus reputasi.
    const budgetFactor =
      GAME_BALANCE.BUDGET_FACTOR_MIN +
      Math.random() * (GAME_BALANCE.BUDGET_FACTOR_MAX - GAME_BALANCE.BUDGET_FACTOR_MIN) +
      Math.min(GAME_BALANCE.REP_BUDGET_BONUS_MAX, reputation / GAME_BALANCE.REP_BUDGET_DIVISOR);
    const customerBudget = Math.round(svc.price * budgetFactor);
    if (effectivePrice > customerBudget) {
      return null; // terlalu mahal, calon pelanggan pergi
    }

    return {
      id: makeId(),
      name,
      category: reputation >= 30 && Math.random() > 0.7 ? 'vip' : personality.category,
      serviceSlug: svc.slug,
      serviceName: svc.name,
      price: effectivePrice,
      difficulty: svc.difficulty,
      patience: personality.patienceBase,
      shirtColor,
      state: 'waiting',
      age: 18 + Math.floor(Math.random() * 28),
      personality: personality.key,
      personalityLabel: personality.label,
      quote: personality.quote(svc.name),
      budget: customerBudget,
      appearance: generateCharacterAppearance(name),
      isReturning: !!(customerMemories?.[name]?.visits),
      visitCount: (customerMemories?.[name]?.visits ?? 0) + 1,
      backstory: generateCustomerBackstory(personality.key, name),
    };
  };

  const upgradeMods = getUpgradeModifiers(installedUpgrades);
  const repSpawnBonus = 1 + Math.min(GAME_BALANCE.REP_SPAWN_BONUS_MAX, reputation / GAME_BALANCE.REP_SPAWN_DIVISOR);
  const spawnIntervalMs = Math.round(
    (promoActive ? GAME_BALANCE.PROMO_SPAWN_MS : GAME_BALANCE.BASE_SPAWN_MS) / (repSpawnBonus * upgradeMods.spawnMult)
  );

  const trySpawnCustomer = (): boolean => {
    const npc = createRandomCustomer();
    if (!npc) {
      registerLostCustomer();
      return false;
    }
    spawnCustomer(npc);
    return true;
  };

  useEffect(() => {
    if (!mounted || !autoQueue) return;
    const interval = setInterval(() => {
      if (storyActiveRef.current || useGameStore.getState().isMinigameOpen) return;
      if (useGameStore.getState().queue.length < 4) {
        trySpawnCustomer();
      }
    }, spawnIntervalMs);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, autoQueue, level, reputation, promoActive, safePriceMult, spawnIntervalMs]);

  const handleCallNext = () => {
    setCutStageProgress([0, 0, 0]);
    setLastReaction('neutral');
    setBurstFeedback('');
    callNextCustomer();
  };

  const handleCutBurst = (stageIdx: number, score: number) => {
    setCutBurstKey((k) => k + 1);
    const slug = activeCustomer?.serviceSlug ?? '';
    if (slug !== 'hair-wash' && slug !== 'hair-styling' && slug !== 'hair-coloring') {
      setHairPileCount((c) => Math.min(80, c + 12));
    }
    setCutStageProgress((prev) => {
      const next: [number, number, number] = [...prev];
      next[stageIdx] = Math.min(1, Math.max(0.45, score / 100));
      return next;
    });
    setLastReaction(score >= 70 ? 'happy' : 'wince');
    setBurstFeedback(score >= 90 ? `SEMPURNA! (${score})` : score >= 70 ? `BAGUS! (${score})` : `KURANG RAPI (${score})`);
  };

  const handleSweep = () => {
    if (hairPileCount === 0) return;
    storyAudioManager.playToolSfx('sweep', safeAudio.sfxVolume, soundEnabled);
    setHairPileCount(0);
    setLastFeedback('Sisa potongan rambut di lantai sudah disapu bersih!');
  };

  const handleMinigameComplete = (score: number) => {
    if (!activeCustomer) return;
    const pTpl = CUSTOMER_PERSONALITIES.find((p) => p.key === activeCustomer.personality);
    const skillTipBoost = safeSkills.includes('charisma') ? 1.25 : 1.0;
    const tipMult = (pTpl?.tipMultiplier ?? 1.0) * skillTipBoost * upgradeMods.tipMult;
    const svcData = SERVICES_CATALOG.find((x) => x.slug === activeCustomer.serviceSlug);
    const tip =
      score >= 90
        ? Math.round(activeCustomer.price * 0.25 * tipMult)
        : score >= 75
        ? Math.round(activeCustomer.price * 0.1 * tipMult)
        : 0;
    const totalPaid = activeCustomer.price + tip;
    const baseXp = Math.max(12, Math.round((svcData?.xpReward ?? 25) * (0.5 + score / 100)));
    const xpEarned = safeSkills.includes('master-blend') ? Math.round(baseXp * 1.2) : baseXp;
    const repBonusSkill = safeSkills.includes('reputation-boost') && score >= 80 ? 1 : 0;
    const repAdded = (score >= 80 ? svcData?.reputationReward ?? 3 : score >= 60 ? 1 : -1) + repBonusSkill;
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
    setBurstFeedback('');
    const retailBonus = score >= 75 && Math.random() > 0.55 ? 35000 : 0;
    if (retailBonus > 0) {
      applyStoryEffect({ cash: retailBonus, xp: 10 });
    }
    recordCustomerVisit(activeCustomer.name, activeCustomer.serviceName, score);
    storyAudioManager.playToolSfx('cash', safeAudio.sfxVolume, soundEnabled);
    setLiveReaction(getPostCutReaction(activeCustomer.name, activeCustomer.serviceName, score));
    setLastFeedback(
      `Selesai! ${activeCustomer.name} beri skor ${score}/100 (+Rp${(totalPaid + retailBonus).toLocaleString('id-ID')}${retailBonus ? ' termasuk Pomade' : ''}, +${xpEarned} XP)`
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
  const utilityTotal = (utilityBillPerDay ?? 25000) * Math.max(1, ownedBranches.length);
  const passiveDailyNet =
    employees.reduce((s, e) => s + e.passiveIncomePerDay - e.salaryPerDay, 0) +
    ownedBranches.reduce((s, id) => {
      const b = BRANCHES_CATALOG.find((x) => x.id === id);
      return s + (b ? b.dailyRevenueBase - b.rentPerDay : 0);
    }, 0) -
    utilityTotal;

  // Report aggregation for Business Dashboard
  const filteredHistory =
    reportRange === 'daily'
      ? safeHistory.slice(-1)
      : reportRange === 'weekly'
      ? safeHistory.slice(-7)
      : safeHistory.slice(-30);
  const reportRev =
    filteredHistory.reduce((s, h) => s + h.revenue, 0) || dailyRevenue;
  const reportExp = filteredHistory.reduce((s, h) => s + h.expense, 0);
  const reportNet = reportRev - reportExp;
  const reportCust = filteredHistory.reduce((s, h) => s + h.customers, 0);

  const chartPoints = safeHistory.slice(-10);
  const maxChartVal = Math.max(100000, ...chartPoints.map((p) => p.revenue));
  const WeatherIcon = safeWeather === 'rain' ? CloudRain : safeWeather === 'hot' ? Flame : Sun;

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
              <p className="text-[10px] text-slate-400 leading-none mb-0.5">Rating / Reputasi</p>
              <p className="font-bold text-xs sm:text-sm truncate">
                {avgRating}★ · Rep {reputation}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Clock className="text-amber-300 shrink-0" size={16} />
              <div className="min-w-0">
                <p className="text-[10px] text-slate-400 leading-none mb-0.5 truncate">
                  Hari {inGameDay} · {TIME_LABELS[timeOfDay]} · {WEATHER_LABELS[safeWeather]}
                </p>
                <p className="font-bold text-xs truncate">Rp{dailyRevenue.toLocaleString('id-ID')}</p>
                <div className="h-0.5 w-full bg-slate-800 rounded-full mt-1 overflow-hidden" title="Progres fase waktu">
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{ width: `${Math.min(100, ((phaseElapsed ?? 0) / GAME_BALANCE.PHASE_SECONDS) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-1 shrink-0">
              <button
                onClick={cycleWeather}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300"
                title="Ubah Cuaca"
              >
                <WeatherIcon size={13} />
              </button>
              <button
                title="Lewati ke fase berikutnya (omzet pasif tetap butuh pelanggan dilayani)"
                onClick={() => {
                  const msg = advanceTime();
                  setLastFeedback(msg);
                  const unseen = STORY_EVENTS.filter((ev) => !(storySeenEvents ?? []).includes(ev.id));
                  if (unseen.length > 0 && !activeStoryScene) {
                    setActiveStoryScene(unseen[0]);
                  }
                }}
                className="text-[11px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold"
              >
                Lewati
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
            { id: 'finance', label: 'Bisnis & Kas', icon: ReceiptText },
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
            <div className="relative">
              <BarbershopScene
              activeCustomer={activeCustomer}
              queue={sceneQueue}
              installedUpgrades={installedUpgrades}
              employees={employees}
              timeOfDay={timeOfDay}
              weather={safeWeather}
              isCutting={isMinigameOpen && !!activeCustomer}
              cutToolIndex={cutToolIndex}
              cutBurstKey={cutBurstKey}
              cutStageProgress={cutStageProgress}
              lastReaction={lastReaction}
              hairPileCount={hairPileCount}
              quality={quality}
              cameraView={cameraView}
              sceneMode={sceneMode}
              burstFeedback={burstFeedback}
            />
              {/* ATM Glassmorphism Top-Left Status Badge */}
              <div className="pointer-events-none absolute top-3 left-3 hidden sm:flex flex-col gap-1 px-3 py-2 rounded-xl bg-slate-950/65 backdrop-blur-md border border-slate-700/60 text-white shadow-lg">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black tracking-wide text-amber-300">BARBERSHOP JAGOAN</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800/90 text-slate-200 font-semibold">
                    Hari {inGameDay} · {TIME_LABELS[timeOfDay]}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-slate-300">
                  <span>Rep: {reputation}</span>
                  <span>·</span>
                  <span>Lv.{level}</span>
                  <span>·</span>
                  <span>{queue.length} antre</span>
                </div>
              </div>

              {/* ATM Bottom-Left Compact Minimap */}
              <div className="pointer-events-none absolute bottom-3 left-3 hidden sm:flex flex-col items-center gap-1 p-2 rounded-2xl bg-slate-950/65 backdrop-blur-md border border-slate-700/60 shadow-lg">
                <div className="relative w-14 h-14 rounded-full bg-slate-900 border border-slate-600/80 overflow-hidden">
                  <div className="absolute inset-x-0 top-1/2 h-2 bg-slate-700/90 -translate-y-1/2" />
                  <div className="absolute inset-y-0 left-1/2 w-2 bg-slate-700/90 -translate-x-1/2" />
                  <div className="absolute left-1/2 top-1/2 w-2.5 h-2.5 rounded-full bg-amber-400 -translate-x-1/2 -translate-y-1/2 ring-2 ring-amber-400/30" />
                  <div className="absolute left-2 top-3 w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <div className="absolute right-2.5 bottom-3 w-1.5 h-1.5 rounded-full bg-sky-400" />
                </div>
                <span className="text-[9px] font-bold tracking-wider text-slate-300">PETA SEKITAR</span>
              </div>

              {/* ATM Bottom-Right Smartphone Shortcut */}
              <div className="absolute bottom-3 right-3 flex flex-col items-end gap-2">
                {showPhoneHud && (
                  <div className="w-52 rounded-2xl bg-slate-950/90 backdrop-blur-md border border-slate-700 p-3 text-white shadow-2xl space-y-2 text-[11px]">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                      <span className="font-black text-amber-300">SMARTPHONE</span>
                      <span className="text-[10px] text-emerald-400">Online</span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="p-1.5 rounded-lg bg-slate-900/90 flex justify-between">
                        <span className="text-slate-300">Antrean</span>
                        <strong className="text-amber-300">{queue.length} org</strong>
                      </div>
                      <div className="p-1.5 rounded-lg bg-slate-900/90 flex justify-between">
                        <span className="text-slate-300">Supplier</span>
                        <strong className="text-sky-300">Koh Hendra</strong>
                      </div>
                      <div className="p-1.5 rounded-lg bg-slate-900/90 flex justify-between">
                        <span className="text-slate-300">Ulasan</span>
                        <strong className="text-emerald-300">{reviews?.length ?? 0}</strong>
                      </div>
                    </div>
                  </div>
                )}
                <button
                  onClick={() => setShowPhoneHud((v) => !v)}
                  className="px-3 py-1.5 rounded-xl bg-slate-950/80 hover:bg-slate-900 backdrop-blur-md border border-amber-500/50 text-amber-300 text-[11px] font-black shadow-lg"
                >
                  {showPhoneHud ? 'Tutup HP' : 'HP'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl bg-slate-900 border border-slate-800 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    if (trySpawnCustomer()) {
                      storyAudioManager.playDoorChime(safeAudio.sfxVolume, soundEnabled);
                    } else {
                      setLastFeedback('Calon pelanggan melihat daftar harga lalu pergi — terlalu mahal.');
                    }
                  }}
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
                  value={sceneMode}
                  onChange={(e) => setSceneMode(e.target.value as 'interior' | 'hybrid' | 'cinematic')}
                  className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold border border-slate-700 text-emerald-300"
                  title="Mode Kamera Diorama"
                >
                  <option value="hybrid">Hybrid Jalan</option>
                  <option value="interior">Dalam Toko</option>
                  <option value="cinematic">Cinematic</option>
                </select>
                <button
                  onClick={() => setActiveStoryScene(buildOpeningScene(characterName))}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold border border-slate-700 text-amber-300"
                  title="Putar Ulang Opening Cerita"
                >
                  <Clapperboard size={14} /> Opening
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
              {(lostToday ?? 0) > 0 && (
                <p className="text-[11px] text-rose-300">Pelanggan pergi hari ini: {lostToday} (antre kelamaan / harga terlalu mahal)</p>
              )}
            </div>


            {liveReaction && (
              <div
                className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  liveReaction.mood === 'great'
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : liveReaction.mood === 'good'
                    ? 'bg-sky-500/10 border-sky-500/40'
                    : 'bg-amber-500/10 border-amber-500/40'
                }`}
              >
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-white">
                    {liveReaction.speakerName}: <span className="font-normal italic text-slate-200">&ldquo;{liveReaction.text}&rdquo;</span>
                  </p>
                  <p className="text-[11px] text-amber-300">{liveReaction.mentorTip}</p>
                </div>
                <button
                  onClick={() => setLiveReaction(null)}
                  className="self-start sm:self-center text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold shrink-0"
                >
                  Tutup
                </button>
              </div>
            )}

            {queue.length > 0 && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {queue.slice(0, 4).map((npc) => (
                  <div
                    key={npc.id}
                    className="rounded-xl bg-slate-900 border border-slate-800 p-3 flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs truncate">
                        {npc.name}{npc.age ? `, ${npc.age}th` : ''}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 font-semibold">
                        {npc.personalityLabel ?? npc.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-300 font-semibold">
                      {npc.serviceName} · Rp{npc.price.toLocaleString('id-ID')}
                    </p>
                    {npc.quote && (
                      <p className="text-[10px] text-slate-400 italic line-clamp-2">&ldquo;{npc.quote}&rdquo;</p>
                    )}
                    <div className="h-1 w-full bg-slate-800 rounded-full mt-1 overflow-hidden">
                      <div
                        className="h-full bg-emerald-400"
                        style={{ width: `${Math.min(100, npc.patience)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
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
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${m.scope === 'weekly' ? 'bg-purple-500/20 text-purple-300' : m.scope === 'milestone' ? 'bg-amber-500/20 text-amber-300' : 'bg-sky-500/20 text-sky-300'}`}>{m.scope === 'weekly' ? 'Mingguan' : m.scope === 'milestone' ? 'Pencapaian' : 'Harian'}</span>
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
              <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                <h3 className="font-bold text-base flex items-center gap-2">
                  <Users size={18} className="text-amber-400" /> Tim Saat Ini ({employees.length}/6)
                </h3>
                <span className="text-xs text-emerald-400 font-semibold">
                  Net Pasif/Hari maks. (butuh ≥{GAME_BALANCE.PASSIVE_ACTIVITY_TARGET} pelanggan/hari; termasuk Listrik/Air): {passiveDailyNet >= 0 ? '+' : ''}Rp{passiveDailyNet.toLocaleString('id-ID')}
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
                          <p className="text-xs text-amber-300">{emp.roleLabel} · Skill {emp.skill} · Speed {emp.speed}</p>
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
                          Training (350rb)
                        </button>
                        <button
                          onClick={() => setLastFeedback(giveBonusEmployee(emp.id).message)}
                          className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold"
                        >
                          <Gift size={12} /> Bonus
                        </button>
                        <button
                          onClick={() => fireEmployee(emp.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold"
                        >
                          PHK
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
                <p className="text-xs text-slate-400 mt-1">
                  Total pelanggan: {customersServed} · Rating rata-rata: {avgRating}★ · Cabang: {ownedBranches.length}
                </p>
              </div>
              <button
                onClick={resetLocalProgress}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold"
              >
                <RotateCcw size={14} /> Reset Progres Lokal
              </button>
            </div>

            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-base text-sky-300">Skill Tree Barber</h3>
                  <p className="text-xs text-slate-400">Dapat 1 Skill Point setiap naik level. Bonus langsung aktif di gameplay!</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold">
                  Skill Point Tersedia: {availableSkillPoints}
                </span>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {SKILL_TREE_CATALOG.map((sk) => {
                  const unlocked = safeSkills.includes(sk.id);
                  const lockedLvl = level < sk.requiredLevel;
                  const canBuy = !unlocked && !lockedLvl && availableSkillPoints >= sk.costPoints;
                  return (
                    <div
                      key={sk.id}
                      className={`rounded-xl border p-3 flex flex-col justify-between gap-2 ${
                        unlocked
                          ? 'bg-sky-500/10 border-sky-400/40'
                          : 'bg-slate-950 border-slate-800'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-semibold">
                            {sk.branch} · Lv.{sk.requiredLevel}+
                          </span>
                          <span className="text-[10px] text-slate-400 font-semibold">
                            {sk.costPoints} SP
                          </span>
                        </div>
                        <h4 className="font-bold text-sm mt-1.5">{sk.name}</h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">{sk.description}</p>
                      </div>
                      <button
                        disabled={!canBuy}
                        onClick={() => setLastFeedback(unlockSkill(sk.id).message)}
                        className={`w-full py-1.5 rounded-lg text-xs font-bold ${
                          unlocked
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : canBuy
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        {unlocked ? 'Aktif' : lockedLvl ? `Butuh Lv.${sk.requiredLevel}` : `Buka (${sk.costPoints} SP)`}
                      </button>
                    </div>
                  );
                })}
              </div>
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
          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-base flex items-center gap-2">
                  <TrendingUp size={18} className="text-sky-400" /> Laporan Bisnis
                </h3>
                <div className="flex gap-1.5">
                  {(['daily', 'weekly', 'monthly'] as ReportRange[]).map((r) => (
                    <button
                      key={r}
                      onClick={() => setReportRange(r)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                        reportRange === r ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {r === 'daily' ? 'Harian' : r === 'weekly' ? 'Mingguan' : 'Bulanan'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                  <p className="text-[10px] text-slate-400">Pendapatan</p>
                  <p className="font-bold text-sm text-emerald-400">Rp{reportRev.toLocaleString('id-ID')}</p>
                </div>
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                  <p className="text-[10px] text-slate-400">Pengeluaran</p>
                  <p className="font-bold text-sm text-rose-400">Rp{reportExp.toLocaleString('id-ID')}</p>
                </div>
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                  <p className="text-[10px] text-slate-400">Laba Bersih</p>
                  <p className={`font-bold text-sm ${reportNet >= 0 ? 'text-amber-300' : 'text-rose-400'}`}>
                    {reportNet >= 0 ? '+' : ''}Rp{reportNet.toLocaleString('id-ID')}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                  <p className="text-[10px] text-slate-400">Rating Toko / Pelanggan</p>
                  <p className="font-bold text-sm text-sky-300">{avgRating}★ · {reportCust} org</p>
                </div>
              </div>

              {/* Simple SVG trend chart */}
              {chartPoints.length > 0 && (
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                  <p className="text-[11px] text-slate-400 mb-2">Grafik Pendapatan ({chartPoints.length} Hari Terakhir)</p>
                  <div className="flex items-end gap-2 h-24">
                    {chartPoints.map((pt) => {
                      const pct = Math.max(8, Math.round((pt.revenue / maxChartVal) * 100));
                      return (
                        <div key={pt.day} className="flex-1 flex flex-col items-center gap-1">
                          <div
                            className="w-full rounded-t bg-sky-400/80 hover:bg-amber-400 transition-all"
                            style={{ height: `${pct}%` }}
                            title={`Hari ${pt.day}: Rp${pt.revenue.toLocaleString('id-ID')}`}
                          />
                          <span className="text-[9px] text-slate-500">H{pt.day}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Pricing & Promo Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-300">Tarif Layanan:</span>
                  <button
                    onClick={() => setPriceMultiplier(safePriceMult - 0.1)}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold"
                  >
                    -10%
                  </button>
                  <span className="text-xs font-bold text-amber-300 w-12 text-center">
                    {Math.round(safePriceMult * 100)}%
                  </span>
                  <button
                    onClick={() => setPriceMultiplier(safePriceMult + 0.1)}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold"
                  >
                    +10%
                  </button>
                </div>
                <button
                  onClick={togglePromo}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                    promoActive
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  Promo Diskon 15%: {promoActive ? 'AKTIF' : 'OFF'}
                </button>
                <span className="text-[11px] text-slate-400">
                  Tagihan Listrik/Air: Rp{utilityTotal.toLocaleString('id-ID')}/hari
                </span>
              </div>
            </div>

            {/* Customer Reviews */}
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
              <h3 className="font-bold mb-3 flex items-center gap-2">
                <MessageSquare size={17} className="text-amber-400" /> Ulasan Pelanggan ({safeReviews.length})
              </h3>
              {safeReviews.length === 0 ? (
                <p className="text-sm text-slate-400">Belum ada ulasan. Layani pelanggan untuk mulai membangun reputasi!</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {safeReviews.slice(0, 8).map((rv) => (
                    <div key={rv.id} className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs">{rv.customerName} ({rv.personalityLabel})</span>
                        <span className="text-xs text-amber-400">{'★'.repeat(rv.rating)}{'☆'.repeat(5 - rv.rating)}</span>
                      </div>
                      <p className="text-[11px] text-slate-300">&ldquo;{rv.comment}&rdquo;</p>
                      <p className="text-[10px] text-slate-500">{rv.serviceName} · {rv.timeLabel}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Transaction Ledger */}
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
          </div>
        )}
      </div>

      {isMinigameOpen && activeCustomer && (
        <HaircutMinigame
          customer={activeCustomer}
          hasProClipper={installedUpgrades.includes('clipper-pro') || safeSkills.includes('steady-hand')}
          soundEnabled={soundEnabled}
          onToolChange={setCutToolIndex}
          onCutBurst={handleCutBurst}
          onComplete={handleMinigameComplete}
          onCancel={() => {
            setCutToolIndex(0);
            setCutStageProgress([0, 0, 0]);
            setLastReaction('neutral');
    setBurstFeedback('');
            closeMinigame();
          }}
        />
      )}

      {activeStoryScene && (
        <StoryDialogueOverlay
          scene={activeStoryScene}
          audioSettings={safeAudio}
          soundEnabled={soundEnabled}
          onUpdateAudio={setAudioSettings}
          onApplyChoiceEffect={(ch: StoryChoice) => {
            if (ch.effect) {
              applyStoryEffect(ch.effect);
              if (ch.effect.toast) setLastFeedback(ch.effect.toast);
            }
          }}
          onFinish={() => {
            if (activeStoryScene.id === 'opening-cinematic') {
              markOpeningComplete();
            } else {
              markStoryEventSeen(activeStoryScene.id);
            }
            setActiveStoryScene(null);
          }}
        />
      )}
    </main>
  );
}
