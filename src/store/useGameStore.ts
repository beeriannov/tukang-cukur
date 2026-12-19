import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  AchievementItem,
  AudioSettings,
  CustomerNPC,
  CustomerReview,
  DailyReportPoint,
  EmployeeRole,
  HiredEmployee,
  MissionItem,
  ReturningCustomerMemory,
  PlayerHudState,
  TimeOfDay,
  TransactionRecord,
  WeatherType,
} from '@/types/game';
import { makeId } from '@/lib/audio';
import {
  BRANCHES_CATALOG,
  EMPLOYEE_BONUS_COST,
  EMPLOYEE_TRAINING_COST,
  GAME_BALANCE,
  getUpgradeModifiers,
  MAX_EMPLOYEES,
  CUSTOMER_PERSONALITIES,
  EMPLOYEE_ROLES_CATALOG,
  INITIAL_ACHIEVEMENTS,
  NPC_NAMES,
  NPC_SHIRT_COLORS,
  SKILL_TREE_CATALOG,
  UPGRADES_CATALOG,
} from '@/lib/gameData';

export interface ClockTickResult {
  advanceMessage: string | null;
  leftMessages: string[];
}

interface GameStore extends PlayerHudState {
  activeBranchId: string;
  weather: WeatherType;
  priceMultiplier: number;
  promoActive: boolean;
  utilityBillPerDay: number;
  reviews: CustomerReview[];
  dailyHistory: DailyReportPoint[];
  queue: CustomerNPC[];
  activeCustomer: CustomerNPC | null;
  isMinigameOpen: boolean;
  installedUpgrades: string[];
  unlockedSkills: string[];
  employees: HiredEmployee[];
  ownedBranches: string[];
  transactions: TransactionRecord[];
  missions: MissionItem[];
  achievements: AchievementItem[];
  soundEnabled: boolean;
  bestScore: number;
  phaseElapsed: number;
  lostToday: number;
  servedToday: number;
  goodToday: number;
  servedWeek: number;
  weekStartDay: number;
  storyCompletedOpening: boolean;
  storySeenEvents: string[];
  mentorRelationship: number;
  customerMemories: Record<string, ReturningCustomerMemory>;
  audioSettings: AudioSettings;

  setHud: (hud: Partial<PlayerHudState>) => void;
  toggleSound: () => void;
  setAudioSettings: (patch: Partial<AudioSettings>) => void;
  markOpeningComplete: () => void;
  markStoryEventSeen: (eventId: string) => void;
  recordCustomerVisit: (name: string, serviceName: string, score: number) => void;
  applyStoryEffect: (effect: { cash?: number; reputation?: number; xp?: number; mentorRelationship?: number }) => void;
  setPriceMultiplier: (val: number) => void;
  togglePromo: () => void;
  cycleWeather: () => void;
  advanceTime: () => string;
  tickClock: (paused: boolean, dtSeconds: number) => ClockTickResult;
  registerLostCustomer: () => void;
  spawnCustomer: (npc: CustomerNPC) => void;
  callNextCustomer: () => void;
  closeMinigame: () => void;
  finishCustomer: (
    customerName: string,
    serviceName: string,
    score: number,
    amountPaid: number,
    xpEarned: number,
    repAdded: number,
    newLevel: number
  ) => void;
  buyUpgrade: (slug: string) => { ok: boolean; message: string };
  hireEmployee: (role: EmployeeRole) => { ok: boolean; message: string };
  trainEmployee: (employeeId: string) => { ok: boolean; message: string };
  giveBonusEmployee: (employeeId: string) => { ok: boolean; message: string };
  fireEmployee: (employeeId: string) => void;
  openBranch: (branchId: string) => { ok: boolean; message: string };
  claimMission: (missionId: string) => void;
  unlockSkill: (skillId: string) => { ok: boolean; message: string };
  resetLocalProgress: () => void;
}

const TIME_ORDER: TimeOfDay[] = ['morning', 'afternoon', 'evening', 'night'];
const WEATHER_ORDER: WeatherType[] = ['sunny', 'rain', 'hot'];

const INITIAL_MISSIONS: MissionItem[] = [
  { id: 'daily-10-cust', title: 'Layani 10 Pelanggan', progress: 0, target: 10, rewardCash: 150000, rewardXp: 100, claimed: false, scope: 'daily' },
  { id: 'daily-5-good', title: 'Dapatkan 5 Rating Bagus (80+)', progress: 0, target: 5, rewardCash: 100000, rewardXp: 80, claimed: false, scope: 'daily' },
  { id: 'daily-500k', title: 'Kumpulkan Omzet Rp500.000', progress: 0, target: 500000, rewardCash: 200000, rewardXp: 120, claimed: false, scope: 'daily' },
  { id: 'hire-first', title: 'Rekrut Karyawan Pertama', progress: 0, target: 1, rewardCash: 400000, rewardXp: 200, claimed: false, scope: 'milestone' },
  { id: 'weekly-25-cust', title: 'Target Mingguan: 25 Pelanggan', progress: 0, target: 25, rewardCash: 550000, rewardXp: 300, claimed: false, scope: 'weekly' },
  { id: 'weekly-branch', title: 'Miliki 2 Cabang', progress: 1, target: 2, rewardCash: 1200000, rewardXp: 450, claimed: false, scope: 'milestone' },
];

