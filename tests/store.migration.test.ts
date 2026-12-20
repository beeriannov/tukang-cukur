import { describe, expect, it } from 'vitest';
import { loadStore } from './helpers';

const oldEmployees = [
  { id: 'e1', name: 'A', role: 'junior_barber', roleLabel: 'Junior Barber', skill: 35, speed: 40, salaryPerDay: 85000, passiveIncomePerDay: 180000 },
  { id: 'e2', name: 'B', role: 'senior_barber', roleLabel: 'Senior Barber', skill: 84, speed: 62, salaryPerDay: 150000, passiveIncomePerDay: 450000 },
];

describe('migrasi save', () => {
  it('v0 (save tahap awal): misi daily direset, milestone dipertahankan, achievement lama aman, karyawan dihitung ulang', async () => {
    const { useGameStore } = await loadStore({
      version: 0,
      state: {
        level: 3, xp: 1200, balance: 7000000, inGameDay: 9, customersServed: 40, goodRatingsCount: 20,
        employees: oldEmployees,
        missions: [
          { id: 'daily-10-cust', title: 'x', progress: 10, target: 10, rewardCash: 150000, rewardXp: 100, claimed: true, scope: 'daily' },
          { id: 'hire-first', title: 'x', progress: 1, target: 1, rewardCash: 400000, rewardXp: 200, claimed: true, scope: 'weekly' },
          { id: 'weekly-branch', title: 'x', progress: 2, target: 2, rewardCash: 1200000, rewardXp: 450, claimed: false, scope: 'weekly' },
        ],
        achievements: [{ id: 'first-customer', title: 'a', description: '', rewardCash: 50000, unlocked: true }],
      },
    });
    const s = useGameStore.getState();
    const m = (id: string) => s.missions.find((x) => x.id === id)!;
    expect(s.missions).toHaveLength(6);
    expect(m('daily-10-cust')).toMatchObject({ progress: 0, claimed: false });
    expect(m('hire-first')).toMatchObject({ claimed: true, scope: 'milestone' });
    expect(m('weekly-branch')).toMatchObject({ progress: 2, claimed: false });
    expect(s.achievements).toHaveLength(7);
    expect(s.achievements.find((a) => a.id === 'first-customer')!.unlocked).toBe(true);
    expect(s.balance).toBe(7000000);
    expect(s.level).toBe(3);
    expect(s.weekStartDay).toBe(9);
    expect(s.employees[0].passiveIncomePerDay).toBe(130000);
    expect(s.employees[0].salaryPerDay).toBe(70000);
  });

  it('v4 (setelah tahap 1): hanya karyawan yang dihitung ulang, misi tidak disentuh', async () => {
    const { useGameStore } = await loadStore({
      version: 4,
      state: { level: 5, xp: 2200, balance: 3000000, inGameDay: 12, employees: oldEmployees, missions: [], achievements: [] },
    });
    const s = useGameStore.getState();
    const senior = s.employees.find((e) => e.id === 'e2')!;
    // skill 84 = 2x training dari baseSkill 68 -> 240k x 1.15^2
    expect(senior.passiveIncomePerDay).toBe(Math.round(240000 * 1.15 * 1.15));
    expect(senior.salaryPerDay).toBe(130000);
    expect(s.missions).toHaveLength(0);
    expect(s.balance).toBe(3000000);
  });
});
