import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  AchievementItem,
  CustomerNPC,
  EmployeeRole,
  HiredEmployee,
  MissionItem,
  PlayerHudState,
  TimeOfDay,
  TransactionRecord,
} from '@/types/game';
import {
  BRANCHES_CATALOG,
  EMPLOYEE_ROLES_CATALOG,
  INITIAL_ACHIEVEMENTS,
  NPC_NAMES,
  NPC_SHIRT_COLORS,
  UPGRADES_CATALOG,
} from '@/lib/gameData';

interface GameStore extends PlayerHudState {
  activeBranchId: string;
  queue: CustomerNPC[];
  activeCustomer: CustomerNPC | null;
  isMinigameOpen: boolean;
  installedUpgrades: string[];
  employees: HiredEmployee[];
  ownedBranches: string[];
  transactions: TransactionRecord[];
  missions: MissionItem[];
  achievements: AchievementItem[];
  soundEnabled: boolean;
  bestScore: number;

  setHud: (hud: Partial<PlayerHudState>) => void;
  toggleSound: () => void;
  advanceTime: () => string;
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
  fireEmployee: (employeeId: string) => void;
  openBranch: (branchId: string) => { ok: boolean; message: string };
  claimMission: (missionId: string) => void;
  resetLocalProgress: () => void;
}

const TIME_ORDER: TimeOfDay[] = ['morning', 'afternoon', 'evening', 'night'];

