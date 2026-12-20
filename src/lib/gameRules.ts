import { BRANCHES_CATALOG, SKILL_TREE_CATALOG } from '@/lib/gameData';

/**
 * Aturan game murni (tanpa React/Zustand) agar mudah dites dan dipakai ulang.
 * Selaras dengan supabase/migrations/002 (complete_haircut_service) untuk nilai dasar.
 */

export const XP_PER_LEVEL = 500;
export const MAX_LEVEL = 10;

export function levelFromXp(xp: number): number {
  return Math.min(MAX_LEVEL, 1 + Math.floor(xp / XP_PER_LEVEL));
}

export function xpProgressPercent(xp: number): number {
  return ((xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100;
}

/** Skor cukuran (0-100) -> rating bintang 1.0-5.0. */
export function starRating(score: number): number {
  const s = Math.min(100, Math.max(0, score));
  return Math.round((1 + (s / 100) * 4) * 10) / 10;
}

export interface ServiceOutcomeInput {
  price: number;
  score: number;
  /** Pengali tip total (personality x skill x upgrade). */
  tipMultiplier: number;
  xpReward: number;
  reputationReward: number;
  hasMasterBlend?: boolean;
  hasReputationBoost?: boolean;
}

export interface ServiceOutcome {
  tip: number;
  totalPaid: number;
  xpEarned: number;
  repAdded: number;
}

export function calcServiceOutcome(input: ServiceOutcomeInput): ServiceOutcome {
  const { price, score, tipMultiplier, xpReward, reputationReward } = input;
  const tip =
    score >= 90
      ? Math.round(price * 0.25 * tipMultiplier)
      : score >= 75
      ? Math.round(price * 0.1 * tipMultiplier)
      : 0;
  const baseXp = Math.max(12, Math.round(xpReward * (0.5 + score / 100)));
  const xpEarned = input.hasMasterBlend ? Math.round(baseXp * 1.2) : baseXp;
  const repBonus = input.hasReputationBoost && score >= 80 ? 1 : 0;
  const repAdded = (score >= 80 ? reputationReward : score >= 60 ? 1 : -1) + repBonus;
  return { tip, totalPaid: price + tip, xpEarned, repAdded };
}

// ---------- Turunan untuk tampilan (dipakai tab Karier/Karyawan/Bisnis) ----------


export function calcAvgRating(reviews: Array<{ rating: number }> | undefined): string {
  const list = reviews ?? [];
  if (list.length === 0) return '—';
  return (list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(1);
}

/** 1 Skill Point per level, dikurangi biaya skill yang sudah dibuka. */
export function calcAvailableSkillPoints(level: number, unlockedSkills: string[] | undefined): number {
  const spent = (unlockedSkills ?? []).reduce((sum, id) => {
    const item = SKILL_TREE_CATALOG.find((x) => x.id === id);
    return sum + (item?.costPoints ?? 1);
  }, 0);
  return Math.max(0, level - spent);
}

export function calcUtilityTotal(utilityBillPerDay: number | undefined, branchCount: number): number {
  return (utilityBillPerDay ?? 25000) * Math.max(1, branchCount);
}

/** Net harian maksimal dari karyawan + cabang (setelah gaji, sewa, listrik/air). */
export function calcPassiveDailyNet(
  employees: Array<{ passiveIncomePerDay: number; salaryPerDay: number }>,
  ownedBranches: string[],
  utilityBillPerDay: number | undefined
): number {
  const emp = employees.reduce((s, e) => s + e.passiveIncomePerDay - e.salaryPerDay, 0);
  const branch = ownedBranches.reduce((s, id) => {
    const b = BRANCHES_CATALOG.find((x) => x.id === id);
    return s + (b ? b.dailyRevenueBase - b.rentPerDay : 0);
  }, 0);
  return emp + branch - calcUtilityTotal(utilityBillPerDay, ownedBranches.length);
}

export type ReportRange = 'daily' | 'weekly' | 'monthly';

export interface HistoryPoint {
  day: number;
  revenue: number;
  expense: number;
  customers: number;
}

export function summarizeReport(history: HistoryPoint[] | undefined, range: ReportRange, dailyRevenue: number) {
  const h = history ?? [];
  const slice = range === 'daily' ? h.slice(-1) : range === 'weekly' ? h.slice(-7) : h.slice(-30);
  const revenue = slice.reduce((s, x) => s + x.revenue, 0) || dailyRevenue;
  const expense = slice.reduce((s, x) => s + x.expense, 0);
  return { revenue, expense, net: revenue - expense, customers: slice.reduce((s, x) => s + x.customers, 0) };
}
