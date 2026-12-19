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
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only, jangan pakai prefix `NEXT_PUBLIC_`)
4. Klik **Deploy**.

## Keseimbangan game

Semua angka ritme dan ekonomi ada di `src/lib/gameData.ts`:

- `GAME_BALANCE`: durasi fase waktu, kecepatan kesabaran pelanggan turun, frekuensi pelanggan datang, anggaran pelanggan, syarat omzet pasif.
- `EMPLOYEE_ROLES_CATALOG`, `BRANCHES_CATALOG`: biaya, gaji, sewa, dan omzet pasif.
- `UPGRADE_EFFECTS` (di bawah file): efek nyata tiap upgrade.

Omzet pasif karyawan/cabang cair penuh hanya jika pemain melayani minimal `PASSIVE_ACTIVITY_TARGET` pelanggan pada hari itu; di bawahnya proporsional.
