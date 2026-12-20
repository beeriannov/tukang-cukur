'use client';
import { makeId } from '@/lib/audio';
import { calcServiceOutcome, levelFromXp, xpProgressPercent, type ReportRange } from '@/lib/gameRules';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Wallet,
  Star,
  Award,
  Plus,
  Clock,
  Volume2,
  VolumeX,
  ShoppingBag,
  ReceiptText,
  Target,
  Scissors,
  UserPlus,
  Building2,
  Trophy,
  Brush,
  Camera,
  Sun,
  CloudRain,
  Flame,
  Clapperboard,
} from 'lucide-react';
import { useGameStore } from '@/store/useGameStore';
import HaircutMinigame from '@/components/game/HaircutMinigame';
import StoryDialogueOverlay from '@/components/game/StoryDialogueOverlay';
import {
  buildChapterOneScene,
  buildOpeningScene,
  CHAPTER_ONE_ID,
  getPostCutReaction,
  LiveReaction,
  STORY_EVENTS,
} from '@/lib/storyData';
import {
  buildChapterOneCustomer,
  generateCharacterAppearance,
  generateCustomerBackstory,
  SPECIAL_VIP_CUSTOMERS,
} from '@/lib/characterFactory';
import { DEFAULT_AUDIO_SETTINGS, storyAudioManager } from '@/lib/audioManager';
import type { GraphicsQuality } from '@/components/game/BarbershopScene';
import {
  CAREER_TITLES,
  CinematicShot,
  CustomerNPC,
  StoryChoice,
  StoryScene,
  TIME_LABELS,
  WEATHER_LABELS,
} from '@/types/game';
import {
  BRANCHES_CATALOG,
  CUSTOMER_PERSONALITIES,
  GAME_BALANCE,
  getUpgradeModifiers,
  NPC_NAMES,
  NPC_SHIRT_COLORS,
  SERVICES_CATALOG,
  UPGRADES_CATALOG,
} from '@/lib/gameData';

import MissionsTab from '@/components/game/tabs/MissionsTab';
import UpgradesTab from '@/components/game/tabs/UpgradesTab';
import EmployeesTab from '@/components/game/tabs/EmployeesTab';
import BranchesTab from '@/components/game/tabs/BranchesTab';
import CareerTab from '@/components/game/tabs/CareerTab';
import FinanceTab from '@/components/game/tabs/FinanceTab';
// Dimuat terpisah supaya library Supabase tidak membebani load awal halaman game.
const CloudSaveBar = dynamic(() => import('@/components/game/CloudSaveBar'), { ssr: false });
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
    inGameDay,
    timeOfDay,
    weather,
    priceMultiplier,
    promoActive,
    reviews,
    queue,
    activeCustomer,
    isMinigameOpen,
    installedUpgrades,
    unlockedSkills,
    employees,
    ownedBranches,
    missions,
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
    advanceTime,
    toggleSound,
    cycleWeather,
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
  const [cinematicShot, setCinematicShot] = useState<CinematicShot | null>(null);
  const [cinematicEmotion, setCinematicEmotion] = useState<StoryScene['lines'][number]['emotion']>('neutral');
  const [cinematicSpeaker, setCinematicSpeaker] = useState('');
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
  const safeWeather = weather ?? 'sunny';
  const safeAudio = audioSettings ?? DEFAULT_AUDIO_SETTINGS;

  useEffect(() => {
    if (mounted && !storyCompletedOpening) {
      setActiveStoryScene(buildOpeningScene(characterName));
    } else if (mounted && !(storySeenEvents ?? []).includes(CHAPTER_ONE_ID)) {
      setActiveStoryScene(buildChapterOneScene(characterName));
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
    setCinematicShot(null);
    setSceneMode('interior');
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
    const { totalPaid, xpEarned, repAdded } = calcServiceOutcome({
      price: activeCustomer.price,
      score,
      tipMultiplier: tipMult,
      xpReward: svcData?.xpReward ?? 25,
      reputationReward: svcData?.reputationReward ?? 3,
      hasMasterBlend: safeSkills.includes('master-blend'),
      hasReputationBoost: safeSkills.includes('reputation-boost'),
    });
    const newLevel = levelFromXp(xp + xpEarned);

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

  const xpProgressPct = xpProgressPercent(xp);
  const careerTitle = CAREER_TITLES[level] ?? 'Beginner Barber';
  const claimableMissionsCount = missions.filter((m) => !m.claimed && m.progress >= m.target).length;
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

        <CloudSaveBar />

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
               cinematicShot={cinematicShot}
               cinematicEmotion={cinematicEmotion}
               cinematicSpeaker={cinematicSpeaker}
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
                  onClick={() => {
                    setSceneMode('cinematic');
                    setCinematicShot('journey');
                    setActiveStoryScene(buildOpeningScene(characterName));
                  }}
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

        {activeTab === 'missions' && <MissionsTab />}

        {activeTab === 'upgrades' && <UpgradesTab onFeedback={setLastFeedback} />}

        {activeTab === 'employees' && <EmployeesTab onFeedback={setLastFeedback} />}

        {activeTab === 'branches' && <BranchesTab onFeedback={setLastFeedback} />}

        {activeTab === 'career' && <CareerTab onFeedback={setLastFeedback} />}

        {activeTab === 'finance' && <FinanceTab reportRange={reportRange} setReportRange={setReportRange} />}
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
           onShotChange={(shot, emotion, speakerName) => {
             setCinematicShot(shot);
             setCinematicEmotion(emotion);
             setCinematicSpeaker(speakerName);
             if (shot === 'journey') setSceneMode('hybrid');
             if (shot === 'salon-wide' || shot === 'mentor-entry' || shot === 'mentor-closeup' || shot === 'customer-arrival' || shot === 'customer-closeup') {
               setSceneMode('interior');
             }
           }}
          onApplyChoiceEffect={(ch: StoryChoice) => {
            if (ch.effect) {
              applyStoryEffect(ch.effect);
              if (ch.effect.toast) setLastFeedback(ch.effect.toast);
            }
          }}
           onFinish={() => {
             if (activeStoryScene.id === 'opening-cinematic') {
               markOpeningComplete();
               if ((storySeenEvents ?? []).includes(CHAPTER_ONE_ID)) {
                 setCinematicShot(null);
                 setSceneMode('hybrid');
                 setActiveStoryScene(null);
               } else {
                 setSceneMode('cinematic');
                 setCinematicShot('salon-wide');
                 setActiveStoryScene(buildChapterOneScene(characterName));
               }
             } else if (activeStoryScene.id === CHAPTER_ONE_ID) {
               markStoryEventSeen(activeStoryScene.id);
               setCinematicShot('gameplay-handoff');
               setSceneMode('interior');
               setActiveStoryScene(null);
               setLastFeedback('Pelanggan pertama sudah datang. Mulai konsultasi sebelum mengambil clipper.');
               const firstCustomer = buildChapterOneCustomer();
               spawnCustomer(firstCustomer);
               window.setTimeout(() => {
                 const state = useGameStore.getState();
                 if (!state.activeCustomer && state.queue.some((customer) => customer.id === firstCustomer.id)) {
                   state.callNextCustomer();
                   setCinematicShot(null);
                   setSceneMode('interior');
                 }
               }, 650);
             } else {
               markStoryEventSeen(activeStoryScene.id);
               setCinematicShot(null);
               setSceneMode('hybrid');
               setActiveStoryScene(null);
             }
           }}
        />
      )}
    </main>
  );
}
