import {
  AchievementItem,
  BranchCatalogItem,
  CustomerCategory,
  EmployeeCandidate,
  MissionItem,
  PersonalityKey,
  ServiceCatalogItem,
  SkillTreeItem,
  UpgradeCatalogItem,
} from '@/types/game';

export const SERVICES_CATALOG: ServiceCatalogItem[] = [
  { slug: 'basic-haircut', name: 'Basic Haircut', price: 30000, difficulty: 1, requiredLevel: 1, xpReward: 25, reputationReward: 2 },
  { slug: 'buzz-cut', name: 'Buzz Cut', price: 25000, difficulty: 1, requiredLevel: 1, xpReward: 20, reputationReward: 2 },
  { slug: 'hair-wash', name: 'Hair Wash', price: 20000, difficulty: 1, requiredLevel: 1, xpReward: 15, reputationReward: 2 },
  { slug: 'hair-styling', name: 'Hair Styling', price: 25000, difficulty: 1, requiredLevel: 1, xpReward: 20, reputationReward: 2 },
  { slug: 'low-fade', name: 'Low Fade', price: 45000, difficulty: 2, requiredLevel: 2, xpReward: 40, reputationReward: 4 },
  { slug: 'mid-fade', name: 'Mid Fade', price: 45000, difficulty: 2, requiredLevel: 2, xpReward: 40, reputationReward: 4 },
  { slug: 'beard-trim', name: 'Beard Trim', price: 25000, difficulty: 2, requiredLevel: 2, xpReward: 25, reputationReward: 3 },
  { slug: 'textured-crop', name: 'Textured Crop', price: 50000, difficulty: 2, requiredLevel: 2, xpReward: 45, reputationReward: 4 },
  { slug: 'high-fade', name: 'High Fade', price: 50000, difficulty: 3, requiredLevel: 3, xpReward: 50, reputationReward: 5 },
  { slug: 'taper-fade', name: 'Taper Fade', price: 55000, difficulty: 3, requiredLevel: 3, xpReward: 55, reputationReward: 6 },
  { slug: 'comma-hair', name: 'Comma Hair', price: 55000, difficulty: 3, requiredLevel: 3, xpReward: 55, reputationReward: 6 },
  { slug: 'french-crop', name: 'French Crop', price: 55000, difficulty: 3, requiredLevel: 3, xpReward: 55, reputationReward: 6 },
  { slug: 'undercut', name: 'Undercut', price: 50000, difficulty: 3, requiredLevel: 3, xpReward: 50, reputationReward: 5 },
  { slug: 'slick-back', name: 'Slick Back', price: 60000, difficulty: 4, requiredLevel: 4, xpReward: 65, reputationReward: 7 },
  { slug: 'skin-fade', name: 'Skin Fade', price: 60000, difficulty: 4, requiredLevel: 4, xpReward: 70, reputationReward: 8 },
  { slug: 'pompadour', name: 'Pompadour', price: 65000, difficulty: 4, requiredLevel: 5, xpReward: 80, reputationReward: 9 },
  { slug: 'hair-coloring', name: 'Hair Coloring', price: 150000, difficulty: 5, requiredLevel: 6, xpReward: 120, reputationReward: 15 },
];

export interface PersonalityTemplate {
  key: PersonalityKey;
  label: string;
  category: CustomerCategory;
  quote: (serviceName: string) => string;
  tipMultiplier: number;
  patienceBase: number;
  reviewGood: string;
  reviewBad: string;
}

