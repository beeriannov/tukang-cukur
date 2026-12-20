import { beforeEach, describe, expect, it } from 'vitest';
import { GAME_BALANCE } from '@/lib/gameData';
import { loadStore, makeNpc } from './helpers';

type Store = Awaited<ReturnType<typeof loadStore>>['useGameStore'];
let useGameStore: Store;
const S = () => useGameStore.getState();

beforeEach(async () => {
  ({ useGameStore } = await loadStore());
  useGameStore.setState({
    queue: [], phaseElapsed: 0, lostToday: 0, isMinigameOpen: false, reputation: 50,
    reviews: [], priceMultiplier: 1, installedUpgrades: [], timeOfDay: 'morning', servedToday: 0,
  });
});

describe('kesabaran pelanggan', () => {
  it('turun sesuai konstanta balance', () => {
    useGameStore.setState({ queue: [makeNpc('1', 100)] });
    S().tickClock(false, 10);
    expect(100 - S().queue[0].patience).toBeCloseTo(GAME_BALANCE.PATIENCE_DECAY_PER_SEC * 10);
  });
  it('sofa + AC memperlambat (x0.6)', () => {
    useGameStore.setState({ queue: [makeNpc('1', 100)], installedUpgrades: ['sofa-leather', 'ac-1pk'] });
    S().tickClock(false, 10);
    expect(100 - S().queue[0].patience).toBeCloseTo(GAME_BALANCE.PATIENCE_DECAY_PER_SEC * 10 * 0.6);
  });
  it('harga di atas normal mempercepat turunnya kesabaran', () => {
    useGameStore.setState({ queue: [makeNpc('1', 100)], priceMultiplier: 1.3 });
    S().tickClock(false, 10);
    expect(100 - S().queue[0].patience).toBeGreaterThan(GAME_BALANCE.PATIENCE_DECAY_PER_SEC * 10);
  });
  it('pelanggan yang kesabarannya habis pergi: rep -2, ulasan 1 bintang, dihitung hilang', () => {
    useGameStore.setState({ queue: [makeNpc('1', 0.3), makeNpc('2', 90)] });
    const r = S().tickClock(false, 2);
    expect(S().queue.map((c) => c.id)).toEqual(['2']);
    expect(S().reputation).toBe(50 - GAME_BALANCE.LEAVE_REP_PENALTY);
    expect(S().lostToday).toBe(1);
    expect(S().reviews[0].rating).toBe(1);
    expect(r.leftMessages).toHaveLength(1);
  });
  it('reputasi tidak pernah negatif', () => {
    useGameStore.setState({ reputation: 1, queue: [makeNpc('1', 0.1)] });
    S().tickClock(false, 2);
    expect(S().reputation).toBe(0);
  });
});

describe('jam in-game', () => {
  it('berhenti saat dialog cerita (paused) dan saat minigame', () => {
    useGameStore.setState({ queue: [makeNpc('1', 50)] });
    S().tickClock(true, 10);
    expect(S().queue[0].patience).toBe(50);
    expect(S().phaseElapsed).toBe(0);
    useGameStore.setState({ isMinigameOpen: true });
    S().tickClock(false, 10);
    expect(S().queue[0].patience).toBe(50);
    expect(S().phaseElapsed).toBe(0);
  });
  it('pindah fase tepat setelah PHASE_SECONDS dan timer reset', () => {
    const ticks = GAME_BALANCE.PHASE_SECONDS / 2;
    let advanced: string | null = null;
    for (let i = 0; i < ticks - 1; i++) advanced = S().tickClock(false, 2).advanceMessage ?? advanced;
    expect(advanced).toBeNull();
    expect(S().timeOfDay).toBe('morning');
    S().tickClock(false, 2);
    expect(S().timeOfDay).toBe('afternoon');
    expect(S().phaseElapsed).toBe(0);
  });
  it('4 fase = 1 hari baru', () => {
    const day0 = S().inGameDay;
    for (let i = 0; i < 4 * (GAME_BALANCE.PHASE_SECONDS / 2); i++) S().tickClock(false, 2);
    expect(S().inGameDay).toBe(day0 + 1);
    expect(S().timeOfDay).toBe('morning');
  });
});

describe('omzet pasif butuh aktivitas', () => {
  const hire = () =>
    useGameStore.setState({
      employees: [
        { id: 'e1', name: 'A', role: 'junior_barber', roleLabel: 'Junior', skill: 35, speed: 40, salaryPerDay: 70000, passiveIncomePerDay: 130000 },
      ] as never,
      ownedBranches: ['bekasi-hq'],
      unlockedSkills: [],
    });
  const runDay = (served: number) => {
    useGameStore.setState({ timeOfDay: 'night', servedToday: served, balance: 1000000, dailyRevenue: 0 });
    const before = S().balance;
    S().advanceTime();
    return S().balance - before;
  };

  it('0 pelanggan = net negatif; 5+ pelanggan = pasif penuh; di tengah proporsional', () => {
    hire();
    const n0 = runDay(0);
    const n2 = runDay(2);
    const n5 = runDay(5);
    const n9 = runDay(9);
    expect(n0).toBeLessThan(0);
    expect(n5 - n0).toBe(130000);
    expect(n2 - n0).toBe(Math.round(130000 * 0.4));
    expect(n9).toBe(n5);
  });

  it('spam Lewati 4x tanpa melayani pelanggan membuat saldo turun', () => {
    hire();
    useGameStore.setState({ timeOfDay: 'morning', servedToday: 0, balance: 1000000 });
    const before = S().balance;
    for (let i = 0; i < 4; i++) S().advanceTime();
    expect(S().balance).toBeLessThan(before);
  });
});
