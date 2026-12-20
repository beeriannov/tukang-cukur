> **Catatan:** model karakter belum terhubung ke game (belum ada kode yang memuatnya), jadi menaruh file di folder ini belum berefek. Yang sudah aktif: model interior toko di `public/models/props/` (lihat README di sana).

# Panduan Integrasi Aset Karakter 3D AI (GLB / GLTF)

Game **TUKANG CUKUR** sudah memiliki `src/lib/aiAssetLoader.ts` agar kamu bisa memasukkan karakter 3D realistis hasil AI tanpa mengubah logika gameplay.

## 1. Platform AI yang Direkomendasikan
* **Meshy AI** — Mendukung Text-to-3D & Image-to-3D, auto-rigging, remesh poligon rendah, dan ekspor langsung ke **GLB** (API v2: `/openapi/v2/text-to-3d`).
* **Tripo AI** — Mendukung seri **P Series** (low face count & topologi bersih khusus game/real-time) dengan ekspor **GLB/GLTF** dan opsi `face_limit` serta tekstur PBR.
* **Mixamo** — Cocok untuk auto-rigging dan animasi karakter humanoid (`Idle`, `Walking`, `Sitting`, `Talking`) sebelum diekspor ke `.glb` lewat Blender.

## 2. Standar Optimasi Wajib (Agar Ringan di Browser)
* **Format utama:** `.glb` (binary GLTF, kompresi Draco jika memungkinkan).
* **Polycount:** Maksimal `15.000 triangles` per karakter.
* **Resolusi tekstur:** Maksimal `1024 × 1024` (PBR BaseColor + Roughness/Normal).
* **Lokasi penyimpanan:** `public/models/characters/<nama-karakter>.glb`.

## 3. Cara Mendaftarkan Model Baru
Buka `src/lib/aiAssetLoader.ts`, lalu tambahkan entry di `CHARACTER_MODEL_REGISTRY`:

```ts
'barber-player-v1': {
  key: 'barber-player-v1',
  label: 'Barber Utama',
  source: 'meshy',
  glbUrl: '/models/characters/barber-player-v1.glb',
  targetHeightMeters: 1.75,
  maxTrianglesBudget: 12000,
  rigged: true,
}
```

## 4. Keamanan API Key
Jika nanti kamu ingin menghubungkan generator Meshy/Tripo langsung dari server Next.js:
* Simpan API key **hanya** di `.env.local` (server-side), misalnya `MESHY_API_KEY=...` atau `TRIPO_API_KEY=...`.
* **Jangan pernah** menaruh API key di komponen client atau commit ke GitHub.
