import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  BRANCHES_CATALOG,
  EMPLOYEE_ROLES_CATALOG,
  GAME_BALANCE,
  INITIAL_ACHIEVEMENTS,
  INITIAL_MISSIONS,
  SERVICES_CATALOG,
  UPGRADES_CATALOG,
  getUpgradeModifiers,
} from '@/lib/gameData';

const seed = fs.readFileSync(path.resolve(__dirname, '../supabase/seed.sql'), 'utf8');
const section = (from: string, to?: string) => {
  const a = seed.indexOf(from);
  const b = to ? seed.indexOf(to, a) : seed.length;
  return seed.slice(a, b);
};

describe('katalog client selaras dengan supabase/seed.sql', () => {
  it('semua service sama (harga, kesulitan, level, XP, reputasi)', () => {
    const sql = section('INSERT INTO catalog_services', 'INSERT INTO catalog_upgrades');
    const rows = Array.from(sql.matchAll(/\('([a-z-]+)', '([^']+)', (\d+), (\d+), (\d+), (\d+), (\d+), (\d+)\)/g));
    expect(rows.length).toBe(SERVICES_CATALOG.length);
    for (const r of rows) {
      const c = SERVICES_CATALOG.find((s) => s.slug === r[1]);
      expect(c, `service ${r[1]} ada di client`).toBeTruthy();
      expect([c!.name, c!.price, c!.difficulty, c!.requiredLevel, c!.xpReward, c!.reputationReward]).toEqual([
        r[2],
        Number(r[3]),
        Number(r[5]),
        Number(r[6]),
        Number(r[7]),
        Number(r[8]),
      ]);
    }
  });

  it('semua upgrade sama (biaya, reputasi, level)', () => {
    const sql = section('INSERT INTO catalog_upgrades', 'INSERT INTO catalog_missions');
    const rows = Array.from(sql.matchAll(/\('([a-z0-9-]+)', '([^']+)', '([a-z]+)', (\d+), (\d+), (\d+), ([\d.]+), (\d+)\)/g));
    expect(rows.length).toBe(UPGRADES_CATALOG.length);
    for (const r of rows) {
      const c = UPGRADES_CATALOG.find((u) => u.slug === r[1])!;
      expect(c, `upgrade ${r[1]}`).toBeTruthy();
      expect([c.cost, c.reputationBonus, c.requiredLevel]).toEqual([Number(r[4]), Number(r[6]), Number(r[8])]);
    }
  });

  it('misi dan achievement punya id yang sama di DB dan client', () => {
    const missions = Array.from(section('INSERT INTO catalog_missions', 'INSERT INTO catalog_achievements').matchAll(/\('([a-z0-9-]+)', '/g)).map((m) => m[1]);
    const achievements = Array.from(section('INSERT INTO catalog_achievements').matchAll(/\('([a-z0-9-]+)', '/g)).map((m) => m[1]);
    expect(missions.sort()).toEqual(INITIAL_MISSIONS.map((m) => m.id).sort());
    expect(achievements.sort()).toEqual(INITIAL_ACHIEVEMENTS.map((a) => a.id).sort());
  });
});

describe('integritas katalog', () => {
  it('slug/id unik', () => {
    const uniq = (a: string[]) => new Set(a).size === a.length;
    expect(uniq(SERVICES_CATALOG.map((s) => s.slug))).toBe(true);
    expect(uniq(UPGRADES_CATALOG.map((s) => s.slug))).toBe(true);
    expect(uniq(EMPLOYEE_ROLES_CATALOG.map((s) => s.role))).toBe(true);
    expect(uniq(BRANCHES_CATALOG.map((s) => s.id))).toBe(true);
  });
});

describe('keseimbangan ekonomi (jaga agar tidak balik ke pasif yang kegedean)', () => {
  const avgActive = (level: number) => {
    const p = SERVICES_CATALOG.filter((s) => s.requiredLevel <= level).map((s) => s.price);
    return (p.reduce((a, b) => a + b, 0) / p.length) * 1.07 * 9; // asumsi 9 pelanggan/hari
  };
  it('tiap karyawan: net <= 35% pendapatan aktif & balik modal 10-40 hari', () => {
    for (const e of EMPLOYEE_ROLES_CATALOG) {
      const net = e.passiveIncomePerDay - e.salaryPerDay;
      expect(net).toBeGreaterThan(0);
      expect(net / avgActive(e.requiredLevel)).toBeLessThanOrEqual(0.35);
      const roi = e.hiringFee / net;
      expect(roi).toBeGreaterThanOrEqual(10);
      expect(roi).toBeLessThanOrEqual(40);
    }
  });
  it('tiap cabang berbayar: net <= 75% pendapatan aktif & balik modal 40-70 hari', () => {
    for (const b of BRANCHES_CATALOG.filter((x) => x.openCost > 0)) {
      const net = b.dailyRevenueBase - b.rentPerDay;
      expect(net / avgActive(b.requiredLevel)).toBeLessThanOrEqual(0.75);
      const roi = b.openCost / net;
      expect(roi).toBeGreaterThanOrEqual(40);
      expect(roi).toBeLessThanOrEqual(70);
    }
  });
  it('modifier upgrade sesuai deskripsi', () => {
    const m = getUpgradeModifiers(UPGRADES_CATALOG.map((u) => u.slug));
    expect(m.tipMult).toBeCloseTo(1.15);
    expect(m.spawnMult).toBeCloseTo(1.1);
    expect(m.patienceDecayMult).toBeCloseTo(0.6);
    expect(getUpgradeModifiers([])).toEqual({ patienceDecayMult: 1, tipMult: 1, spawnMult: 1 });
  });
  it('konstanta balance masuk akal', () => {
    expect(GAME_BALANCE.PHASE_SECONDS).toBeGreaterThanOrEqual(30);
    expect(GAME_BALANCE.PASSIVE_ACTIVITY_TARGET).toBeGreaterThanOrEqual(1);
  });
});
