import { ServiceCatalogItem, UpgradeCatalogItem } from '@/types/game';

export const SERVICES_CATALOG: ServiceCatalogItem[] = [
  { slug: 'basic-haircut', name: 'Basic Haircut', price: 30000, difficulty: 1, requiredLevel: 1, xpReward: 25, reputationReward: 2 },
  { slug: 'buzz-cut', name: 'Buzz Cut', price: 25000, difficulty: 1, requiredLevel: 1, xpReward: 20, reputationReward: 2 },
  { slug: 'hair-wash', name: 'Hair Wash', price: 20000, difficulty: 1, requiredLevel: 1, xpReward: 15, reputationReward: 2 },
  { slug: 'hair-styling', name: 'Hair Styling', price: 25000, difficulty: 1, requiredLevel: 1, xpReward: 20, reputationReward: 2 },
  { slug: 'low-fade', name: 'Low Fade', price: 45000, difficulty: 2, requiredLevel: 2, xpReward: 40, reputationReward: 4 },
  { slug: 'mid-fade', name: 'Mid Fade', price: 45000, difficulty: 2, requiredLevel: 2, xpReward: 40, reputationReward: 4 },
  { slug: 'beard-trim', name: 'Beard Trim', price: 25000, difficulty: 2, requiredLevel: 2, xpReward: 25, reputationReward: 3 },
  { slug: 'high-fade', name: 'High Fade', price: 50000, difficulty: 3, requiredLevel: 3, xpReward: 50, reputationReward: 5 },
  { slug: 'taper-fade', name: 'Taper Fade', price: 55000, difficulty: 3, requiredLevel: 3, xpReward: 55, reputationReward: 6 },
  { slug: 'french-crop', name: 'French Crop', price: 55000, difficulty: 3, requiredLevel: 3, xpReward: 55, reputationReward: 6 },
  { slug: 'undercut', name: 'Undercut', price: 50000, difficulty: 3, requiredLevel: 3, xpReward: 50, reputationReward: 5 },
  { slug: 'skin-fade', name: 'Skin Fade', price: 60000, difficulty: 4, requiredLevel: 4, xpReward: 70, reputationReward: 8 },
  { slug: 'pompadour', name: 'Pompadour', price: 65000, difficulty: 4, requiredLevel: 5, xpReward: 80, reputationReward: 9 },
  { slug: 'hair-coloring', name: 'Hair Coloring', price: 150000, difficulty: 5, requiredLevel: 6, xpReward: 120, reputationReward: 15 },
];

export const UPGRADES_CATALOG: UpgradeCatalogItem[] = [
  {
    slug: 'mirror-led',
    name: 'Cermin LED Minimalis',
    category: 'mirror',
    cost: 800000,
    reputationBonus: 8,
    requiredLevel: 1,
    description: 'Pencahayaan cermin LED modern. Menambah reputasi toko +8.',
  },
  {
    slug: 'chair-classic',
    name: 'Kursi Barber Ke-2',
    category: 'chair',
    cost: 1500000,
    reputationBonus: 5,
    requiredLevel: 1,
    description: 'Tambah 1 kursi barber ekstra di ruangan 3D & +5 reputasi.',
  },
  {
    slug: 'clipper-pro',
    name: 'Clipper Cordless Pro',
    category: 'tool',
    cost: 1200000,
    reputationBonus: 10,
    requiredLevel: 2,
    description: 'Memperlebar zona presisi mini-game cukur & +10 reputasi.',
  },
  {
    slug: 'sofa-leather',
    name: 'Sofa Tunggu Kulit',
    category: 'sofa',
    cost: 2500000,
    reputationBonus: 12,
    requiredLevel: 2,
    description: 'Sofa tunggu kulit elegan di area tunggu & +12 reputasi.',
  },
  {
    slug: 'ac-1pk',
    name: 'AC Split 1 PK',
    category: 'ac',
    cost: 3200000,
    reputationBonus: 15,
    requiredLevel: 2,
    description: 'Ruangan sejuk dipasang di dinding belakang & +15 reputasi.',
  },
];

export const NPC_NAMES = [
  'Budi', 'Rizky', 'Fajar', 'Dimas', 'Andi', 'Kevin', 'Bagas', 'Reza',
  'Gilang', 'Rama', 'Arif', 'Taufik', 'Hendra', 'Bayu', 'Ilham', 'Dodi',
];

export const NPC_SHIRT_COLORS = [
  '#0284c7', '#10b981', '#f59e0b', '#6366f1', '#ec4899', '#14b8a6', '#e11d48',
];
