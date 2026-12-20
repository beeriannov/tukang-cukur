/**
 * CATATAN: registry karakter ini BELUM dipakai oleh game (belum ada komponen yang memuat GLB karakter).
 * Untuk model properti/interior toko, lihat src/lib/propModels.ts dan public/models/props/README.md.
 */
/**
 * AI 3D Character Asset Registry (GLB / GLTF)
 *
 * Cara menambahkan model 3D dari Meshy AI / Tripo AI / Mixamo:
 * 1. Simpan file .glb teroptimasi (< 15.000 triangles, tekstur <= 1024px) di:
 *    public/models/characters/<nama-file>.glb
 * 2. Daftarkan entry baru di CHARACTER_MODEL_REGISTRY di bawah ini.
 * 3. Jika file belum tersedia, game otomatis memakai fallback RealisticAvatar prosedural
 *    tanpa error atau layar kosong.
 */

export interface CharacterModelEntry {
  key: string;
  label: string;
  source: 'meshy' | 'tripo' | 'mixamo' | 'custom';
  glbUrl: string;
  targetHeightMeters: number;
  maxTrianglesBudget: number;
  rigged: boolean;
}

export const AI_ASSET_BUDGET = {
  maxTrianglesPerCharacter: 15000,
  maxTextureSizePx: 1024,
  recommendedFormat: 'glb' as const,
  preferredCompression: 'draco' as const,
};

export const CHARACTER_MODEL_REGISTRY: Record<string, CharacterModelEntry> = {
  'vip-bagas': {
    key: 'vip-bagas',
    label: 'Bagas (Pelanggan VIP)',
    source: 'meshy',
    glbUrl: '/models/characters/vip-bagas.glb',
    targetHeightMeters: 1.76,
    maxTrianglesBudget: 15000,
    rigged: true,
  },
  // Contoh (aktifkan setelah file .glb ditaruh di public/models/characters/):
  // 'barber-player-v1': {
  //   key: 'barber-player-v1',
  //   label: 'Barber Utama (AI GLB)',
  //   source: 'meshy',
  //   glbUrl: '/models/characters/barber-player-v1.glb',
  //   targetHeightMeters: 1.75,
  //   maxTrianglesBudget: 12000,
  //   rigged: true,
  // },
};

export function resolveCharacterModelUrl(key?: string): CharacterModelEntry | null {
  if (!key) return null;
  return CHARACTER_MODEL_REGISTRY[key] ?? null;
}
