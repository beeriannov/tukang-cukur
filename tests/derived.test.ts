import { describe, expect, it } from 'vitest';
import { BRANCHES_CATALOG, SKILL_TREE_CATALOG } from '@/lib/gameData';
import { calcAvailableSkillPoints, calcAvgRating, calcPassiveDailyNet, calcUtilityTotal, summarizeReport } from '@/lib/gameRules';

describe('calcAvgRating', () => {
  it('— jika belum ada ulasan, selain itu rata-rata 1 desimal', () => {
    expect(calcAvgRating([])).toBe('—');
    expect(calcAvgRating(undefined)).toBe('—');
    expect(calcAvgRating([{ rating: 5 }, { rating: 4 }, { rating: 4 }])).toBe('4.3');
  });
});

describe('calcAvailableSkillPoints', () => {
  it('1 SP per level dikurangi biaya skill terbuka, tidak negatif', () => {
    expect(calcAvailableSkillPoints(5, [])).toBe(5);
    const sk = SKILL_TREE_CATALOG[0];
    expect(calcAvailableSkillPoints(5, [sk.id])).toBe(5 - sk.costPoints);
    expect(calcAvailableSkillPoints(1, SKILL_TREE_CATALOG.map((s) => s.id))).toBe(0);
    expect(calcAvailableSkillPoints(3, undefined)).toBe(3);
  });
});

describe('calcUtilityTotal & calcPassiveDailyNet (sama dengan rumus lama di page.tsx)', () => {
  it('listrik/air dikali jumlah cabang (minimal 1), default 25rb', () => {
    expect(calcUtilityTotal(undefined, 0)).toBe(25000);
    expect(calcUtilityTotal(30000, 3)).toBe(90000);
  });
  it('net pasif = (omzet-gaji karyawan) + (omzet-sewa cabang) - listrik/air', () => {
    const employees = [
      { passiveIncomePerDay: 130000, salaryPerDay: 70000 },
      { passiveIncomePerDay: 240000, salaryPerDay: 130000 },
    ];
    const branches = ['bekasi-hq', 'bogor-padjajaran'];
    // rumus lama, ditulis ulang apa adanya
    const old =
      employees.reduce((s, e) => s + e.passiveIncomePerDay - e.salaryPerDay, 0) +
      branches.reduce((s, id) => {
        const b = BRANCHES_CATALOG.find((x) => x.id === id);
        return s + (b ? b.dailyRevenueBase - b.rentPerDay : 0);
      }, 0) -
      25000 * Math.max(1, branches.length);
    expect(calcPassiveDailyNet(employees, branches, undefined)).toBe(old);
    expect(calcPassiveDailyNet([], [], undefined)).toBe(-25000);
  });
});

describe('summarizeReport', () => {
  const h = Array.from({ length: 40 }, (_, i) => ({ day: i + 1, revenue: 100, expense: 40, customers: 2 }));
  it('harian = 1 hari terakhir, mingguan = 7, bulanan = 30', () => {
    expect(summarizeReport(h, 'daily', 999)).toEqual({ revenue: 100, expense: 40, net: 60, customers: 2 });
    expect(summarizeReport(h, 'weekly', 999).revenue).toBe(700);
    expect(summarizeReport(h, 'monthly', 999).customers).toBe(60);
  });
  it('tanpa riwayat memakai omzet hari berjalan', () => {
    expect(summarizeReport([], 'daily', 555)).toEqual({ revenue: 555, expense: 0, net: 555, customers: 0 });
    expect(summarizeReport(undefined, 'weekly', 10).revenue).toBe(10);
  });
});
