/**
 * Validasi snapshot save sebelum disimpan ke cloud.
 * Ini sanity check (bentuk & rentang data), BUKAN anti-cheat: game single-player,
 * pemain tetap bisa mengubah save-nya sendiri.
 */

export const MAX_SAVE_BYTES = 256_000;

/** Harus sama persis dengan key di partialize() useGameStore (dijaga oleh tes). */
export const PERSISTED_KEYS = [
  'characterName', 'level', 'xp', 'reputation', 'balance', 'dailyRevenue', 'dailyExpense',
  'customersServed', 'goodRatingsCount', 'inGameDay', 'timeOfDay', 'weather', 'priceMultiplier',
  'promoActive', 'reviews', 'dailyHistory', 'installedUpgrades', 'unlockedSkills', 'employees',
  'ownedBranches', 'transactions', 'missions', 'achievements', 'soundEnabled', 'bestScore',
  'servedToday', 'goodToday', 'servedWeek', 'weekStartDay', 'storyCompletedOpening',
  'storySeenEvents', 'mentorRelationship', 'customerMemories', 'audioSettings',
] as const;

const NUMBER_RANGES: Record<string, [number, number]> = {
  level: [1, 10],
  xp: [0, 1_000_000],
  reputation: [0, 1_000_000],
  balance: [0, 1e12],
  dailyRevenue: [0, 1e12],
  dailyExpense: [0, 1e12],
  customersServed: [0, 1e7],
  goodRatingsCount: [0, 1e7],
  inGameDay: [1, 100_000],
  priceMultiplier: [0.5, 2],
  bestScore: [0, 100],
  servedToday: [0, 1e6],
  goodToday: [0, 1e6],
  servedWeek: [0, 1e6],
  weekStartDay: [1, 100_000],
  mentorRelationship: [0, 1000],
};

const ARRAY_LIMITS: Record<string, number> = {
  reviews: 100,
  dailyHistory: 60,
  installedUpgrades: 20,
  unlockedSkills: 30,
  employees: 12,
  ownedBranches: 12,
  transactions: 200,
  missions: 30,
  achievements: 30,
  storySeenEvents: 200,
};

const STRING_ARRAYS = new Set(['installedUpgrades', 'unlockedSkills', 'ownedBranches', 'storySeenEvents']);
const BOOLEANS = new Set(['promoActive', 'soundEnabled', 'storyCompletedOpening']);
const STRINGS = new Set(['characterName', 'timeOfDay', 'weather']);
const OBJECTS = new Set(['customerMemories', 'audioSettings']);
const TIMES = ['morning', 'afternoon', 'evening', 'night'];

export interface SaveBody {
  version: number;
  state: Record<string, unknown>;
}

export type SaveValidation = { ok: true; value: SaveBody } | { ok: false; error: string };

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export function validateSaveBody(body: unknown): SaveValidation {
  if (!isPlainObject(body)) return { ok: false, error: 'Body harus berupa objek' };
  const { version, state } = body;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 0 || version > 99) {
    return { ok: false, error: 'version tidak valid' };
  }
  if (!isPlainObject(state)) return { ok: false, error: 'state harus berupa objek' };

  let size = 0;
  try {
    size = JSON.stringify(body).length;
  } catch {
    return { ok: false, error: 'state tidak bisa diserialisasi' };
  }
  if (size > MAX_SAVE_BYTES) return { ok: false, error: 'Save terlalu besar' };

  const allowed = new Set<string>(PERSISTED_KEYS);
  for (const [key, value] of Object.entries(state)) {
    if (!allowed.has(key)) return { ok: false, error: `Field tidak dikenal: ${key}` };

    if (key in NUMBER_RANGES) {
      const [min, max] = NUMBER_RANGES[key];
      if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
        return { ok: false, error: `Nilai ${key} di luar batas` };
      }
    } else if (BOOLEANS.has(key)) {
      if (typeof value !== 'boolean') return { ok: false, error: `${key} harus boolean` };
    } else if (STRINGS.has(key)) {
      if (typeof value !== 'string' || value.length > 100) return { ok: false, error: `${key} harus teks pendek` };
      if (key === 'timeOfDay' && !TIMES.includes(value)) return { ok: false, error: 'timeOfDay tidak valid' };
    } else if (key in ARRAY_LIMITS) {
      if (!Array.isArray(value) || value.length > ARRAY_LIMITS[key]) {
        return { ok: false, error: `${key} harus daftar dengan maksimal ${ARRAY_LIMITS[key]} item` };
      }
      if (STRING_ARRAYS.has(key) && !value.every((x) => typeof x === 'string' && x.length <= 100)) {
        return { ok: false, error: `${key} harus daftar teks` };
      }
      if (!STRING_ARRAYS.has(key) && !value.every(isPlainObject)) {
        return { ok: false, error: `${key} harus daftar objek` };
      }
    } else if (OBJECTS.has(key)) {
      if (!isPlainObject(value)) return { ok: false, error: `${key} harus objek` };
    }
  }
  return { ok: true, value: { version, state } };
}
