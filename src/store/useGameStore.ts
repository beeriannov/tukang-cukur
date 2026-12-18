import { create } from 'zustand';
import {
  CustomerNPC,
  MissionItem,
  PlayerHudState,
  TimeOfDay,
  TransactionRecord,
} from '@/types/game';
import { UPGRADES_CATALOG } from '@/lib/gameData';

interface GameStore extends PlayerHudState {
  activeBranchId: string | null;
  queue: CustomerNPC[];
  activeCustomer: CustomerNPC | null;
  isMinigameOpen: boolean;
  installedUpgrades: string[];
  transactions: TransactionRecord[];
  missions: MissionItem[];
  soundEnabled: boolean;

  setHud: (hud: Partial<PlayerHudState>) => void;
  setActiveBranchId: (id: string) => void;
  toggleSound: () => void;
  advanceTime: () => void;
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
  claimMission: (missionId: string) => void;
}

const TIME_ORDER: TimeOfDay[] = ['morning', 'afternoon', 'evening', 'night'];

const INITIAL_MISSIONS: MissionItem[] = [
  { id: 'daily-10-cust', title: 'Layani 10 Pelanggan', progress: 0, target: 10, rewardCash: 150000, rewardXp: 100, claimed: false },
  { id: 'daily-5-good', title: 'Dapatkan 5 Rating Bagus (80+)', progress: 0, target: 5, rewardCash: 100000, rewardXp: 80, claimed: false },
  { id: 'daily-500k', title: 'Kumpulkan Omzet Rp500.000', progress: 0, target: 500000, rewardCash: 200000, rewardXp: 120, claimed: false },
];

export const useGameStore = create<GameStore>((set, get) => ({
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
  activeBranchId: null,
  queue: [],
  activeCustomer: null,
  isMinigameOpen: false,
  installedUpgrades: [],
  transactions: [],
  missions: INITIAL_MISSIONS,
  soundEnabled: true,

  setHud: (hud) => set((state) => ({ ...state, ...hud })),
  setActiveBranchId: (id) => set({ activeBranchId: id }),
  toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),

  advanceTime: () =>
    set((state) => {
      const idx = TIME_ORDER.indexOf(state.timeOfDay);
      if (idx < TIME_ORDER.length - 1) {
        return { timeOfDay: TIME_ORDER[idx + 1] };
      }
      return {
        timeOfDay: 'morning',
        inGameDay: state.inGameDay + 1,
        dailyRevenue: 0,
        dailyExpense: 0,
      };
    }),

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

  closeMinigame: () => set({ isMinigameOpen: false, activeCustomer: null }),

  finishCustomer: (customerName, serviceName, score, amountPaid, xpEarned, repAdded, newLevel) =>
    set((state) => {
      const isGood = score >= 80;
      const newDailyRev = state.dailyRevenue + amountPaid;
      const newServed = state.customersServed + 1;
      const newGood = state.goodRatingsCount + (isGood ? 1 : 0);

      const newTx: TransactionRecord = {
        id: crypto.randomUUID(),
        txType: 'income',
        category: 'haircut',
        amount: amountPaid,
        description: `${serviceName} — ${customerName} (Skor ${score})`,
        timeLabel: `Hari ${state.inGameDay}`,
      };

      const updatedMissions = state.missions.map((m) => {
        if (m.claimed) return m;
        if (m.id === 'daily-10-cust') return { ...m, progress: Math.min(m.target, newServed) };
        if (m.id === 'daily-5-good') return { ...m, progress: Math.min(m.target, newGood) };
        if (m.id === 'daily-500k') return { ...m, progress: Math.min(m.target, newDailyRev) };
        return m;
      });

      return {
        balance: state.balance + amountPaid,
        dailyRevenue: newDailyRev,
        xp: state.xp + xpEarned,
        reputation: state.reputation + repAdded,
        level: newLevel,
        customersServed: newServed,
        goodRatingsCount: newGood,
        activeCustomer: null,
        isMinigameOpen: false,
        transactions: [newTx, ...state.transactions].slice(0, 30),
        missions: updatedMissions,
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
      id: crypto.randomUUID(),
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
      transactions: [newTx, ...state.transactions].slice(0, 30),
    });

    return { ok: true, message: `${item.name} berhasil dipasang! (+${item.reputationBonus} Reputasi)` };
  },

  claimMission: (missionId) =>
    set((state) => {
      const m = state.missions.find((x) => x.id === missionId);
      if (!m || m.claimed || m.progress < m.target) return state;

      const newTx: TransactionRecord = {
        id: crypto.randomUUID(),
        txType: 'income',
        category: 'mission',
        amount: m.rewardCash,
        description: `Reward Misi: ${m.title}`,
        timeLabel: `Hari ${state.inGameDay}`,
      };

      const newXp = state.xp + m.rewardXp;
      return {
        balance: state.balance + m.rewardCash,
        xp: newXp,
        level: Math.min(10, 1 + Math.floor(newXp / 500)),
        missions: state.missions.map((x) =>
          x.id === missionId ? { ...x, claimed: true } : x
        ),
        transactions: [newTx, ...state.transactions].slice(0, 30),
      };
    }),
}));