export const CUSTOMER_PERSONALITIES: PersonalityTemplate[] = [
  {
    key: 'ramah',
    label: 'Ramah',
    category: 'regular',
    quote: (s) => `Santai aja bang, saya mau ${s} yang rapi ya!`,
    tipMultiplier: 1.1,
    patienceBase: 100,
    reviewGood: 'Barbernya ramah banget, hasil potongannya mantap dan nyaman.',
    reviewBad: 'Orangnya ramah sih, tapi potongannya masih kurang rapi sedikit.',
  },
  {
    key: 'cerewet',
    label: 'Cerewet',
    category: 'picky',
    quote: (s) => `Bang, ${s}-nya jangan kependekan ya, sampingnya tipis halus aja.`,
    tipMultiplier: 1.0,
    patienceBase: 78,
    reviewGood: 'Tadinya khawatir, ternyata detailnya pas banget sesuai request!',
    reviewBad: 'Sudah dibilang jangan kependekan, tapi kurang pas di samping.',
  },
  {
    key: 'pendiam',
    label: 'Pendiam',
    category: 'regular',
    quote: (s) => `${s} aja bang.`,
    tipMultiplier: 1.05,
    patienceBase: 95,
    reviewGood: 'Simpel, cepat, rapi. Mantap.',
    reviewBad: 'Biasa saja, perlu lebih teliti.',
  },
  {
    key: 'perfeksionis',
    label: 'Perfeksionis',
    category: 'vip',
    quote: (s) => `Bisa ${s} yang simetris banget bang? Gradasi harus mulus.`,
    tipMultiplier: 1.3,
    patienceBase: 72,
    reviewGood: 'Simetri dan gradasinya luar biasa. Standar barbershop premium!',
    reviewBad: 'Masih ada bagian yang kurang simetris, tolong ditingkatkan.',
  },
  {
    key: 'terburu_buru',
    label: 'Terburu-buru',
    category: 'rushed',
    quote: (s) => `Gas bang ${s}, saya ada meeting sebentar lagi!`,
    tipMultiplier: 1.15,
    patienceBase: 60,
    reviewGood: 'Cepat dan hasilnya tetap keren, menyelamatkan jadwal saya!',
    reviewBad: 'Agak buru-buru jadinya finishing kurang maksimal.',
  },
  {
    key: 'loyal',
    label: 'Loyal',
    category: 'loyal',
    quote: (s) => `Seperti biasa bang, langganan ${s} di sini!`,
    tipMultiplier: 1.25,
    patienceBase: 100,
    reviewGood: 'Sudah langganan lama dan kualitasnya selalu konsisten bagus!',
    reviewBad: 'Biasanya bagus banget, kali ini agak menurun sedikit.',
  },
  {
    key: 'komplain',
    label: 'Kritis',
    category: 'picky',
    quote: (s) => `Saya coba ${s} di sini ya, semoga nggak ngecewain.`,
    tipMultiplier: 0.95,
    patienceBase: 65,
    reviewGood: 'Di luar dugaan, ternyata hasilnya bagus dan pelayanan oke.',
    reviewBad: 'Pelayanan perlu diperbaiki, hasilnya belum memuaskan.',
  },
];

export const UPGRADES_CATALOG: UpgradeCatalogItem[] = [
  {
    slug: 'mirror-led',
    name: 'Cermin LED Minimalis',
    category: 'mirror',
    cost: 800000,
    reputationBonus: 8,
    requiredLevel: 1,
    description: 'Cermin LED + rak vanity bikin pelanggan lebih puas: tip +15%. Reputasi +8.',
  },
  {
    slug: 'chair-classic',
    name: 'Kursi Barber Ke-2',
    category: 'chair',
    cost: 1500000,
    reputationBonus: 5,
    requiredLevel: 1,
    description: 'Kursi ekstra di ruangan 3D, kapasitas naik: pelanggan datang +10% lebih sering. Reputasi +5.',
  },
  {
    slug: 'clipper-pro',
    name: 'Clipper Cordless Pro',
    category: 'tool',
    cost: 1200000,
    reputationBonus: 10,
    requiredLevel: 2,
    description: 'Memperlebar zona presisi mini-game cukur. Reputasi +10.',
  },
  {
    slug: 'sofa-leather',
    name: 'Sofa Tunggu Kulit',
    category: 'sofa',
    cost: 2500000,
    reputationBonus: 12,
    requiredLevel: 2,
    description: 'Area tunggu nyaman: kesabaran pelanggan turun 25% lebih lambat. Reputasi +12.',
  },
  {
    slug: 'ac-1pk',
    name: 'AC Split 1 PK',
    category: 'ac',
    cost: 3200000,
    reputationBonus: 15,
    requiredLevel: 2,
    description: 'Toko adem: kesabaran pelanggan turun 20% lebih lambat. Reputasi +15.',
  },
];

