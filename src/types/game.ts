export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export interface CustomerNPC {
  id: string;
  name: string;
  category: 'regular' | 'loyal' | 'premium' | 'picky' | 'rushed' | 'vip' | 'influencer';
  serviceSlug: string;
  serviceName: string;
  price: number;
  patience: number;
  state: 'entering' | 'waiting' | 'seated' | 'serving' | 'paying' | 'leaving';
}

export interface PlayerHudState {
  characterName: string;
  level: number;
  xp: number;
  reputation: number;
  balance: number;
  dailyRevenue: number;
  customersServed: number;
  timeOfDay: TimeOfDay;
}
