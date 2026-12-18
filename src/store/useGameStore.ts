import { create } from 'zustand';
import { CustomerNPC, PlayerHudState } from '@/types/game';

interface GameStore extends PlayerHudState {
  activeBranchId: string | null;
  queue: CustomerNPC[];
  activeCustomer: CustomerNPC | null;
  isMinigameOpen: boolean;
  setHud: (hud: Partial<PlayerHudState>) => void;
  setActiveBranchId: (id: string) => void;
  spawnCustomer: (npc: CustomerNPC) => void;
  callNextCustomer: () => void;
  closeMinigame: () => void;
  finishCustomer: (amountPaid: number, xpEarned: number, repAdded: number, newLevel: number) => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  characterName: 'Pemula Barber',
  level: 1,
  xp: 0,
  reputation: 0,
  balance: 5000000,
  dailyRevenue: 0,
  customersServed: 0,
  timeOfDay: 'morning',
  activeBranchId: null,
  queue: [],
  activeCustomer: null,
  isMinigameOpen: false,

  setHud: (hud) => set((state) => ({ ...state, ...hud })),
  setActiveBranchId: (id) => set({ activeBranchId: id }),

  spawnCustomer: (npc) =>
    set((state) => ({ queue: [...state.queue, npc] })),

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

  closeMinigame: () => set({ isMinigameOpen: false }),

  finishCustomer: (amountPaid, xpEarned, repAdded, newLevel) =>
    set((state) => ({
      balance: state.balance + amountPaid,
      dailyRevenue: state.dailyRevenue + amountPaid,
      xp: state.xp + xpEarned,
      reputation: state.reputation + repAdded,
      level: newLevel,
      customersServed: state.customersServed + 1,
      activeCustomer: null,
      isMinigameOpen: false,
    })),
}));
