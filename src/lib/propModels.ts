/**
 * Slot model 3D untuk "tempat" (interior toko).
 *
 * Cara pakai (tanpa edit kode): taruh file GLB di public/models/props/<kunci-slot>.glb
 * misalnya  public/models/props/sofa.glb  lalu push. Game otomatis memakainya.
 * Jika file tidak ada / gagal dimuat, game memakai versi bawaan (dibuat dari kode).
 */
import { AVAILABLE_PROP_FILES } from '@/lib/propModels.generated';

export type PropKey =
  | 'barber-chair'
  | 'sofa'
  | 'cashier-counter'
  | 'wash-station'
  | 'grooming-rack'
  | 'potted-plant'
  | 'pendant-lamp'
  | 'barber-pole';

export type FitAxis = 'x' | 'y' | 'z';

export interface PropSlot {
  label: string;
  /** Sumbu yang dipakai untuk menentukan ukuran (x = lebar, y = tinggi, z = kedalaman). */
  fitAxis: FitAxis;
  /** Ukuran model pada sumbu itu, dalam meter (skala dibuat seragam, bentuk tidak gepeng). */
  fitMeters: number;
  /** 'ground' = kaki di lantai. 'top' = digantung dari titik atas (lampu gantung). */
  anchor: 'ground' | 'top';
  /** Putaran bawaan agar sisi depan model (standar glTF: +Z) menghadap arah yang benar di toko. */
  rotationY: number;
  /** Petunjuk untuk pencarian model. */
  hint: string;
}

export const PROP_SLOTS: Record<PropKey, PropSlot> = {
  'barber-chair': {
    label: 'Kursi barber (2 buah, dipakai kembar)',
    fitAxis: 'y',
    fitMeters: 1.5,
    anchor: 'ground',
    rotationY: Math.PI, // menghadap cermin (arah -Z)
    hint: 'barber chair / salon chair, low poly',
  },
  sofa: {
    label: 'Sofa ruang tunggu (3 tempat duduk)',
    fitAxis: 'x',
    fitMeters: 3.0,
    anchor: 'ground',
    rotationY: Math.PI,
    hint: 'sofa 3 seater / couch',
  },
  'cashier-counter': {
    label: 'Meja kasir',
    fitAxis: 'x',
    fitMeters: 2.2,
    anchor: 'ground',
    rotationY: Math.PI,
    hint: 'counter / reception desk / bar counter',
  },
  'wash-station': {
    label: 'Stasiun keramas (kursi + wastafel)',
    fitAxis: 'y',
    fitMeters: 1.25,
    anchor: 'ground',
    rotationY: 0,
    hint: 'shampoo chair / salon backwash unit',
  },
  'grooming-rack': {
    label: 'Rak perlengkapan di dinding kiri',
    fitAxis: 'y',
    fitMeters: 2.0,
    anchor: 'ground',
    rotationY: Math.PI / 2, // menghadap ke dalam ruangan (+X)
    hint: 'bookcase / shelf / shelving unit',
  },
  'potted-plant': {
    label: 'Tanaman pot',
    fitAxis: 'y',
    fitMeters: 1.0,
    anchor: 'ground',
    rotationY: 0,
    hint: 'potted plant / houseplant',
  },
  'pendant-lamp': {
    label: 'Lampu gantung (2 buah, dipakai kembar)',
    fitAxis: 'y',
    fitMeters: 1.0,
    anchor: 'top',
    rotationY: 0,
    hint: 'pendant lamp / hanging lamp',
  },
  'barber-pole': {
    label: 'Tiang barber (merah-putih)',
    fitAxis: 'y',
    fitMeters: 2.0,
    anchor: 'ground',
    rotationY: 0,
    hint: 'barber pole',
  },
};

export const PROP_KEYS = Object.keys(PROP_SLOTS) as PropKey[];

export interface PropModelEntry {
  key: PropKey;
  url: string;
  fitAxis: FitAxis;
  fitMeters: number;
  anchor: 'ground' | 'top';
  rotationY: number;
  offset: [number, number, number];
}

type Override = Partial<Pick<PropModelEntry, 'fitAxis' | 'fitMeters' | 'anchor' | 'rotationY' | 'offset'>>;

/**
 * Penyesuaian per model setelah dicoba di layar (putar, besar-kecil, geser).
 * Diisi berdasarkan hasil lihat di game, misalnya:
 *   sofa: { rotationY: 0, fitMeters: 2.8, offset: [0, 0, 0.1] }
 */
export const PROP_OVERRIDES: Partial<Record<PropKey, Override>> = {};

export function buildRegistry(
  available: readonly string[],
  overrides: Partial<Record<PropKey, Override>> = {}
): Partial<Record<PropKey, PropModelEntry>> {
  const registry: Partial<Record<PropKey, PropModelEntry>> = {};
  for (const key of PROP_KEYS) {
    if (!available.includes(key)) continue;
    const slot = PROP_SLOTS[key];
    const o = overrides[key] ?? {};
    registry[key] = {
      key,
      url: `/models/props/${key}.glb`,
      fitAxis: o.fitAxis ?? slot.fitAxis,
      fitMeters: o.fitMeters ?? slot.fitMeters,
      anchor: o.anchor ?? slot.anchor,
      rotationY: o.rotationY ?? slot.rotationY,
      offset: o.offset ?? [0, 0, 0],
    };
  }
  return registry;
}

export const PROP_MODEL_REGISTRY = buildRegistry(AVAILABLE_PROP_FILES, PROP_OVERRIDES);

interface BoxLike {
  min: { x: number; y: number; z: number };
  max: { x: number; y: number; z: number };
}

/**
 * Menghitung skala dan pergeseran agar model: berukuran sesuai, berpusat di sumbu X/Z,
 * dan menapak lantai (atau menggantung dari titik atas untuk lampu).
 * `shift` dalam satuan model (diterapkan di dalam grup yang sudah diskalakan).
 */
export function computeFit(box: BoxLike, entry: Pick<PropModelEntry, 'fitAxis' | 'fitMeters' | 'anchor'>) {
  const size = { x: box.max.x - box.min.x, y: box.max.y - box.min.y, z: box.max.z - box.min.z };
  const dim = size[entry.fitAxis];
  const scale = dim > 1e-6 ? entry.fitMeters / dim : 1;
  const cx = (box.min.x + box.max.x) / 2;
  const cz = (box.min.z + box.max.z) / 2;
  const shiftY = entry.anchor === 'top' ? -box.max.y : -box.min.y;
  return { scale, shift: [-cx, shiftY, -cz] as [number, number, number], size };
}
