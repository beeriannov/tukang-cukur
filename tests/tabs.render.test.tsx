import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { calcPassiveDailyNet } from '@/lib/gameRules';
import { loadStore } from './helpers';

// Zustand v5 memakai snapshot *awal* saat render server. Di tes kita ingin melihat state terkini,
// jadi useSyncExternalStore dipaksa membaca getSnapshot (client) biasa.
vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  const patched = {
    ...actual,
    useSyncExternalStore: (_subscribe: unknown, getSnapshot: () => unknown) => getSnapshot(),
  };
  return { ...patched, default: patched };
});

const noop = () => {};

async function setup() {
  const { useGameStore } = await loadStore();
  const tabs = {
    Missions: (await import('@/components/game/tabs/MissionsTab')).default,
    Upgrades: (await import('@/components/game/tabs/UpgradesTab')).default,
    Employees: (await import('@/components/game/tabs/EmployeesTab')).default,
    Branches: (await import('@/components/game/tabs/BranchesTab')).default,
    Career: (await import('@/components/game/tabs/CareerTab')).default,
    Finance: (await import('@/components/game/tabs/FinanceTab')).default,
  };
  return { useGameStore, tabs };
}

describe('tab game dirender dari store (smoke test SSR)', () => {
  it('Misi: semua misi tampil dengan label scope yang benar', async () => {
    const { tabs } = await setup();
    const html = renderToStaticMarkup(<tabs.Missions />);
    expect(html).toContain('Layani 10 Pelanggan');
    expect(html).toContain('Harian');
    expect(html).toContain('Pencapaian');
    expect(html).toContain('Belum Selesai');
  });

  it('Misi: tombol klaim aktif saat target tercapai', async () => {
    const { useGameStore, tabs } = await setup();
    useGameStore.setState({
      missions: useGameStore.getState().missions.map((m) => (m.id === 'daily-10-cust' ? { ...m, progress: 10 } : m)),
    });
    expect(renderToStaticMarkup(<tabs.Missions />)).toContain('Klaim Reward');
  });

  it('Upgrade: daftar, efek di deskripsi, dan status terpasang', async () => {
    const { useGameStore, tabs } = await setup();
    useGameStore.setState({ installedUpgrades: ['mirror-led'], level: 1 });
    const html = renderToStaticMarkup(<tabs.Upgrades onFeedback={noop} />);
    expect(html).toContain('Cermin LED Minimalis');
    expect(html).toContain('tip +15%');
    expect(html).toContain('Terpasang');
    expect(html).toContain('Butuh Lv.2'); // clipper-pro terkunci di level 1
  });

  it('Karyawan: tim kosong, lowongan, dan net pasif', async () => {
    const { useGameStore, tabs } = await setup();
    const html = renderToStaticMarkup(<tabs.Employees onFeedback={noop} />);
    expect(html).toContain('Tim Saat Ini (0/6)');
    expect(html).toContain('Belum ada karyawan');
    expect(html).toContain('Junior Barber');
    const st = useGameStore.getState();
    const net = calcPassiveDailyNet(st.employees, st.ownedBranches, st.utilityBillPerDay);
    expect(net).toBeLessThan(0); // tanpa karyawan: hanya biaya sewa + listrik/air
    expect(html).toContain(`${net >= 0 ? '+' : ''}Rp${net.toLocaleString('id-ID')}`);
    expect(html).toMatch(/Net Pasif\/Hari maks\./);
  });

  it('Karyawan: karyawan yang direkrut tampil dengan omzet dan gaji', async () => {
    const { useGameStore, tabs } = await setup();
    useGameStore.setState({
      employees: [
        { id: 'e1', name: 'Budi', role: 'junior_barber', roleLabel: 'Junior Barber', skill: 35, speed: 40, salaryPerDay: 70000, passiveIncomePerDay: 130000, satisfaction: 80 },
      ] as never,
    });
    const html = renderToStaticMarkup(<tabs.Employees onFeedback={noop} />);
    expect(html).toContain('Tim Saat Ini (1/6)');
    expect(html).toContain('Budi');
    expect(html).toContain('PHK');
  });

  it('Cabang: cabang utama beroperasi, lainnya terkunci/bisa dibuka', async () => {
    const { useGameStore, tabs } = await setup();
    useGameStore.setState({ ownedBranches: ['bekasi-hq'], level: 1 });
    const html = renderToStaticMarkup(<tabs.Branches onFeedback={noop} />);
    expect(html).toContain('Beroperasi');
    expect(html).toContain('Cabang Utama');
    expect(html).toContain('Butuh Lv.');
  });

  it('Karier: skill point, skill tree, dan achievement', async () => {
    const { useGameStore, tabs } = await setup();
    useGameStore.setState({ level: 4, customersServed: 12 });
    const html = renderToStaticMarkup(<tabs.Career onFeedback={noop} />);
    expect(html).toContain('Skill Point Tersedia: 4');
    expect(html).toContain('Total pelanggan: 12');
    expect(html).toContain('Millionaire Barber');
    expect(html).toContain('Barber Legend');
  });

  it('Bisnis & Kas: laporan, tarif, ulasan, dan riwayat kas', async () => {
    const { useGameStore, tabs } = await setup();
    useGameStore.setState({
      priceMultiplier: 1.1,
      dailyRevenue: 250000,
      dailyHistory: [{ day: 1, revenue: 300000, expense: 100000, customers: 8 }],
    } as never);
    const html = renderToStaticMarkup(<tabs.Finance reportRange="daily" setReportRange={noop} />);
    expect(html).toContain('Laporan Bisnis');
    expect(html).toContain('Rp300.000'); // pendapatan harian dari riwayat
    expect(html).toContain('Rp100.000'); // pengeluaran
    expect(html).toContain('110%');
    expect(html).toContain('Belum ada ulasan');
    expect(html).toContain('Belum ada transaksi');
    expect(html).toContain('Promo Diskon 15%: OFF');
  });
});
