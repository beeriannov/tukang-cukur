import { vi } from 'vitest';

/** Muat store Zustand dari nol dengan localStorage tiruan (opsional berisi save lama). */
export async function loadStore(seed?: { version: number; state: Record<string, unknown> }) {
  vi.resetModules();
  const mem: Record<string, string> = {};
  if (seed) mem['tukang-cukur-save-v3'] = JSON.stringify(seed);
  const ls = {
    getItem: (k: string) => mem[k] ?? null,
    setItem: (k: string, v: string) => {
      mem[k] = v;
    },
    removeItem: (k: string) => {
      delete mem[k];
    },
  };
  vi.stubGlobal('localStorage', ls);
  vi.stubGlobal('window', globalThis);
  const mod = await import('@/store/useGameStore');
  return { useGameStore: mod.useGameStore, storage: mem };
}

export function makeNpc(id: string, patience: number, price = 30000) {
  return {
    id,
    name: `N${id}`,
    category: 'regular',
    serviceSlug: 'basic-haircut',
    serviceName: 'Basic Haircut',
    price,
    difficulty: 1,
    patience,
    shirtColor: '#000000',
    state: 'waiting',
    personalityLabel: 'Santai',
  } as never;
}
