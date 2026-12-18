export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export type WeatherType = 'sunny' | 'rain' | 'hot';

export type CustomerCategory =
  | 'regular'
  | 'loyal'
  | 'premium'
  | 'picky'
  | 'rushed'
  | 'vip'
  | 'influencer';

export type PersonalityKey =
  | 'ramah'
  | 'cerewet'
  | 'pendiam'
  | 'perfeksionis'
  | 'terburu_buru'
  | 'loyal'
  | 'komplain';

export type EmployeeRole =
  | 'junior_barber'
  | 'senior_barber'
  | 'master_barber'
  | 'cashier'
  | 'supervisor'
  | 'branch_manager';

export interface CustomerNPC {
  id: string;
  name: string;
  category: CustomerCategory;
  serviceSlug: string;
  serviceName: string;
  price: number;
  difficulty: number;
  patience: number;
  shirtColor: string;
  state: 'entering' | 'waiting' | 'seated' | 'serving' | 'paying' | 'leaving';
  age?: number;
  personality?: PersonalityKey;
  personalityLabel?: string;
  quote?: string;
  budget?: number;
}

export interface CustomerReview {
  id: string;
  customerName: string;
  serviceName: string;
  rating: number;
  comment: string;
  timeLabel: string;
  personalityLabel: string;
}

export interface DailyReportPoint {
  day: number;
  revenue: number;
  expense: number;
  customers: number;
  net: number;
}

export interface ServiceCatalogItem {
  slug: string;
  name: string;
  price: number;
  difficulty: number;
  requiredLevel: number;
  xpReward: number;
  reputationReward: number;
}

export interface UpgradeCatalogItem {
  slug: string;
  name: string;
  category: 'chair' | 'mirror' | 'ac' | 'sofa' | 'tool';
  cost: number;
  reputationBonus: number;
  requiredLevel: number;
  description: string;
}

export interface EmployeeCandidate {
  role: EmployeeRole;
  roleLabel: string;
  hiringFee: number;
  salaryPerDay: number;
  baseSkill: number;
  baseSpeed: number;
  passiveIncomePerDay: number;
  requiredLevel: number;
  description: string;
}

export interface HiredEmployee {
  id: string;
  name: string;
  role: EmployeeRole;
  roleLabel: string;
  skill: number;
  speed: number;
  salaryPerDay: number;
  passiveIncomePerDay: number;
  satisfaction: number;
  shirtColor: string;
}

export interface BranchCatalogItem {
  id: string;
  city: string;
  name: string;
  openCost: number;
  rentPerDay: number;
  dailyRevenueBase: number;
  competitionLevel: 'Rendah' | 'Sedang' | 'Tinggi';
  buyingPower: string;
  requiredLevel: number;
}

export interface TransactionRecord {
  id: string;
  txType: 'income' | 'expense';
  category: string;
  amount: number;
  description: string;
  timeLabel: string;
}

export interface MissionItem {
  id: string;
  title: string;
  progress: number;
  target: number;
  rewardCash: number;
  rewardXp: number;
  claimed: boolean;
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  rewardCash: number;
  unlocked: boolean;
}

export interface PlayerHudState {
  characterName: string;
  level: number;
  xp: number;
  reputation: number;
  balance: number;
  dailyRevenue: number;
  dailyExpense: number;
  customersServed: number;
  goodRatingsCount: number;
  inGameDay: number;
  timeOfDay: TimeOfDay;
}

export const CAREER_TITLES: Record<number, string> = {
  1: 'Beginner Barber',
  2: 'Junior Barber',
  3: 'Skilled Barber',
  4: 'Professional Barber',
  5: 'Senior Barber',
  6: 'Master Barber',
  7: 'Barberpreneur',
  8: 'Shop Owner',
  9: 'Business Owner',
  10: 'Barber Empire CEO',
};

export const TIME_LABELS: Record<TimeOfDay, string> = {
  morning: 'Pagi',
  afternoon: 'Siang',
  evening: 'Sore',
  night: 'Malam',
};

export const WEATHER_LABELS: Record<WeatherType, string> = {
  sunny: 'Cerah',
  rain: 'Hujan',
  hot: 'Panas',
};