const SAVE_VERSION = 5;

interface AchievementContext {
  served: number;
  good: number;
  score?: number;
  balance: number;
  level: number;
}

function evaluateAchievements(
  achievements: AchievementItem[],
  ctx: AchievementContext
): { achievements: AchievementItem[]; bonusCash: number } {
  let bonusCash = 0;
  const next = achievements.map((a) => {
    if (a.unlocked) return a;
    const unlock =
      (a.id === 'first-customer' && ctx.served >= 1) ||
      (a.id === 'perfect-haircut' && (ctx.score ?? 0) >= 95) ||
      (a.id === 'first-million' && ctx.balance >= 10000000) ||
      (a.id === '100-happy' && ctx.good >= 100) ||
      (a.id === 'barber-legend' && ctx.level >= 10);
    if (!unlock) return a;
    bonusCash += a.rewardCash;
    return { ...a, unlocked: true };
  });
  return { achievements: next, bonusCash };
}

/** Reset misi sesuai scope. Milestone tidak pernah di-reset. */
function resetMissionsByScope(missions: MissionItem[], scopes: Array<'daily' | 'weekly'>): MissionItem[] {
  return missions.map((m) =>
    m.scope && scopes.includes(m.scope as 'daily' | 'weekly') ? { ...m, progress: 0, claimed: false } : m
  );
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      characterName: 'Pemula Barber',
      level: 1,
      xp: 0,
      reputation: 0,
      balance: 5000000,
      dailyRevenue: 0,
      dailyExpense: 0,
      customersServed: 0,
      goodRatingsCount: 0,
      inGameDay: 1,
      timeOfDay: 'morning',
      activeBranchId: 'bekasi-hq',
      weather: 'sunny',
      priceMultiplier: 1.0,
      promoActive: false,
      utilityBillPerDay: 25000,
      reviews: [],
      dailyHistory: [],
      queue: [],
      activeCustomer: null,
      isMinigameOpen: false,
      installedUpgrades: [],
      unlockedSkills: [],
      employees: [],
      ownedBranches: ['bekasi-hq'],
      transactions: [],
      missions: INITIAL_MISSIONS,
      achievements: INITIAL_ACHIEVEMENTS,
      soundEnabled: true,
      bestScore: 0,
      phaseElapsed: 0,
      lostToday: 0,
      servedToday: 0,
      goodToday: 0,
      servedWeek: 0,
      weekStartDay: 1,
      storyCompletedOpening: false,
      storySeenEvents: [],
      mentorRelationship: 10,
      customerMemories: {},
      audioSettings: {
        voiceVolume: 0.9,
        musicVolume: 0.3,
        ambientVolume: 0.4,
        sfxVolume: 0.7,
        useBrowserVoiceFallback: true,
      },

      setHud: (hud) => set((state) => ({ ...state, ...hud })),
      toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),
      setAudioSettings: (patch) =>
        set((state) => ({
          audioSettings: { ...(state.audioSettings ?? { voiceVolume: 0.9, musicVolume: 0.3, ambientVolume: 0.4, sfxVolume: 0.7, useBrowserVoiceFallback: true }), ...patch },
        })),
      markOpeningComplete: () => set({ storyCompletedOpening: true }),
      markStoryEventSeen: (eventId) =>
        set((state) => ({
          storySeenEvents: state.storySeenEvents?.includes(eventId)
            ? state.storySeenEvents
            : [...(state.storySeenEvents ?? []), eventId],
        })),
      recordCustomerVisit: (name: string, serviceName: string, score: number) =>
        set((state) => {
          const prev = state.customerMemories?.[name];
          return {
            customerMemories: {
              ...(state.customerMemories ?? {}),
              [name]: {
                name,
                visits: (prev?.visits ?? 0) + 1,
                lastScore: score,
                lastService: serviceName,
                note:
                  score >= 85
                    ? 'Sangat puas dengan kunjungan terakhir'
                    : score >= 65
                    ? 'Cukup puas dan bersedia kembali'
                    : 'Minta lebih hati-hati di kunjungan berikutnya',
              },
            },
          };
        }),
      applyStoryEffect: (effect) =>
        set((state) => {
          const newXp = state.xp + (effect.xp ?? 0);
          const cashDelta = effect.cash ?? 0;
          const newTx =
            cashDelta !== 0
              ? [
                  {
                    id: makeId(),
                    txType: (cashDelta > 0 ? 'income' : 'expense') as 'income' | 'expense',
                    category: 'story',
                    amount: Math.abs(cashDelta),
                    description: cashDelta > 0 ? 'Bonus Cerita' : 'Keputusan Bisnis Cerita',
                    timeLabel: `Hari ${state.inGameDay}`,
                  },
                  ...state.transactions,
                ].slice(0, 60)
              : state.transactions;
          const storyBalance = Math.max(0, state.balance + cashDelta);
          const storyLevel = Math.min(10, 1 + Math.floor(newXp / 500));
          const storyAch = evaluateAchievements(state.achievements, {
            served: state.customersServed,
            good: state.goodRatingsCount,
            balance: storyBalance,
            level: storyLevel,
          });
          return {
            balance: storyBalance + storyAch.bonusCash,
            achievements: storyAch.achievements,
            reputation: Math.max(0, state.reputation + (effect.reputation ?? 0)),
            xp: newXp,
            level: storyLevel,
            mentorRelationship: Math.max(0, Math.min(100, (state.mentorRelationship ?? 10) + (effect.mentorRelationship ?? 0))),
            transactions: newTx,
          };
        }),

      setPriceMultiplier: (val) => set({ priceMultiplier: Math.max(0.8, Math.min(1.3, Number(val.toFixed(2)))) }),
      togglePromo: () => set((state) => ({ promoActive: !state.promoActive })),
      cycleWeather: () =>
        set((state) => {
          const next = WEATHER_ORDER[(WEATHER_ORDER.indexOf(state.weather ?? 'sunny') + 1) % WEATHER_ORDER.length];
          return { weather: next };
        }),

      advanceTime: () => {
        const state = get();
        const idx = TIME_ORDER.indexOf(state.timeOfDay);
        if (idx < TIME_ORDER.length - 1) {
          set({ timeOfDay: TIME_ORDER[idx + 1], phaseElapsed: 0 });
          return `Waktu berlanjut ke ${TIME_ORDER[idx + 1] === 'afternoon' ? 'Siang' : TIME_ORDER[idx + 1] === 'evening' ? 'Sore' : 'Malam'}.`;
        }

        const hasLeaderAura = (state.unlockedSkills ?? []).includes('leader-aura');
        const hasSmartOps = (state.unlockedSkills ?? []).includes('smart-ops');
        // Omzet pasif cair penuh hanya jika pemain aktif melayani pelanggan hari itu.
        const activity = Math.min(1, (state.servedToday ?? 0) / GAME_BALANCE.PASSIVE_ACTIVITY_TARGET);
        const empIncomeRaw = state.employees.reduce((s, e) => s + e.passiveIncomePerDay, 0);
        const empIncomeFull = hasLeaderAura ? Math.round(empIncomeRaw * 1.15) : empIncomeRaw;
        const empIncome = Math.round(empIncomeFull * activity);
        const empSalary = state.employees.reduce((s, e) => s + e.salaryPerDay, 0);
        const branchIncomeFull = state.ownedBranches.reduce((s, id) => {
          const b = BRANCHES_CATALOG.find((x) => x.id === id);
          return s + (b ? b.dailyRevenueBase : 0);
        }, 0);
        const branchIncome = Math.round(branchIncomeFull * activity);
        const branchRent = state.ownedBranches.reduce((s, id) => {
          const b = BRANCHES_CATALOG.find((x) => x.id === id);
          return s + (b ? b.rentPerDay : 0);
        }, 0);
        const utilityCostBase = (state.utilityBillPerDay ?? 25000) * Math.max(1, state.ownedBranches.length);
        const utilityCost = hasSmartOps ? Math.round(utilityCostBase * 0.8) : utilityCostBase;

        const totalIncome = empIncome + branchIncome;
        const totalExpense = empSalary + branchRent + utilityCost;
        const net = totalIncome - totalExpense;
        const nextDay = state.inGameDay + 1;
        const nextWeather = WEATHER_ORDER[nextDay % WEATHER_ORDER.length];

        const newTxs: TransactionRecord[] = [];
        if (totalIncome > 0) {
          newTxs.push({
            id: makeId(),
            txType: 'income',
            category: 'passive',
            amount: totalIncome,
            description: `Omzet Karyawan & Cabang (Hari ${state.inGameDay}${activity < 1 ? `, aktivitas ${Math.round(activity * 100)}%` : ''})`,
            timeLabel: `Hari ${state.inGameDay}`,
          });
        }
        if (totalExpense > 0) {
          newTxs.push({
            id: makeId(),
            txType: 'expense',
            category: 'operational',
            amount: totalExpense,
            description: `Sewa, Listrik/Air & Gaji (Hari ${state.inGameDay})`,
            timeLabel: `Hari ${state.inGameDay}`,
          });
        }

        const prevHist = state.dailyHistory ?? [];
        const todayEntry = prevHist.find((h) => h.day === state.inGameDay);
        const updatedHist = todayEntry
          ? prevHist.map((h) =>
              h.day === state.inGameDay
                ? {
                    ...h,
                    revenue: h.revenue + totalIncome,
                    expense: h.expense + totalExpense,
                    net: h.revenue + totalIncome - (h.expense + totalExpense),
                  }
                : h
            )
          : [
              ...prevHist,
              {
                day: state.inGameDay,
                revenue: state.dailyRevenue + totalIncome,
                expense: state.dailyExpense + totalExpense,
                customers: 0,
                net: state.dailyRevenue + totalIncome - (state.dailyExpense + totalExpense),
              },
            ];

        const newWeek = nextDay - (state.weekStartDay ?? 1) >= 7;
        const resetScopes: Array<'daily' | 'weekly'> = newWeek ? ['daily', 'weekly'] : ['daily'];

        set({
          missions: resetMissionsByScope(state.missions, resetScopes),
          servedToday: 0,
          goodToday: 0,
          servedWeek: newWeek ? 0 : state.servedWeek ?? 0,
          weekStartDay: newWeek ? nextDay : state.weekStartDay ?? 1,
          timeOfDay: 'morning',
          phaseElapsed: 0,
          lostToday: 0,
          inGameDay: nextDay,
          weather: nextWeather,
          balance: Math.max(0, state.balance + net),
          dailyRevenue: 0,
          dailyExpense: 0,
          dailyHistory: updatedHist.slice(-30),
          employees: state.employees.map((e) => ({ ...e, satisfaction: Math.max(40, e.satisfaction - 2) })),
          transactions: [...newTxs, ...state.transactions].slice(0, 60),
        });

        const activityNote =
          activity < 1 && (empIncomeFull > 0 || branchIncomeFull > 0)
            ? ` (omzet pasif hanya ${Math.round(activity * 100)}% — layani min. ${GAME_BALANCE.PASSIVE_ACTIVITY_TARGET} pelanggan/hari)`
            : '';
        return `Hari ${nextDay} dimulai! Net operasional kemarin: ${net >= 0 ? '+' : ''}Rp${net.toLocaleString('id-ID')}${activityNote}`;
      },

      registerLostCustomer: () => set((state) => ({ lostToday: (state.lostToday ?? 0) + 1 })),

      tickClock: (paused, dtSeconds) => {
        const state = get();
        const result: ClockTickResult = { advanceMessage: null, leftMessages: [] };
        if (paused || state.isMinigameOpen || dtSeconds <= 0) return result;

        // 1) Kesabaran pelanggan di antrean menurun.
        const mods = getUpgradeModifiers(state.installedUpgrades);
        const priceFactor = Math.max(
          0.6,
          1 + ((state.priceMultiplier ?? 1) - 1) * GAME_BALANCE.PRICE_PATIENCE_SENSITIVITY
        );
        const decay = GAME_BALANCE.PATIENCE_DECAY_PER_SEC * mods.patienceDecayMult * priceFactor * dtSeconds;

        let reputation = state.reputation;
        let reviews = state.reviews ?? [];
        let lostToday = state.lostToday ?? 0;
        const stay: CustomerNPC[] = [];
        for (const c of state.queue) {
          const patience = c.patience - decay;
          if (patience > 0) {
            stay.push({ ...c, patience });
            continue;
          }
          reputation = Math.max(0, reputation - GAME_BALANCE.LEAVE_REP_PENALTY);
          lostToday += 1;
          reviews = [
            {
              id: makeId(),
              customerName: c.name,
              serviceName: c.serviceName,
              rating: 1,
              comment: 'Antre terlalu lama, akhirnya saya pergi.',
              timeLabel: `Hari ${state.inGameDay}`,
              personalityLabel: c.personalityLabel ?? 'Pelanggan',
            },
            ...reviews,
          ].slice(0, 30);
          result.leftMessages.push(`${c.name} pergi karena antre terlalu lama (-${GAME_BALANCE.LEAVE_REP_PENALTY} Rep).`);
        }

        // 2) Jam in-game berjalan.
        const elapsed = (state.phaseElapsed ?? 0) + dtSeconds;
        set({
          queue: stay,
          reputation,
          reviews,
          lostToday,
          phaseElapsed: Math.min(elapsed, GAME_BALANCE.PHASE_SECONDS),
        });

        if (elapsed >= GAME_BALANCE.PHASE_SECONDS) {
          result.advanceMessage = get().advanceTime();
        }
        return result;
      },

      spawnCustomer: (npc) =>
        set((state) => {
          if (state.queue.length >= 5) return state;
          return { queue: [...state.queue, npc] };
        }),

      callNextCustomer: () => {
        const { queue, activeCustomer } = get();
        if (activeCustomer || queue.length === 0) return;
        const [next, ...rest] = queue;
        set({
          queue: rest,
          activeCustomer: { ...next, state: 'serving' },
          isMinigameOpen: true,
        });
      },

      closeMinigame: () =>
        set((state) => {
          if (!state.activeCustomer) {
            return { isMinigameOpen: false, activeCustomer: null };
          }
          const returned: CustomerNPC = { ...state.activeCustomer, state: 'waiting' };
          const nextQueue = [
            returned,
            ...state.queue.filter((c) => c.id !== returned.id),
          ];
          return {
            isMinigameOpen: false,
            activeCustomer: null,
            queue: nextQueue,
          };
        }),

      finishCustomer: (customerName, serviceName, score, amountPaid, xpEarned, repAdded, newLevel) =>
        set((state) => {
          if (!state.activeCustomer) return state;
          const isGood = score >= 80;
          const newDailyRev = state.dailyRevenue + amountPaid;
          const newServed = state.customersServed + 1;
          const newGood = state.goodRatingsCount + (isGood ? 1 : 0);
          const newServedToday = (state.servedToday ?? 0) + 1;
          const newGoodToday = (state.goodToday ?? 0) + (isGood ? 1 : 0);
          const newServedWeek = (state.servedWeek ?? 0) + 1;
          const newBalance = state.balance + amountPaid;

          const starRating =
            score >= 92 ? 5 : score >= 80 ? 4 : score >= 65 ? 3 : score >= 50 ? 2 : 1;

          const pKey = state.activeCustomer?.personality ?? 'ramah';
          const pTpl = CUSTOMER_PERSONALITIES.find((p) => p.key === pKey) ?? CUSTOMER_PERSONALITIES[0];

          const newReview: CustomerReview = {
            id: makeId(),
            customerName,
            serviceName,
            rating: starRating,
            comment: starRating >= 4 ? pTpl.reviewGood : pTpl.reviewBad,
            timeLabel: `Hari ${state.inGameDay}`,
            personalityLabel: pTpl.label,
          };

          const newTx: TransactionRecord = {
            id: makeId(),
            txType: 'income',
            category: 'haircut',
            amount: amountPaid,
            description: `${serviceName} — ${customerName} (${starRating}★, Skor ${score})`,
            timeLabel: `Hari ${state.inGameDay}`,
          };

          const prevHist = state.dailyHistory ?? [];
          const hasToday = prevHist.some((h) => h.day === state.inGameDay);
          const updatedHist = hasToday
            ? prevHist.map((h) =>
                h.day === state.inGameDay
                  ? {
                      ...h,
                      revenue: h.revenue + amountPaid,
                      customers: h.customers + 1,
                      net: h.revenue + amountPaid - h.expense,
                    }
                  : h
              )
            : [
                ...prevHist,
                {
                  day: state.inGameDay,
                  revenue: amountPaid,
                  expense: state.dailyExpense,
                  customers: 1,
                  net: amountPaid - state.dailyExpense,
                },
              ];

          const updatedMissions = state.missions.map((m) => {
            if (m.claimed) return m;
            if (m.id === 'daily-10-cust') return { ...m, progress: Math.min(m.target, newServedToday) };
            if (m.id === 'daily-5-good') return { ...m, progress: Math.min(m.target, newGoodToday) };
            if (m.id === 'daily-500k') return { ...m, progress: Math.min(m.target, newDailyRev) };
            if (m.id === 'weekly-25-cust') return { ...m, progress: Math.min(m.target, newServedWeek) };
            return m;
          });

          const { achievements: updatedAchievements, bonusCash } = evaluateAchievements(state.achievements, {
            served: newServed,
            good: newGood,
            score,
            balance: newBalance,
            level: newLevel,
          });

          return {
            balance: newBalance + bonusCash,
            dailyRevenue: newDailyRev,
            xp: state.xp + xpEarned,
            reputation: Math.max(0, state.reputation + repAdded),
            level: newLevel,
            customersServed: newServed,
            goodRatingsCount: newGood,
            servedToday: newServedToday,
            goodToday: newGoodToday,
            servedWeek: newServedWeek,
            bestScore: Math.max(state.bestScore, score),
            activeCustomer: null,
            isMinigameOpen: false,
            reviews: [newReview, ...(state.reviews ?? [])].slice(0, 30),
            dailyHistory: updatedHist.slice(-30),
            transactions: [newTx, ...state.transactions].slice(0, 60),
            missions: updatedMissions,
            achievements: updatedAchievements,
          };
        }),

      buyUpgrade: (slug) => {
        const state = get();
        const item = UPGRADES_CATALOG.find((u) => u.slug === slug);
        if (!item) return { ok: false, message: 'Upgrade tidak ditemukan.' };
        if (state.installedUpgrades.includes(slug)) {
          return { ok: false, message: 'Upgrade sudah terpasang.' };
        }
        if (state.level < item.requiredLevel) {
          return { ok: false, message: `Butuh minimal Lv.${item.requiredLevel}.` };
        }
        if (state.balance < item.cost) {
          return { ok: false, message: 'Saldo belum cukup!' };
        }

        const newTx: TransactionRecord = {
          id: makeId(),
          txType: 'expense',
          category: 'upgrade',
          amount: item.cost,
          description: `Beli Upgrade: ${item.name}`,
          timeLabel: `Hari ${state.inGameDay}`,
        };

        set({
          balance: state.balance - item.cost,
          dailyExpense: state.dailyExpense + item.cost,
          reputation: state.reputation + item.reputationBonus,
          installedUpgrades: [...state.installedUpgrades, slug],
          transactions: [newTx, ...state.transactions].slice(0, 60),
        });

        return { ok: true, message: `${item.name} berhasil dipasang! (+${item.reputationBonus} Reputasi)` };
      },

      hireEmployee: (role) => {
        const state = get();
        const tpl = EMPLOYEE_ROLES_CATALOG.find((r) => r.role === role);
        if (!tpl) return { ok: false, message: 'Posisi tidak ditemukan.' };
        if (state.level < tpl.requiredLevel) {
          return { ok: false, message: `Butuh minimal Lv.${tpl.requiredLevel} untuk merekrut ${tpl.roleLabel}.` };
        }
        if (state.balance < tpl.hiringFee) {
          return { ok: false, message: `Saldo kurang! Butuh Rp${tpl.hiringFee.toLocaleString('id-ID')}.` };
        }
        if (state.employees.length >= MAX_EMPLOYEES) {
          return { ok: false, message: 'Maksimal 6 karyawan aktif di dashboard ini.' };
        }

        const name = NPC_NAMES[Math.floor(Math.random() * NPC_NAMES.length)];
        const shirtColor = NPC_SHIRT_COLORS[Math.floor(Math.random() * NPC_SHIRT_COLORS.length)];
        const emp: HiredEmployee = {
          id: makeId(),
          name,
          role: tpl.role,
          roleLabel: tpl.roleLabel,
          skill: tpl.baseSkill,
          speed: tpl.baseSpeed,
          salaryPerDay: tpl.salaryPerDay,
          passiveIncomePerDay: tpl.passiveIncomePerDay,
          satisfaction: 85,
          shirtColor,
        };

        const newEmployees = [...state.employees, emp];
        let bonusCash = 0;
        const updatedAchievements = state.achievements.map((a) => {
          if (!a.unlocked && a.id === 'first-employee' && newEmployees.length >= 1) {
            bonusCash += a.rewardCash;
            return { ...a, unlocked: true };
          }
          return a;
        });

        const updatedMissions = state.missions.map((m) =>
          m.id === 'hire-first' && !m.claimed ? { ...m, progress: Math.min(m.target, newEmployees.length) } : m
        );

        const newTx: TransactionRecord = {
          id: makeId(),
          txType: 'expense',
          category: 'recruitment',
          amount: tpl.hiringFee,
          description: `Rekrut ${tpl.roleLabel}: ${name}`,
          timeLabel: `Hari ${state.inGameDay}`,
        };

        set({
          balance: state.balance - tpl.hiringFee + bonusCash,
          dailyExpense: state.dailyExpense + tpl.hiringFee,
          employees: newEmployees,
          achievements: updatedAchievements,
          missions: updatedMissions,
          transactions: [newTx, ...state.transactions].slice(0, 60),
        });

        return { ok: true, message: `${name} (${tpl.roleLabel}) resmi bergabung!` };
      },

      trainEmployee: (employeeId) => {
        const state = get();
        const cost = EMPLOYEE_TRAINING_COST;
        const emp = state.employees.find((e) => e.id === employeeId);
        if (!emp) return { ok: false, message: 'Karyawan tidak ditemukan.' };
        if (state.balance < cost) return { ok: false, message: 'Saldo kurang (butuh Rp350.000).' };

        const newTx: TransactionRecord = {
          id: makeId(),
          txType: 'expense',
          category: 'training',
          amount: cost,
          description: `Training Karyawan: ${emp.name}`,
          timeLabel: `Hari ${state.inGameDay}`,
        };

        set({
          balance: state.balance - cost,
          dailyExpense: state.dailyExpense + cost,
          employees: state.employees.map((e) =>
            e.id === employeeId
              ? {
                  ...e,
                  skill: Math.min(100, e.skill + 8),
                  speed: Math.min(100, e.speed + 6),
                  passiveIncomePerDay: Math.round(e.passiveIncomePerDay * 1.15),
                  satisfaction: Math.min(100, e.satisfaction + 5),
                }
              : e
          ),
          transactions: [newTx, ...state.transactions].slice(0, 60),
        });

        return { ok: true, message: `${emp.name} selesai training! Omzet pasif naik +15%.` };
      },

      giveBonusEmployee: (employeeId) => {
        const state = get();
        const bonus = EMPLOYEE_BONUS_COST;
        const emp = state.employees.find((e) => e.id === employeeId);
        if (!emp) return { ok: false, message: 'Karyawan tidak ditemukan.' };
        if (state.balance < bonus) return { ok: false, message: 'Saldo kurang (butuh Rp150.000).' };

        const newTx: TransactionRecord = {
          id: makeId(),
          txType: 'expense',
          category: 'bonus',
          amount: bonus,
          description: `Bonus Karyawan: ${emp.name}`,
          timeLabel: `Hari ${state.inGameDay}`,
        };

        set({
          balance: state.balance - bonus,
          dailyExpense: state.dailyExpense + bonus,
          employees: state.employees.map((e) =>
            e.id === employeeId
              ? {
                  ...e,
                  satisfaction: Math.min(100, e.satisfaction + 12),
                  speed: Math.min(100, e.speed + 3),
                }
              : e
          ),
          transactions: [newTx, ...state.transactions].slice(0, 60),
        });

        return { ok: true, message: `Bonus Rp150.000 diberikan ke ${emp.name}! Kepuasan +12%.` };
      },

      fireEmployee: (employeeId) =>
        set((state) => ({
          employees: state.employees.filter((e) => e.id !== employeeId),
        })),

      openBranch: (branchId) => {
        const state = get();
        const branch = BRANCHES_CATALOG.find((b) => b.id === branchId);
        if (!branch) return { ok: false, message: 'Cabang tidak ditemukan.' };
        if (state.ownedBranches.includes(branchId)) return { ok: false, message: 'Cabang sudah dimiliki.' };
        if (state.level < branch.requiredLevel) {
          return { ok: false, message: `Butuh minimal Lv.${branch.requiredLevel}.` };
        }
        if (state.balance < branch.openCost) {
          return { ok: false, message: `Saldo belum cukup (butuh Rp${branch.openCost.toLocaleString('id-ID')}).` };
        }

        const newBranches = [...state.ownedBranches, branchId];
        let bonusCash = 0;
        const updatedAchievements = state.achievements.map((a) => {
          if (!a.unlocked && a.id === 'first-branch' && newBranches.length >= 2) {
            bonusCash += a.rewardCash;
            return { ...a, unlocked: true };
          }
          return a;
        });

        const newTx: TransactionRecord = {
          id: makeId(),
          txType: 'expense',
          category: 'expansion',
          amount: branch.openCost,
          description: `Buka Cabang Baru: ${branch.name}`,
          timeLabel: `Hari ${state.inGameDay}`,
        };

        set({
          balance: state.balance - branch.openCost + bonusCash,
          dailyExpense: state.dailyExpense + branch.openCost,
          reputation: state.reputation + 20,
          ownedBranches: newBranches,
          missions: state.missions.map((m) => (m.id === 'weekly-branch' && !m.claimed ? { ...m, progress: Math.min(m.target, newBranches.length) } : m)),
          achievements: updatedAchievements,
          transactions: [newTx, ...state.transactions].slice(0, 60),
        });

        return { ok: true, message: `Selamat! Cabang ${branch.name} resmi dibuka (+20 Reputasi).` };
      },

      claimMission: (missionId) =>
        set((state) => {
          const m = state.missions.find((x) => x.id === missionId);
          if (!m || m.claimed || m.progress < m.target) return state;

          const newTx: TransactionRecord = {
            id: makeId(),
            txType: 'income',
            category: 'mission',
            amount: m.rewardCash,
            description: `Reward Misi: ${m.title}`,
            timeLabel: `Hari ${state.inGameDay}`,
          };

          const newXp = state.xp + m.rewardXp;
          const claimLevel = Math.min(10, 1 + Math.floor(newXp / 500));
          const claimBalance = state.balance + m.rewardCash;
          const claimAch = evaluateAchievements(state.achievements, {
            served: state.customersServed,
            good: state.goodRatingsCount,
            balance: claimBalance,
            level: claimLevel,
          });
          return {
            balance: claimBalance + claimAch.bonusCash,
            achievements: claimAch.achievements,
            xp: newXp,
            level: claimLevel,
            missions: state.missions.map((x) =>
              x.id === missionId ? { ...x, claimed: true } : x
            ),
            transactions: [newTx, ...state.transactions].slice(0, 60),
          };
        }),

      unlockSkill: (skillId) => {
        const state = get();
        const skill = SKILL_TREE_CATALOG.find((s) => s.id === skillId);
        if (!skill) return { ok: false, message: 'Skill tidak ditemukan.' };
        const owned = state.unlockedSkills ?? [];
        if (owned.includes(skillId)) return { ok: false, message: 'Skill sudah dibuka.' };
        if (state.level < skill.requiredLevel) {
          return { ok: false, message: `Butuh minimal Lv.${skill.requiredLevel}.` };
        }
        const spent = owned.reduce((sum, id) => {
          const item = SKILL_TREE_CATALOG.find((x) => x.id === id);
          return sum + (item?.costPoints ?? 1);
        }, 0);
        // Players earn 1 Skill Point at start + 1 per level gained
        const totalPoints = state.level;
        const available = Math.max(0, totalPoints - spent);
        if (available < skill.costPoints) {
          return { ok: false, message: `Skill Point kurang (tersisa ${available}, butuh ${skill.costPoints}). Naikkan level dulu!` };
        }
        set({ unlockedSkills: [...owned, skillId] });
        return { ok: true, message: `Skill "${skill.name}" berhasil dibuka!` };
      },

      resetLocalProgress: () =>
        set({
          level: 1,
          xp: 0,
          reputation: 0,
          balance: 5000000,
          dailyRevenue: 0,
          dailyExpense: 0,
          customersServed: 0,
          goodRatingsCount: 0,
          inGameDay: 1,
          timeOfDay: 'morning',
          weather: 'sunny',
          priceMultiplier: 1.0,
          promoActive: false,
          reviews: [],
          dailyHistory: [],
          queue: [],
          activeCustomer: null,
          isMinigameOpen: false,
          installedUpgrades: [],
          unlockedSkills: [],
          employees: [],
          ownedBranches: ['bekasi-hq'],
          transactions: [],
          missions: INITIAL_MISSIONS,
          achievements: INITIAL_ACHIEVEMENTS,
          bestScore: 0,
          servedToday: 0,
          goodToday: 0,
          servedWeek: 0,
          weekStartDay: 1,
        }),
    }),
    {
      name: 'tukang-cukur-save-v3',
      version: SAVE_VERSION,
      migrate: (persisted: unknown, fromVersion: number) => {
        let next = { ...((persisted ?? {}) as Partial<GameStore>) } as Partial<GameStore>;

        // v<4: misi harian/mingguan & achievement lama (progres kumulatif, claimed tak pernah reset).
        if (fromVersion < 4) {
          const day = next.inGameDay ?? 1;
          const oldMissions = next.missions ?? [];
          const missions = INITIAL_MISSIONS.map((tpl) => {
            const prev = oldMissions.find((m) => m.id === tpl.id);
            if (tpl.scope === 'milestone' && prev) {
              return { ...tpl, progress: Math.min(tpl.target, prev.progress), claimed: prev.claimed };
            }
            return tpl;
          });
          const oldAch = next.achievements ?? [];
          const achievements = INITIAL_ACHIEVEMENTS.map((tpl) => {
            const prev = oldAch.find((a) => a.id === tpl.id);
            return prev ? { ...tpl, unlocked: prev.unlocked } : tpl;
          });
          next = { ...next, missions, achievements, servedToday: 0, goodToday: 0, servedWeek: 0, weekStartDay: day };
        }

        // v<5: rebalance ekonomi — karyawan lama dihitung ulang dari katalog baru.
        // Jumlah training diturunkan dari skill (tiap training +8 skill, omzet x1.15).
        if (fromVersion < 5) {
          const employees = (next.employees ?? []).map((e) => {
            const tpl = EMPLOYEE_ROLES_CATALOG.find((r) => r.role === e.role);
            if (!tpl) return e;
            const trainings = Math.max(0, Math.round((e.skill - tpl.baseSkill) / 8));
            return {
              ...e,
              salaryPerDay: tpl.salaryPerDay,
              passiveIncomePerDay: Math.round(tpl.passiveIncomePerDay * Math.pow(1.15, trainings)),
            };
          });
          next = { ...next, employees };
        }

        return next as GameStore;
      },
      partialize: (state) => ({
        characterName: state.characterName,
        level: state.level,
        xp: state.xp,
        reputation: state.reputation,
        balance: state.balance,
        dailyRevenue: state.dailyRevenue,
        dailyExpense: state.dailyExpense,
        customersServed: state.customersServed,
        goodRatingsCount: state.goodRatingsCount,
        inGameDay: state.inGameDay,
        timeOfDay: state.timeOfDay,
        weather: state.weather,
        priceMultiplier: state.priceMultiplier,
        promoActive: state.promoActive,
        reviews: state.reviews,
        dailyHistory: state.dailyHistory,
        installedUpgrades: state.installedUpgrades,
        unlockedSkills: state.unlockedSkills,
        employees: state.employees,
        ownedBranches: state.ownedBranches,
        transactions: state.transactions,
        missions: state.missions,
        achievements: state.achievements,
        soundEnabled: state.soundEnabled,
        bestScore: state.bestScore,
        servedToday: state.servedToday,
        goodToday: state.goodToday,
        servedWeek: state.servedWeek,
        weekStartDay: state.weekStartDay,
        storyCompletedOpening: state.storyCompletedOpening,
        storySeenEvents: state.storySeenEvents,
        mentorRelationship: state.mentorRelationship,
        customerMemories: state.customerMemories,
        audioSettings: state.audioSettings,
      }),
    }
  )
);
