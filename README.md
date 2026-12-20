# TUKANG CUKUR — Indonesian Barber Shop Life & Business Simulator

Phase 1 Foundation: Next.js 14 (App Router), TypeScript, Tailwind CSS, React Three Fiber, Zustand, dan Supabase PostgreSQL (RLS + Server-Side RPC).

## Cara Menjalankan Lokal
1. Install dependencies:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env.local` dan isi credentials Supabase.
3. Jalankan SQL di Supabase SQL Editor **berurutan**:
   1. `supabase/migrations/001_init_schema.sql`
   2. `supabase/seed.sql`
   3. `supabase/migrations/002_security_and_signup.sql`
   4. `supabase/seed.sql` (jalankan lagi; aman, idempotent)

   Verifikasi (SQL Editor):
   ```sql
   -- harus 17 | 6 | 7
   select (select count(*) from catalog_services), (select count(*) from catalog_missions), (select count(*) from catalog_achievements);
   -- harus ada trigger
   select tgname from pg_trigger where tgname = 'on_auth_user_created';
   -- harus TANPA anon/authenticated
   select grantee from information_schema.routine_privileges where routine_name = 'complete_haircut_service';
   ```
   Lalu daftar akun baru dan cek tabel `profiles`, `player_wallets`, `player_stats` terisi otomatis.
4. Jalankan server development:
   ```bash
   npm run dev
   ```

## Deploy ke Vercel
1. Upload isi repository ini ke GitHub.
2. Import repository di Vercel.
3. Tambahkan environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Klik **Deploy**.

## Cloud save

- Game bisa dimainkan **tanpa login** (mode tamu, progres di perangkat).
- Setelah login, progres otomatis disimpan ke tabel `game_saves` (slot `autosave`) tiap 10 detik dan saat tab ditutup/disembunyikan.
- Login di perangkat lain: jika perangkat baru, save cloud dimuat otomatis; jika kedua sisi sudah dimainkan dan berbeda, muncul dialog untuk memilih.
- API: `GET/PUT /api/save` (butuh login, memakai RLS "Own saves", tanpa service key). Isi save divalidasi di `src/lib/saveSchema.ts`.
- Syarat database: jalankan `001`, `seed.sql`, `002`, `seed.sql` (lihat bagian Supabase). Trigger di 002 membuat profil otomatis; tanpa profil, simpan akan gagal dengan pesan jelas.
- Catatan: ini game single-player, jadi isi save bisa diubah pemain sendiri. Jangan dipakai untuk leaderboard yang harus adil.

## Keseimbangan game

Semua angka ritme dan ekonomi ada di `src/lib/gameData.ts`:

- `GAME_BALANCE`: durasi fase waktu, kecepatan kesabaran pelanggan turun, frekuensi pelanggan datang, anggaran pelanggan, syarat omzet pasif.
- `EMPLOYEE_ROLES_CATALOG`, `BRANCHES_CATALOG`: biaya, gaji, sewa, dan omzet pasif.
- `UPGRADE_EFFECTS` (di bawah file): efek nyata tiap upgrade.

Omzet pasif karyawan/cabang cair penuh hanya jika pemain melayani minimal `PASSIVE_ACTIVITY_TARGET` pelanggan pada hari itu; di bawahnya proporsional.

## Model 3D (GLB) untuk interior toko

Taruh file GLB di `public/models/props/` dengan nama sesuai slot (mis. `sofa.glb`), lalu push.
Daftar slot, ukuran target, dan cara pakai ada di `public/models/props/README.md`.
Jika file tidak ada atau rusak, game otomatis memakai versi bawaan.

## Struktur kode game

- `src/app/game/page.tsx`: halaman utama (tab Studio 3D, jam, antrean, minigame).
- `src/components/game/tabs/`: tab Misi, Upgrade, Karyawan, Cabang, Karier, Bisnis & Kas (masing-masing membaca store sendiri).
- `src/lib/gameRules.ts`: aturan murni (XP/level, tip, reputasi, net pasif, laporan) untuk dites.
- `src/lib/gameData.ts`: katalog dan angka keseimbangan.
- `src/store/useGameStore.ts`: state game + migrasi save.
- `src/lib/cloudSave.ts`, `src/app/api/save/route.ts`, `src/lib/saveSchema.ts`: cloud save.

## Cek kualitas

```bash
npm run check      # typecheck + lint + tes
npm test           # hanya tes (vitest)
```

Tes ada di folder `tests/`: aturan game murni (`src/lib/gameRules.ts`), logika store (jam, kesabaran, misi, migrasi save), dan kesesuaian katalog client dengan `supabase/seed.sql`.
