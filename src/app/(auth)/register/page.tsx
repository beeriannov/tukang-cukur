'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    const supabase = createClient();
    const { error } = await supabase.auth.signUp({ email, password });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setMessage('Registrasi berhasil! Cek email untuk konfirmasi akun.');
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-950 px-4">
      <form onSubmit={handleRegister} className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4">
        <h1 className="text-2xl font-bold text-white">Daftar Akun Baru</h1>
        {error && <p className="text-sm text-rose-400">{error}</p>}
        {message && <p className="text-sm text-emerald-400">{message}</p>}
        <input
          type="email"
          placeholder="Email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-white"
        />
        <input
          type="password"
          placeholder="Password (min. 6 karakter)"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-white"
        />
        <button
          disabled={loading}
          className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold disabled:opacity-50"
        >
          {loading ? 'Mendaftar...' : 'Daftar'}
        </button>
        <p className="text-sm text-slate-400 text-center">
          Sudah punya akun? <Link href="/login" className="text-amber-400 hover:underline">Login</Link>
        </p>
      </form>
    </main>
  );
}
