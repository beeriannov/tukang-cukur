# TUKANG CUKUR — Indonesian Barber Shop Life & Business Simulator

Phase 1 Foundation: Next.js 14 (App Router), TypeScript, Tailwind CSS, React Three Fiber, Zustand, dan Supabase PostgreSQL (RLS + Server-Side RPC).

## Cara Menjalankan Lokal
1. Install dependencies:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env.local` dan isi credentials Supabase.
3. Jalankan SQL migration di Supabase SQL Editor:
   - `supabase/migrations/001_init_schema.sql`
   - `supabase/seed.sql`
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
