import { describe, expect, it } from 'vitest';
import { calcServiceOutcome, levelFromXp, starRating, xpProgressPercent } from '@/lib/gameRules';

const base = { price: 40000, tipMultiplier: 1, xpReward: 25, reputationReward: 3 };

describe('calcServiceOutcome', () => {
  it('skor 90+ memberi tip 25%', () => {
    const r = calcServiceOutcome({ ...base, score: 95 });
    expect(r.tip).toBe(10000);
    expect(r.totalPaid).toBe(50000);
  });
  it('skor 75-89 memberi tip 10%, di bawah 75 tanpa tip', () => {
    expect(calcServiceOutcome({ ...base, score: 80 }).tip).toBe(4000);
    expect(calcServiceOutcome({ ...base, score: 74 }).tip).toBe(0);
  });
  it('pengali tip ikut dihitung', () => {
    expect(calcServiceOutcome({ ...base, score: 95, tipMultiplier: 1.5 }).tip).toBe(15000);
  });
  it('XP minimal 12 dan mengikuti xpReward service', () => {
    expect(calcServiceOutcome({ ...base, score: 0, xpReward: 15 }).xpEarned).toBe(12);
    expect(calcServiceOutcome({ ...base, score: 100, xpReward: 65 }).xpEarned).toBe(98);
  });
  it('skill master-blend menambah XP 20%', () => {
    const plain = calcServiceOutcome({ ...base, score: 100 }).xpEarned;
    const boosted = calcServiceOutcome({ ...base, score: 100, hasMasterBlend: true }).xpEarned;
    expect(boosted).toBe(Math.round(plain * 1.2));
  });
  it('reputasi: 80+ = reward service, 60-79 = +1, <60 = -1', () => {
    expect(calcServiceOutcome({ ...base, score: 85, reputationReward: 5 }).repAdded).toBe(5);
    expect(calcServiceOutcome({ ...base, score: 65 }).repAdded).toBe(1);
    expect(calcServiceOutcome({ ...base, score: 30 }).repAdded).toBe(-1);
  });
  it('skill reputation-boost +1 hanya saat skor 80+', () => {
    expect(calcServiceOutcome({ ...base, score: 85, hasReputationBoost: true }).repAdded).toBe(4);
    expect(calcServiceOutcome({ ...base, score: 70, hasReputationBoost: true }).repAdded).toBe(1);
  });
});

describe('level & rating', () => {
  it('500 XP per level, maksimal level 10', () => {
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(499)).toBe(1);
    expect(levelFromXp(500)).toBe(2);
    expect(levelFromXp(4500)).toBe(10);
    expect(levelFromXp(99999)).toBe(10);
  });
  it('progres XP dalam persen', () => {
    expect(xpProgressPercent(750)).toBe(50);
  });
  it('rating bintang 1-5 dan di-clamp', () => {
    expect(starRating(0)).toBe(1);
    expect(starRating(100)).toBe(5);
    expect(starRating(80)).toBe(4.2);
    expect(starRating(999)).toBe(5);
    expect(starRating(-5)).toBe(1);
  });
});