const INITIAL_MISSIONS: MissionItem[] = [
  { id: 'daily-10-cust', title: 'Layani 10 Pelanggan', progress: 0, target: 10, rewardCash: 150000, rewardXp: 100, claimed: false },
  { id: 'daily-5-good', title: 'Dapatkan 5 Rating Bagus (80+)', progress: 0, target: 5, rewardCash: 100000, rewardXp: 80, claimed: false },
  { id: 'daily-500k', title: 'Kumpulkan Omzet Rp500.000', progress: 0, target: 500000, rewardCash: 200000, rewardXp: 120, claimed: false },
  { id: 'hire-first', title: 'Rekrut 1 Karyawan', progress: 0, target: 1, rewardCash: 400000, rewardXp: 200, claimed: false },
];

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
      queue: [],
      activeCustomer: null,
      isMinigameOpen: false,
      installedUpgrades: [],
      employees: [],
      ownedBranches: ['bekasi-hq'],
      transactions: [],
      missions: INITIAL_MISSIONS,
      achievements: INITIAL_ACHIEVEMENTS,
      soundEnabled: true,
      bestScore: 0,

      setHud: (hud) => set((state) => ({ ...state, ...hud })),
      toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),

      advanceTime: () => {
        const state = get();
        const idx = TIME_ORDER.indexOf(state.timeOfDay);
        if (idx < TIME_ORDER.length - 1) {
          set({ timeOfDay: TIME_ORDER[idx + 1] });
          return `Waktu berlanjut ke ${TIME_ORDER[idx + 1] === 'afternoon' ? 'Siang' : TIME_ORDER[idx + 1] === 'evening' ? 'Sore' : 'Malam'}.`;
        }

        // Ganti hari: hitung pemasukan pasif karyawan & cabang, lalu kurangi gaji + sewa
        const empIncome = state.employees.reduce((s, e) => s + e.passiveIncomePerDay, 0);
        const empSalary = state.employees.reduce((s, e) => s + e.salaryPerDay, 0);
        const branchIncome = state.ownedBranches.reduce((s, id) => {
          const b = BRANCHES_CATALOG.find((x) => x.id === id);
          return s + (b ? b.dailyRevenueBase : 0);
        }, 0);
        const branchRent = state.ownedBranches.reduce((s, id) => {
          const b = BRANCHES_CATALOG.find((x) => x.id === id);
          return s + (b ? b.rentPerDay : 0);
        }, 0);

        const totalIncome = empIncome + branchIncome;
        const totalExpense = empSalary + branchRent;
        const net = totalIncome - totalExpense;
        const nextDay = state.inGameDay + 1;

        const newTxs: TransactionRecord[] = [];
        if (totalIncome > 0) {
          newTxs.push({
            id: crypto.randomUUID(),
            txType: 'income',
            category: 'passive',
            amount: totalIncome,
            description: `Omzet Karyawan & Cabang (Hari ${state.inGameDay})`,
            timeLabel: `Hari ${state.inGameDay}`,
          });
        }
        if (totalExpense > 0) {
          newTxs.push({
            id: crypto.randomUUID(),
            txType: 'expense',
            category: 'operational',
            amount: totalExpense,
            description: `Sewa & Gaji Operasional (Hari ${state.inGameDay})`,
            timeLabel: `Hari ${state.inGameDay}`,
          });
        }

        set({
          timeOfDay: 'morning',
          inGameDay: nextDay,
          balance: Math.max(0, state.balance + net),
          dailyRevenue: 0,
          dailyExpense: 0,
          transactions: [...newTxs, ...state.transactions].slice(0, 40),
        });

        return `Hari ${nextDay} dimulai! Net operasional kemarin: ${net >= 0 ? '+' : ''}Rp${net.toLocaleString('id-ID')}`;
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

      closeMinigame: () => set({ isMinigameOpen: false, activeCustomer: null }),

      finishCustomer: (customerName, serviceName, score, amountPaid, xpEarned, repAdded, newLevel) =>
        set((state) => {
          const isGood = score >= 80;
          const newDailyRev = state.dailyRevenue + amountPaid;
          const newServed = state.customersServed + 1;
          const newGood = state.goodRatingsCount + (isGood ? 1 : 0);
          const newBalance = state.balance + amountPaid;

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

          let bonusCash = 0;
          const updatedAchievements = state.achievements.map((a) => {
            if (a.unlocked) return a;
            const shouldUnlock =
              (a.id === 'first-customer' && newServed >= 1) ||
              (a.id === 'perfect-haircut' && score >= 95) ||
              (a.id === 'first-million' && newBalance >= 10000000);
            if (shouldUnlock) {
              bonusCash += a.rewardCash;
              return { ...a, unlocked: true };
            }
            return a;
          });

          return {
            balance: newBalance + bonusCash,
            dailyRevenue: newDailyRev,
            xp: state.xp + xpEarned,
            reputation: state.reputation + repAdded,
            level: newLevel,
            customersServed: newServed,
            goodRatingsCount: newGood,
            bestScore: Math.max(state.bestScore, score),
            activeCustomer: null,
            isMinigameOpen: false,
            transactions: [newTx, ...state.transactions].slice(0, 40),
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
          transactions: [newTx, ...state.transactions].slice(0, 40),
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
        if (state.employees.length >= 6) {
          return { ok: false, message: 'Maksimal 6 karyawan aktif di dashboard ini.' };
        }

        const name = NPC_NAMES[Math.floor(Math.random() * NPC_NAMES.length)];
        const shirtColor = NPC_SHIRT_COLORS[Math.floor(Math.random() * NPC_SHIRT_COLORS.length)];
        const emp: HiredEmployee = {
          id: crypto.randomUUID(),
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
          id: crypto.randomUUID(),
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
          transactions: [newTx, ...state.transactions].slice(0, 40),
        });

        return { ok: true, message: `${name} (${tpl.roleLabel}) resmi bergabung!` };
      },

      trainEmployee: (employeeId) => {
        const state = get();
        const cost = 350000;
        const emp = state.employees.find((e) => e.id === employeeId);
        if (!emp) return { ok: false, message: 'Karyawan tidak ditemukan.' };
        if (state.balance < cost) return { ok: false, message: 'Saldo kurang (butuh Rp350.000).' };

        const newTx: TransactionRecord = {
          id: crypto.randomUUID(),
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
          transactions: [newTx, ...state.transactions].slice(0, 40),
        });

        return { ok: true, message: `${emp.name} selesai training! Omzet pasif naik +15%.` };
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
          id: crypto.randomUUID(),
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
          achievements: updatedAchievements,
          transactions: [newTx, ...state.transactions].slice(0, 40),
        });

        return { ok: true, message: `Selamat! Cabang ${branch.name} resmi dibuka (+20 Reputasi).` };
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
            transactions: [newTx, ...state.transactions].slice(0, 40),
          };
        }),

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
          queue: [],
          activeCustomer: null,
          isMinigameOpen: false,
          installedUpgrades: [],
          employees: [],
          ownedBranches: ['bekasi-hq'],
          transactions: [],
          missions: INITIAL_MISSIONS,
          achievements: INITIAL_ACHIEVEMENTS,
          bestScore: 0,
        }),
    }),
    {
      name: 'tukang-cukur-save-v3',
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
        installedUpgrades: state.installedUpgrades,
        employees: state.employees,
        ownedBranches: state.ownedBranches,
        transactions: state.transactions,
        missions: state.missions,
        achievements: state.achievements,
        soundEnabled: state.soundEnabled,
        bestScore: state.bestScore,
      }),
    }
  )
);
