import { describe, expect, it } from 'vitest';
import { decideSync, furtherProgress, isFreshSnapshot, summarizeSnapshot } from '@/lib/cloudSave';
import { loadStore } from './helpers';

const snap = (state: Record<string, unknown>) => ({ version: 5, state });
const cloud = (state: Record<string, unknown>) => ({ version: 5, state, savedAt: '2026-12-19T05:00:00.000Z' });
const fresh = { level: 1, xp: 0, inGameDay: 1, customersServed: 0, balance: 5000000 };
const played = { level: 3, xp: 1200, inGameDay: 9, customersServed: 40, balance: 7000000 };
const played2 = { level: 4, xp: 1900, inGameDay: 14, customersServed: 70, balance: 9000000 };

describe('decideSync', () => {
  it('tidak ada cloud + lokal sudah dimainkan -> upload', () => {
    expect(decideSync(snap(played), null)).toBe('upload');
  });
  it('tidak ada cloud + lokal masih baru -> tidak perlu apa-apa', () => {
    expect(decideSync(snap(fresh), null)).toBe('none');
  });
  it('ada cloud + lokal masih baru (perangkat baru) -> download tanpa bertanya', () => {
    expect(decideSync(snap(fresh), cloud(played))).toBe('download');
  });
  it('cloud sama dengan lokal -> tidak perlu apa-apa', () => {
    expect(decideSync(snap(played), cloud({ ...played }))).toBe('none');
  });
  it('keduanya dimainkan dan berbeda -> tanya pemain', () => {
    expect(decideSync(snap(played), cloud(played2))).toBe('ask');
  });
});

describe('helper', () => {
  it('isFreshSnapshot & summarizeSnapshot', () => {
    expect(isFreshSnapshot(fresh)).toBe(true);
    expect(isFreshSnapshot(played)).toBe(false);
    expect(summarizeSnapshot(played)).toEqual({ level: 3, balance: 7000000, day: 9, customers: 40, xp: 1200 });
    expect(summarizeSnapshot({})).toEqual({ level: 1, balance: 0, day: 1, customers: 0, xp: 0 });
  });
  it('furtherProgress membandingkan pelanggan dulu, lalu XP', () => {
    const a = summarizeSnapshot(played);
    const b = summarizeSnapshot(played2);
    expect(furtherProgress(a, b)).toBe('b');
    expect(furtherProgress(b, a)).toBe('a');
    expect(furtherProgress(a, a)).toBe('same');
  });
});

describe('applyCloudSnapshot', () => {
  it('memuat save cloud lama (v4) lewat migrasi, lalu menimpa state lokal', async () => {
    const { useGameStore } = await loadStore();
    const { applyCloudSnapshot } = await import('@/lib/cloudSave');
    applyCloudSnapshot({
      version: 4,
      state: {
        level: 5, xp: 2200, balance: 3000000, inGameDay: 12,
        employees: [{ id: 'e1', name: 'A', role: 'junior_barber', roleLabel: 'Junior', skill: 35, speed: 40, salaryPerDay: 85000, passiveIncomePerDay: 180000 }],
      },
    });
    const s = useGameStore.getState();
    expect(s.balance).toBe(3000000);
    expect(s.level).toBe(5);
    expect(s.employees[0].passiveIncomePerDay).toBe(130000); // migrasi v5 ikut jalan
  });
});
