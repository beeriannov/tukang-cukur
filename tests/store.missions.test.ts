import { beforeEach, describe, expect, it } from 'vitest';
import { loadStore, makeNpc } from './helpers';

type Store = Awaited<ReturnType<typeof loadStore>>['useGameStore'];
let useGameStore: Store;
const S = () => useGameStore.getState();
const mission = (id: string) => S().missions.find((m) => m.id === id)!;

const serve = (score: number, pay = 30000) => {
  useGameStore.setState({ activeCustomer: makeNpc('c' + Math.random(), 100, pay) });
  S().finishCustomer('T', 'Basic Haircut', score, pay, 25, 1, Math.min(10, 1 + Math.floor((S().xp + 25) / 500)));
};
const nextDay = () => {
  useGameStore.setState({ timeOfDay: 'night' });
  S().advanceTime();
};

beforeEach(async () => {
  ({ useGameStore } = await loadStore());
});

describe('misi harian & mingguan', () => {
  it('progres harian memakai counter harian dan bisa diklaim', () => {
    for (let i = 0; i < 10; i++) serve(85);
    expect(S().servedToday).toBe(10);
    expect(mission('daily-10-cust').progress).toBe(10);
    expect(mission('daily-5-good').progress).toBe(5);
    S().claimMission('daily-10-cust');
    expect(mission('daily-10-cust').claimed).toBe(true);
  });

  it('ganti hari: harian reset (bisa diklaim lagi), milestone tidak', () => {
    for (let i = 0; i < 10; i++) serve(85);
    S().claimMission('daily-10-cust');
    useGameStore.setState({
      missions: S().missions.map((m) => (m.id === 'hire-first' ? { ...m, progress: 1, claimed: true } : m)),
    });
    nextDay();
    expect(mission('daily-10-cust')).toMatchObject({ progress: 0, claimed: false });
    expect(S().servedToday).toBe(0);
    expect(mission('hire-first').claimed).toBe(true);
    expect(mission('weekly-25-cust').progress).toBe(10); // belum 7 hari
  });

  it('7 hari: misi mingguan reset', () => {
    for (let i = 0; i < 5; i++) serve(85);
    const week0 = S().weekStartDay;
    for (let d = 0; d < 7; d++) nextDay();
    expect(mission('weekly-25-cust').progress).toBe(0);
    expect(S().servedWeek).toBe(0);
    expect(S().weekStartDay).toBeGreaterThan(week0);
  });
});

describe('achievement', () => {
  it('100-happy terbuka pada pelanggan bagus ke-100 dan reward masuk saldo', () => {
    useGameStore.setState({ goodRatingsCount: 99, customersServed: 99 });
    const before = S().balance;
    serve(90);
    expect(S().achievements.find((a) => a.id === '100-happy')!.unlocked).toBe(true);
    expect(S().balance).toBeGreaterThanOrEqual(before + 30000 + 1000000);
  });

  it('barber-legend terbuka saat mencapai level 10, tidak sebelumnya', () => {
    useGameStore.setState({ xp: 4400, level: 9 });
    serve(90);
    expect(S().achievements.find((a) => a.id === 'barber-legend')!.unlocked).toBe(false);
    useGameStore.setState({ xp: 4490 });
    serve(90);
    expect(S().level).toBe(10);
    expect(S().achievements.find((a) => a.id === 'barber-legend')!.unlocked).toBe(true);
  });

  it('achievement tidak diberi dua kali', () => {
    useGameStore.setState({ xp: 4490, level: 9, balance: 0 });
    serve(90); // membuka barber-legend (+10jt) dan mungkin first-million
    serve(90); // first-million bisa menyusul di sini
    const settled = S().balance;
    serve(90);
    expect(S().balance).toBe(settled + 30000);
  });

  it('resetLocalProgress membersihkan counter', () => {
    serve(90);
    S().resetLocalProgress();
    expect(S().servedToday).toBe(0);
    expect(S().weekStartDay).toBe(1);
    expect(S().missions).toHaveLength(6);
  });
});