export const EMPLOYEE_ROLES_CATALOG: EmployeeCandidate[] = [
  {
    role: 'junior_barber',
    roleLabel: 'Junior Barber',
    hiringFee: 900000,
    salaryPerDay: 70000,
    baseSkill: 35,
    baseSpeed: 40,
    passiveIncomePerDay: 130000,
    requiredLevel: 1,
    description: 'Membantu melayani potongan standar & menambah omzet harian.',
  },
  {
    role: 'cashier',
    roleLabel: 'Cashier',
    hiringFee: 900000,
    salaryPerDay: 65000,
    baseSkill: 50,
    baseSpeed: 65,
    passiveIncomePerDay: 120000,
    requiredLevel: 2,
    description: 'Menjaga meja kasir & upsell produk pomade/grooming.',
  },
  {
    role: 'senior_barber',
    roleLabel: 'Senior Barber',
    hiringFee: 2000000,
    salaryPerDay: 130000,
    baseSkill: 68,
    baseSpeed: 62,
    passiveIncomePerDay: 240000,
    requiredLevel: 3,
    description: 'Ahli fade & gaya modern dengan omzet harian jauh lebih tinggi.',
  },
  {
    role: 'master_barber',
    roleLabel: 'Master Barber',
    hiringFee: 3000000,
    salaryPerDay: 200000,
    baseSkill: 88,
    baseSpeed: 80,
    passiveIncomePerDay: 330000,
    requiredLevel: 5,
    description: 'Barber kelas atas untuk menarik pelanggan VIP.',
  },
  {
    role: 'supervisor',
    roleLabel: 'Supervisor',
    hiringFee: 3500000,
    salaryPerDay: 230000,
    baseSkill: 80,
    baseSpeed: 85,
    passiveIncomePerDay: 370000,
    requiredLevel: 6,
    description: 'Menjaga disiplin tim dan meningkatkan produktivitas toko.',
  },
  {
    role: 'branch_manager',
    roleLabel: 'Branch Manager',
    hiringFee: 5000000,
    salaryPerDay: 300000,
    baseSkill: 92,
    baseSpeed: 90,
    passiveIncomePerDay: 450000,
    requiredLevel: 7,
    description: 'Mengelola operasional cabang secara penuh.',
  },
];

export const BRANCHES_CATALOG: BranchCatalogItem[] = [
  {
    id: 'bekasi-hq',
    city: 'Bekasi',
    name: 'Bekasi HQ (Kios Pertama)',
    openCost: 0,
    rentPerDay: 50000,
    dailyRevenueBase: 0,
    competitionLevel: 'Sedang',
    buyingPower: 'Menengah',
    requiredLevel: 1,
  },
  {
    id: 'bogor-padjajaran',
    city: 'Bogor',
    name: 'Bogor Pajajaran',
    openCost: 6000000,
    rentPerDay: 120000,
    dailyRevenueBase: 250000,
    competitionLevel: 'Rendah',
    buyingPower: 'Menengah',
    requiredLevel: 2,
  },
  {
    id: 'tangerang-serpong',
    city: 'Tangerang',
    name: 'Gading Serpong',
    openCost: 10000000,
    rentPerDay: 200000,
    dailyRevenueBase: 390000,
    competitionLevel: 'Sedang',
    buyingPower: 'Tinggi',
    requiredLevel: 4,
  },
  {
    id: 'bandung-dago',
    city: 'Bandung',
    name: 'Bandung Dago',
    openCost: 13000000,
    rentPerDay: 250000,
    dailyRevenueBase: 470000,
    competitionLevel: 'Tinggi',
    buyingPower: 'Tinggi',
    requiredLevel: 5,
  },
  {
    id: 'jakarta-menteng',
    city: 'Jakarta',
    name: 'Jakarta Menteng',
    openCost: 18000000,
    rentPerDay: 380000,
    dailyRevenueBase: 680000,
    competitionLevel: 'Tinggi',
    buyingPower: 'Premium',
    requiredLevel: 6,
  },
  {
    id: 'surabaya-tunjungan',
    city: 'Surabaya',
    name: 'Surabaya Tunjungan',
    openCost: 22000000,
    rentPerDay: 420000,
    dailyRevenueBase: 760000,
    competitionLevel: 'Sedang',
    buyingPower: 'Premium',
    requiredLevel: 8,
  },
];

