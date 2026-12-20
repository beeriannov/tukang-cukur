'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Cloud, LogOut, User } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import {
  applyCloudSnapshot,
  CloudSave,
  CloudSaveError,
  decideSync,
  fetchCloudSave,
  furtherProgress,
  getLocalSnapshot,
  pushCloudSave,
  SnapshotSummary,
  summarizeSnapshot,
} from '@/lib/cloudSave';

type Status = 'loading' | 'guest' | 'syncing' | 'synced' | 'conflict';

interface Conflict {
  local: SnapshotSummary;
  cloud: SnapshotSummary;
  cloudSavedAt: string;
}

const AUTOSAVE_MS = 10_000;
const KEEPALIVE_MAX_CHARS = 60_000; // batas body fetch keepalive ~64KB

const rupiah = (n: number) => `Rp${Math.round(n).toLocaleString('id-ID')}`;
const timeLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

export default function CloudSaveBar() {
  const configured = !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const [status, setStatus] = useState<Status>('loading');
  const [email, setEmail] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<Conflict | null>(null);

  const readyRef = useRef(false);
  const busyRef = useRef(false);
  const lastPushedRef = useRef('');
  const pendingCloudRef = useRef<CloudSave | null>(null);
  const syncedUserRef = useRef<string | null>(null);

  const handleError = useCallback((e: unknown) => {
    if (e instanceof CloudSaveError && e.status === 401) {
      readyRef.current = false;
      setStatus('guest');
      setEmail(null);
      setError(null);
      return;
    }
    setError(e instanceof Error ? e.message : 'Gagal menyimpan ke cloud');
  }, []);

  const pushNow = useCallback(
    async (force = false, keepalive = false) => {
      if (!readyRef.current || busyRef.current) return;
      const snap = getLocalSnapshot();
      const json = JSON.stringify(snap.state);
      if (!force && json === lastPushedRef.current) return;
      if (keepalive && json.length > KEEPALIVE_MAX_CHARS) return;
      busyRef.current = true;
      try {
        const at = await pushCloudSave(snap, keepalive);
        lastPushedRef.current = json;
        setSavedAt(at);
        setError(null);
      } catch (e) {
        if (!keepalive) handleError(e);
      } finally {
        busyRef.current = false;
      }
    },
    [handleError]
  );

  const markSynced = useCallback((at: string | null) => {
    lastPushedRef.current = JSON.stringify(getLocalSnapshot().state);
    readyRef.current = true;
    if (at) setSavedAt(at);
    setError(null);
    setStatus('synced');
  }, []);

  const runInitialSync = useCallback(async () => {
    setStatus('syncing');
    try {
      const cloud = await fetchCloudSave();
      const local = getLocalSnapshot();
      const decision = decideSync(local, cloud);
      if (decision === 'upload') {
        const at = await pushCloudSave(local);
        markSynced(at);
      } else if (decision === 'download' && cloud) {
        applyCloudSnapshot(cloud);
        markSynced(cloud.savedAt);
      } else if (decision === 'ask' && cloud) {
        pendingCloudRef.current = cloud;
        setConflict({
          local: summarizeSnapshot(local.state),
          cloud: summarizeSnapshot(cloud.state),
          cloudSavedAt: cloud.savedAt,
        });
        setStatus('conflict');
      } else {
        markSynced(cloud?.savedAt ?? null);
      }
    } catch (e) {
      setStatus('synced');
      handleError(e);
    }
  }, [handleError, markSynced]);

  // Deteksi sesi login
  useEffect(() => {
    if (!configured) return;
    const supabase = createClient();
    let cancelled = false;

    const onUser = (user: { id: string; email?: string | null } | null) => {
      if (cancelled) return;
      if (!user) {
        readyRef.current = false;
        syncedUserRef.current = null;
        setEmail(null);
        setStatus('guest');
        return;
      }
      setEmail(user.email ?? 'Akun');
      if (syncedUserRef.current === user.id) return;
      syncedUserRef.current = user.id;
      void runInitialSync();
    };

    supabase.auth.getUser().then(({ data }) => onUser(data.user ?? null)).catch(() => onUser(null));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') onUser(null);
      else if (event === 'SIGNED_IN' && session?.user) onUser(session.user);
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [configured, runInitialSync]);

  // Autosave berkala + saat tab disembunyikan/ditutup
  useEffect(() => {
    if (!configured) return;
    const id = setInterval(() => void pushNow(), AUTOSAVE_MS);
    const onHide = () => {
      if (document.hidden) void pushNow(false, true);
    };
    const onPageHide = () => void pushNow(false, true);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [configured, pushNow]);

  const chooseCloud = () => {
    const cloud = pendingCloudRef.current;
    if (!cloud) return;
    applyCloudSnapshot(cloud);
    pendingCloudRef.current = null;
    setConflict(null);
    markSynced(cloud.savedAt);
  };

  const chooseLocal = async () => {
    pendingCloudRef.current = null;
    setConflict(null);
    readyRef.current = true;
    setStatus('synced');
    await pushNow(true);
  };

  const logout = async () => {
    readyRef.current = false;
    syncedUserRef.current = null;
    try {
      await createClient().auth.signOut();
    } finally {
      setEmail(null);
      setSavedAt(null);
      setStatus('guest');
    }
  };

  if (!configured || status === 'loading') return null;

  const recommend = conflict ? furtherProgress(conflict.local, conflict.cloud) : 'same';

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-[11px] text-slate-300">
        {email ? (
          <>
            <span className="flex items-center gap-1.5 font-semibold text-slate-100">
              <Cloud size={13} className="text-sky-300" /> {email}
            </span>
            <span className={error ? 'text-rose-300' : 'text-emerald-300'}>
              {error
                ? error
                : status === 'syncing'
                ? 'Menyinkronkan…'
                : savedAt
                ? `Tersimpan di cloud ${timeLabel(savedAt)}`
                : 'Siap disimpan'}
            </span>
            <span className="ml-auto flex items-center gap-2">
              <button
                onClick={() => void pushNow(true)}
                disabled={status !== 'synced'}
                className="rounded-lg bg-slate-800 px-2 py-1 font-semibold hover:bg-slate-700 disabled:opacity-40"
              >
                Simpan sekarang
              </button>
              <button
                onClick={() => void logout()}
                className="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 font-semibold hover:bg-slate-700"
              >
                <LogOut size={12} /> Keluar
              </button>
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1.5">
              <User size={13} className="text-slate-400" /> Mode tamu: progres hanya tersimpan di perangkat ini.
            </span>
            <Link
              href="/login"
              className="ml-auto rounded-lg bg-amber-500 px-2.5 py-1 font-bold text-slate-950 hover:bg-amber-400"
            >
              Masuk & simpan ke cloud
            </Link>
          </>
        )}
      </div>

      {conflict && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-slate-700 bg-slate-900 p-5">
            <div>
              <h3 className="text-base font-bold text-white">Dua save berbeda ditemukan</h3>
              <p className="mt-1 text-xs text-slate-400">
                Progres di perangkat ini berbeda dengan save di cloud. Pilih yang mau dipakai. Yang tidak dipilih akan
                tertimpa.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              {(
                [
                  { key: 'local', title: 'Perangkat ini', s: conflict.local, rec: recommend === 'a' },
                  { key: 'cloud', title: `Cloud (${timeLabel(conflict.cloudSavedAt)})`, s: conflict.cloud, rec: recommend === 'b' },
                ] as const
              ).map((c) => (
                <div key={c.key} className="space-y-1 rounded-xl border border-slate-700 bg-slate-800/60 p-3">
                  <p className="font-bold text-amber-300">{c.title}</p>
                  <p>Level {c.s.level}</p>
                  <p>{rupiah(c.s.balance)}</p>
                  <p>Hari {c.s.day}</p>
                  <p>{c.s.customers} pelanggan</p>
                  {c.rec && <p className="font-semibold text-emerald-300">Progres lebih jauh</p>}
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={chooseCloud}
                className="flex-1 rounded-xl bg-sky-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
              >
                Pakai Cloud
              </button>
              <button
                onClick={() => void chooseLocal()}
                className="flex-1 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                Pakai Perangkat Ini
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
