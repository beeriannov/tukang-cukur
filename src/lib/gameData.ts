import {
  AchievementItem,
  BranchCatalogItem,
  CustomerCategory,
  EmployeeCandidate,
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
    description: 'Pencahayaan cermin LED modern + rak vanity. Reputasi +8.',
  },
  {
    slug: 'chair-classic',
    name: 'Kursi Barber Ke-2',
    category: 'chair',
    cost: 1500000,
    reputationBonus: 5,
    requiredLevel: 1,
    description: 'Tambah 1 kursi barber ekstra di ruangan 3D. Reputasi +5.',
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
    description: 'Sofa tunggu kulit elegan di area tunggu. Reputasi +12.',
  },
  {
    slug: 'ac-1pk',
    name: 'AC Split 1 PK',
    category: 'ac',
    cost: 3200000,
    reputationBonus: 15,
    requiredLevel: 2,
    description: 'AC terpasang di dinding belakang toko. Reputasi +15.',
  },
];

export const EMPLOYEE_ROLES_CATALOG: EmployeeCandidate[] = [
  {
    role: 'junior_barber',
    roleLabel: 'Junior Barber',
    hiringFee: 500000,
    salaryPerDay: 85000,
    baseSkill: 35,
    baseSpeed: 40,
    passiveIncomePerDay: 180000,
    requiredLevel: 1,
    description: 'Membantu melayani potongan standar & menambah omzet harian.',
  },
  {
    role: 'cashier',
    roleLabel: 'Cashier',
    hiringFee: 600000,
    salaryPerDay: 75000,
    baseSkill: 50,
    baseSpeed: 65,
    passiveIncomePerDay: 150000,
    requiredLevel: 2,
    description: 'Menjaga meja kasir & upsell produk pomade/grooming.',
  },
  {
    role: 'senior_barber',
    roleLabel: 'Senior Barber',
    hiringFee: 1200000,
    salaryPerDay: 150000,
    baseSkill: 68,
    baseSpeed: 62,
    passiveIncomePerDay: 340000,
    requiredLevel: 3,
    description: 'Ahli fade & gaya modern dengan omzet harian jauh lebih tinggi.',
  },
  {
    role: 'master_barber',
    roleLabel: 'Master Barber',
    hiringFee: 2500000,
    salaryPerDay: 240000,
    baseSkill: 88,
    baseSpeed: 80,
    passiveIncomePerDay: 560000,
    requiredLevel: 5,
    description: 'Barber kelas atas untuk menarik pelanggan VIP.',
  },
  {
    role: 'supervisor',
    roleLabel: 'Supervisor',
    hiringFee: 3000000,
    salaryPerDay: 280000,
    baseSkill: 80,
    baseSpeed: 85,
    passiveIncomePerDay: 640000,
    requiredLevel: 6,
    description: 'Menjaga disiplin tim dan meningkatkan produktivitas toko.',
  },
  {
    role: 'branch_manager',
    roleLabel: 'Branch Manager',
    hiringFee: 5000000,
    salaryPerDay: 400000,
    baseSkill: 92,
    baseSpeed: 90,
    passiveIncomePerDay: 950000,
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
    dailyRevenueBase: 320000,
    competitionLevel: 'Rendah',
    buyingPower: 'Menengah',
    requiredLevel: 2,
  },
  {
    id: 'tangerang-serpong',
    city: 'Tangerang',
    name: 'Gading Serpong',
    openCost: 12000000,
    rentPerDay: 220000,
    dailyRevenueBase: 620000,
    competitionLevel: 'Sedang',
    buyingPower: 'Tinggi',
    requiredLevel: 4,
  },
  {
    id: 'bandung-dago',
    city: 'Bandung',
    name: 'Bandung Dago',
    openCost: 18000000,
    rentPerDay: 280000,
    dailyRevenueBase: 850000,
    competitionLevel: 'Tinggi',
    buyingPower: 'Tinggi',
    requiredLevel: 5,
  },
  {
    id: 'jakarta-menteng',
    city: 'Jakarta',
    name: 'Jakarta Menteng',
    openCost: 30000000,
    rentPerDay: 450000,
    dailyRevenueBase: 1450000,
    competitionLevel: 'Tinggi',
    buyingPower: 'Premium',
    requiredLevel: 6,
  },
  {
    id: 'surabaya-tunjungan',
    city: 'Surabaya',
    name: 'Surabaya Tunjungan',
    openCost: 42000000,
    rentPerDay: 520000,
    dailyRevenueBase: 1850000,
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