export const INITIAL_ACHIEVEMENTS: AchievementItem[] = [
  { id: 'first-customer', title: 'First Customer', description: 'Layani pelanggan pertamamu.', rewardCash: 50000, unlocked: false },
  { id: 'perfect-haircut', title: 'Perfect Haircut', description: 'Raih skor cukuran 95 atau lebih.', rewardCash: 150000, unlocked: false },
  { id: 'first-employee', title: 'First Employee', description: 'Rekrut karyawan pertamamu.', rewardCash: 250000, unlocked: false },
  { id: 'first-branch', title: 'First Expansion', description: 'Buka cabang kedua di luar Bekasi.', rewardCash: 1000000, unlocked: false },
  { id: 'first-million', title: 'Millionaire Barber', description: 'Kumpulkan saldo Rp10.000.000.', rewardCash: 500000, unlocked: false },
  { id: '100-happy', title: '100 Happy Customers', description: 'Layani 100 pelanggan dengan rating 4★ ke atas (skor 80+).', rewardCash: 1000000, unlocked: false },
  { id: 'barber-legend', title: 'Barber Legend', description: 'Capai level 10 — Barber Empire CEO.', rewardCash: 10000000, unlocked: false },
];

export const NPC_NAMES = [
  'Budi', 'Rizky', 'Fajar', 'Dimas', 'Andi', 'Kevin', 'Bagas', 'Reza',
  'Gilang', 'Rama', 'Arif', 'Taufik', 'Hendra', 'Bayu', 'Ilham', 'Dodi',
  'Wahyu', 'Eko', 'Nanda', 'Iqbal', 'Aldi', 'Yusuf', 'Teguh', 'Fikri',
];

export const NPC_SHIRT_COLORS = [
  '#0284c7', '#10b981', '#f59e0b', '#6366f1', '#ec4899', '#14b8a6', '#e11d48',
];


export const SKILL_TREE_CATALOG: SkillTreeItem[] = [
  {
    id: 'steady-hand',
    branch: 'Teknik',
    name: 'Tangan Stabil',
    description: 'Zona hijau mini-game cukur lebih lebar (+6px presisi).',
    costPoints: 1,
    requiredLevel: 1,
  },
  {
    id: 'master-blend',
    branch: 'Teknik',
    name: 'Master Gradasi',
    description: 'Bonus +20% XP dari setiap pelanggan yang selesai.',
    costPoints: 1,
    requiredLevel: 2,
  },
  {
    id: 'charisma',
    branch: 'Pelayanan',
    name: 'Ramah & Karismatik',
    description: 'Tip pelanggan meningkat +25% saat skor 75+.',
    costPoints: 1,
    requiredLevel: 1,
  },
  {
    id: 'reputation-boost',
    branch: 'Pelayanan',
    name: 'Mulut ke Mulut',
    description: 'Bonus +1 Reputasi ekstra setiap rating bagus (80+).',
    costPoints: 1,
    requiredLevel: 2,
  },
  {
    id: 'smart-ops',
    branch: 'Bisnis',
    name: 'Manajemen Efisien',
    description: 'Hemat 20% tagihan listrik & air harian.',
    costPoints: 1,
    requiredLevel: 2,
  },
  {
    id: 'leader-aura',
    branch: 'Bisnis',
    name: 'Kepemimpinan Tim',
    description: 'Omzet pasif seluruh karyawan meningkat +15%.',
    costPoints: 2,
    requiredLevel: 3,
  },
];

export const MAX_EMPLOYEES = 6;
export const EMPLOYEE_TRAINING_COST = 350000;
export const EMPLOYEE_BONUS_COST = 150000;


