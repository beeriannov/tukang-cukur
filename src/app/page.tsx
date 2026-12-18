import Link from 'next/link';
import { Scissors } from 'lucide-react';

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 px-6 text-center">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-500/15 border border-amber-500/40">
        <Scissors className="h-10 w-10 text-amber-400" />
      </div>
      <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white mb-4">
        TUKANG CUKUR
      </h1>
      <p className="max-w-lg text-slate-300 mb-8 text-base sm:text-lg">
        Indonesian Barber Shop Life &amp; Business Simulator. Mulai dari satu kursi dengan modal Rp5 juta, hingga membangun kerajaan barbershop di seluruh Indonesia.
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        <Link
          href="/game"
          className="px-8 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-lg transition"
        >
          MAIN SEKARANG
        </Link>
        <Link
          href="/login"
          className="px-8 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-lg border border-slate-700 transition"
        >
          LOGIN AKUN
        </Link>
      </div>
    </main>
  );
}
