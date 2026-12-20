import { describe, expect, it } from 'vitest';
import { MAX_SAVE_BYTES, PERSISTED_KEYS, validateSaveBody } from '@/lib/saveSchema';
import { loadStore } from './helpers';

describe('validateSaveBody', () => {
  it('PERSISTED_KEYS sama persis dengan key yang disimpan store (partialize)', async () => {
    const { useGameStore } = await loadStore();
    const partialize = useGameStore.persist.getOptions().partialize!;
    const keys = Object.keys(partialize(useGameStore.getState())).sort();
    expect(keys).toEqual([...PERSISTED_KEYS].sort());
  });

  it('snapshot asli dari store lolos validasi', async () => {
    const { useGameStore } = await loadStore();
    const state = useGameStore.persist.getOptions().partialize!(useGameStore.getState());
    expect(validateSaveBody({ version: 5, state }).ok).toBe(true);
  });

  it('snapshot "terpenuhi" (semua array di batas maksimal) masih di bawah batas ukuran', async () => {
    const { useGameStore } = await loadStore();
    const base = useGameStore.persist.getOptions().partialize!(useGameStore.getState()) as Record<string, unknown>;
    const tx = { id: 'x'.repeat(30), type: 'income', category: 'haircut', amount: 99999, description: 'Basic Haircut (Skor 100) '.repeat(2), dayLabel: 'Hari 9999' };
    const state = {
      ...base,
      reviews: Array(30).fill({ id: 'r', customerName: 'Nama Panjang Sekali', serviceName: 'Slick Back', rating: 5, comment: 'x'.repeat(120), timeLabel: 'Hari 100', personalityLabel: 'Ramah' }),
      transactions: Array(60).fill(tx),
      dailyHistory: Array(30).fill({ day: 1, revenue: 1e6, expense: 1e5, customers: 20 }),
    };
    const json = JSON.stringify({ version: 5, state });
    expect(json.length).toBeLessThan(MAX_SAVE_BYTES / 2);
    expect(validateSaveBody({ version: 5, state }).ok).toBe(true);
  });

  const valid = () => ({ version: 5, state: { level: 3, balance: 1000, timeOfDay: 'morning', employees: [] } });

  it('menolak field tak dikenal (mis. is_admin)', () => {
    const r = validateSaveBody({ version: 5, state: { ...valid().state, isAdmin: true } });
    expect(r.ok).toBe(false);
  });
  it('menolak angka di luar batas, NaN, dan Infinity', () => {
    expect(validateSaveBody({ version: 5, state: { level: 99 } }).ok).toBe(false);
    expect(validateSaveBody({ version: 5, state: { balance: -1 } }).ok).toBe(false);
    expect(validateSaveBody({ version: 5, state: { balance: Number.POSITIVE_INFINITY } }).ok).toBe(false);
    expect(validateSaveBody({ version: 5, state: { xp: Number.NaN } }).ok).toBe(false);
    expect(validateSaveBody({ version: 5, state: { balance: 1e13 } }).ok).toBe(false);
  });
  it('menolak tipe salah', () => {
    expect(validateSaveBody({ version: 5, state: { level: '3' } }).ok).toBe(false);
    expect(validateSaveBody({ version: 5, state: { employees: 'banyak' } }).ok).toBe(false);
    expect(validateSaveBody({ version: 5, state: { installedUpgrades: [1, 2] } }).ok).toBe(false);
    expect(validateSaveBody({ version: 5, state: { timeOfDay: 'tengah-malam' } }).ok).toBe(false);
    expect(validateSaveBody({ version: 5, state: { soundEnabled: 'ya' } }).ok).toBe(false);
  });
  it('menolak array terlalu panjang dan payload terlalu besar', () => {
    expect(validateSaveBody({ version: 5, state: { employees: Array(13).fill({}) } }).ok).toBe(false);
    const huge = { version: 5, state: { customerMemories: { a: 'x'.repeat(MAX_SAVE_BYTES) } } };
    expect(validateSaveBody(huge).ok).toBe(false);
  });
  it('menolak body/version/state yang bukan objek atau tidak valid', () => {
    expect(validateSaveBody(null).ok).toBe(false);
    expect(validateSaveBody([]).ok).toBe(false);
    expect(validateSaveBody({ version: 'x', state: {} }).ok).toBe(false);
    expect(validateSaveBody({ version: 5, state: [] }).ok).toBe(false);
    expect(validateSaveBody({ version: 1000, state: {} }).ok).toBe(false);
  });
  it('menerima save lama yang belum punya field baru (kompatibel mundur)', () => {
    expect(validateSaveBody({ version: 3, state: { level: 2, balance: 5000000, inGameDay: 4 } }).ok).toBe(true);
  });
});