export const INITIAL_MISSIONS: MissionItem[] = [
  { id: 'daily-10-cust', title: 'Layani 10 Pelanggan', progress: 0, target: 10, rewardCash: 150000, rewardXp: 100, claimed: false, scope: 'daily' },
  { id: 'daily-5-good', title: 'Dapatkan 5 Rating Bagus (80+)', progress: 0, target: 5, rewardCash: 100000, rewardXp: 80, claimed: false, scope: 'daily' },
  { id: 'daily-500k', title: 'Kumpulkan Omzet Rp500.000', progress: 0, target: 500000, rewardCash: 200000, rewardXp: 120, claimed: false, scope: 'daily' },
  { id: 'hire-first', title: 'Rekrut Karyawan Pertama', progress: 0, target: 1, rewardCash: 400000, rewardXp: 200, claimed: false, scope: 'milestone' },
  { id: 'weekly-25-cust', title: 'Target Mingguan: 25 Pelanggan', progress: 0, target: 25, rewardCash: 550000, rewardXp: 300, claimed: false, scope: 'weekly' },
  { id: 'weekly-branch', title: 'Miliki 2 Cabang', progress: 1, target: 2, rewardCash: 1200000, rewardXp: 450, claimed: false, scope: 'milestone' },
];

/**
 * Semua angka keseimbangan game ada di sini. Ubah di satu tempat ini kalau terasa kurang pas.
 */
export const GAME_BALANCE = {
  /** Detik nyata per fase waktu (pagi/siang/sore/malam). 1 hari = 4 fase. */
  PHASE_SECONDS: 90,
  /** Pelanggan yang harus dilayani dalam sehari agar omzet pasif cair 100% (di bawahnya proporsional). */
  PASSIVE_ACTIVITY_TARGET: 5,
  /** Jeda datang pelanggan otomatis (ms). */
  BASE_SPAWN_MS: 9000,
  PROMO_SPAWN_MS: 6000,
  /** Poin kesabaran yang hilang per detik saat menunggu di antrean (sebelum modifier). */
  PATIENCE_DECAY_PER_SEC: 0.45,
  /** Reputasi hilang jika pelanggan pergi karena menunggu terlalu lama. */
  LEAVE_REP_PENALTY: 2,
  /** Reputasi menambah frekuensi pelanggan datang: +min(MAX, rep/DIVISOR). */
  REP_SPAWN_BONUS_MAX: 0.6,
  REP_SPAWN_DIVISOR: 150,
  /** Anggaran pelanggan = harga dasar x acak(MIN..MAX) + bonus reputasi. */
  BUDGET_FACTOR_MIN: 0.95,
  BUDGET_FACTOR_MAX: 1.5,
  REP_BUDGET_BONUS_MAX: 0.25,
  REP_BUDGET_DIVISOR: 400,
  /** Harga di atas normal membuat pelanggan lebih cepat tidak sabar (dan sebaliknya). */
  PRICE_PATIENCE_SENSITIVITY: 1.5,
} as const;

export interface UpgradeModifiers {
  patienceDecayMult: number;
  tipMult: number;
  spawnMult: number;
}

const UPGRADE_EFFECTS: Record<string, Partial<UpgradeModifiers>> = {
  'mirror-led': { tipMult: 1.15 },
  'chair-classic': { spawnMult: 1.1 },
  'sofa-leather': { patienceDecayMult: 0.75 },
  'ac-1pk': { patienceDecayMult: 0.8 },
  // 'clipper-pro' memengaruhi mini-game (zona presisi), bukan modifier di sini.
};

export function getUpgradeModifiers(installed: string[] | undefined): UpgradeModifiers {
  const mods: UpgradeModifiers = { patienceDecayMult: 1, tipMult: 1, spawnMult: 1 };
  for (const slug of installed ?? []) {
    const e = UPGRADE_EFFECTS[slug];
    if (!e) continue;
    mods.patienceDecayMult *= e.patienceDecayMult ?? 1;
    mods.tipMult *= e.tipMult ?? 1;
    mods.spawnMult *= e.spawnMult ?? 1;
  }
  return mods;
}
