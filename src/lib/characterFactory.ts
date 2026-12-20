import type {
  AccessoryType,
  BodyBuild,
  CharacterAppearance,
  CustomerNPC,
  HeadShape,
  PersonalityKey,
} from '@/types/game';

const SKIN_TONES = ['#e7b98f', '#d9a06c', '#c68652', '#a86c3e', '#8d5524', '#f1c9a5'];
const HAIR_COLORS = ['#18181b', '#27272a', '#3b2416', '#1c1917', '#451a03'];
const EYE_COLORS = ['#18181b', '#2c1810', '#1e293b', '#3f2e21'];
const PANTS_COLORS = ['#1e293b', '#0f172a', '#334155', '#292524', '#172554', '#3f3f46'];
const BODY_BUILDS: BodyBuild[] = ['slim', 'average', 'broad', 'stocky'];
const HEAD_SHAPES: HeadShape[] = ['oval', 'round', 'square'];
const HAIR_STYLES: Array<'fade' | 'quiff' | 'curly'> = ['fade', 'quiff', 'curly'];
const ACCESSORIES: AccessoryType[] = ['none', 'none', 'glasses', 'beard', 'cap'];

const BACKSTORY_BY_PERSONALITY: Record<PersonalityKey, string[]> = {
  ramah: [
    'Barista kedai kopi sebelah yang suka ngobrol ringan.',
    'Desainer grafis freelance yang lagi cari potongan santai.',
  ],
  cerewet: [
    'Anak komunitas motor yang punya banyak cerita seru.',
    'Sales lapangan yang hafal semua tempat makan enak di Bekasi.',
  ],
  pendiam: [
    'Programmer WFH yang cuma pengen duduk tenang sambil dicukur rapi.',
    'Mahasiswa tingkat akhir yang lagi ngejar revisi skripsi.',
  ],
  perfeksionis: [
    'Karyawan bank yang besok ada presentasi penting depan direksi.',
    'Fotografer wedding yang detail banget soal simetri fade.',
  ],
  terburu_buru: [
    'Ojek online yang nyempatin potong rambut di sela jam sepi.',
    'Supervisor proyek yang harus balik ke lokasi dalam 20 menit.',
  ],
  loyal: [
    'Warga lokal yang selalu percaya kualitas kursi langganannya.',
    'Pemilik toko kelontong dekat ruko yang sering kasih tip.',
  ],
  komplain: [
    'Baru pertama kali ke sini karena tempat lamanya lagi tutup.',
    'Pernah trauma kependekan di barbershop lain minggu lalu.',
  ],
};

function pick<T>(arr: T[], seed?: number): T {
  if (typeof seed === 'number') {
    return arr[Math.abs(seed) % arr.length];
  }
  return arr[Math.floor(Math.random() * arr.length)];
}

export function hashString(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function generateCharacterAppearance(name: string): CharacterAppearance {
  const s = hashString(name);
  return {
    skinTone: pick(SKIN_TONES, s),
    hairColor: pick(HAIR_COLORS, s >> 2),
    eyeColor: pick(EYE_COLORS, s >> 3),
    pantsColor: pick(PANTS_COLORS, s >> 4),
    bodyBuild: pick(BODY_BUILDS, s >> 5),
    headShape: pick(HEAD_SHAPES, s >> 6),
    noseScale: 0.85 + ((s % 5) * 0.08),
    jawWidth: 0.78 + (((s >> 1) % 5) * 0.06),
    hairStyle: pick(HAIR_STYLES, s >> 7),
    accessory: pick(ACCESSORIES, s >> 8),
  };
}

export function generateCustomerBackstory(personality: PersonalityKey = 'ramah', seed?: string): string {
  const list = BACKSTORY_BY_PERSONALITY[personality] ?? BACKSTORY_BY_PERSONALITY.ramah;
  return pick(list, seed ? hashString(seed) : undefined);
}

export interface SpecialVipCustomer {
  key: string;
  name: string;
  shirtColor: string;
  serviceSlug: string;
  serviceName: string;
  age: number;
  personality: PersonalityKey;
  personalityLabel: string;
  quote: string;
  backstory: string;
  appearance: CharacterAppearance;
}

export const SPECIAL_VIP_CUSTOMERS: SpecialVipCustomer[] = [
  {
    key: 'vip-bagas',
    name: 'Bagas',
    shirtColor: '#18181b',
    serviceSlug: 'skin-fade',
    serviceName: 'Skin Fade',
    age: 26,
    personality: 'loyal',
    personalityLabel: 'Langganan VIP',
    quote: 'Halo Bang, potong kayak biasa ya. Model crop fade-nya rapiin.',
    backstory: 'Pelanggan tetap berkaus hitam oversized yang selalu minta Textured Crop Fade rapi dan simetris.',
    appearance: {
      skinTone: '#c68652',
      hairColor: '#18181b',
      eyeColor: '#18181b',
      pantsColor: '#1e293b',
      bodyBuild: 'average',
      headShape: 'oval',
      noseScale: 1.0,
      jawWidth: 0.88,
      hairStyle: 'fade',
      accessory: 'beard',
      glbModelKey: 'vip-bagas',
    },
  },
];

/** Pelanggan scripted untuk handoff pertama dari Chapter 1 ke minigame. */
export function buildChapterOneCustomer(): CustomerNPC {
  return {
    id: 'chapter-1-dimas',
    name: 'Dimas',
    category: 'regular',
    serviceSlug: 'basic-haircut',
    serviceName: 'Basic Haircut',
    price: 30000,
    difficulty: 1,
    patience: 100,
    shirtColor: '#2563eb',
    state: 'waiting',
    age: 24,
    personality: 'terburu_buru',
    personalityLabel: 'Pelanggan Pertama',
    quote: 'Besok saya ada interview, Bang. Jangan terlalu pendek ya.',
    budget: 45000,
    appearance: {
      ...generateCharacterAppearance('Dimas Chapter 1'),
      hairStyle: 'fade',
      accessory: 'none',
    },
    backstory: 'Karyawan muda yang datang sebelum interview kerja pertamanya.',
  };
}
