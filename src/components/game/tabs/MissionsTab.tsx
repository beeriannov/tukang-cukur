'use client';

import { CheckCircle2 } from 'lucide-react';
import { useGameStore } from '@/store/useGameStore';

export default function MissionsTab() {
  const missions = useGameStore((s) => s.missions);
  const claimMission = useGameStore((s) => s.claimMission);

  return (
      <div className="grid gap-3">
        {missions.map((m) => {
          const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
          const canClaim = !m.claimed && m.progress >= m.target;
          return (
            <div
              key={m.id}
              className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex-1 min-w-[220px]">
                <h3 className="font-bold text-sm sm:text-base flex items-center gap-2">
                  {m.claimed && <CheckCircle2 className="text-emerald-400" size={16} />}
                  {m.title}
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${m.scope === 'weekly' ? 'bg-purple-500/20 text-purple-300' : m.scope === 'milestone' ? 'bg-amber-500/20 text-amber-300' : 'bg-sky-500/20 text-sky-300'}`}>{m.scope === 'weekly' ? 'Mingguan' : m.scope === 'milestone' ? 'Pencapaian' : 'Harian'}</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Reward: Rp{m.rewardCash.toLocaleString('id-ID')} + {m.rewardXp} XP
                </p>
                <div className="h-2 w-full bg-slate-800 rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-amber-400 transition-all" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  {m.progress.toLocaleString('id-ID')} / {m.target.toLocaleString('id-ID')} ({pct}%)
                </p>
              </div>
              <button
                onClick={() => claimMission(m.id)}
                disabled={!canClaim}
                className={`px-4 py-2 rounded-xl text-sm font-bold ${
                  m.claimed
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : canClaim
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                {m.claimed ? 'Diklaim' : canClaim ? 'Klaim Reward' : 'Belum Selesai'}
              </button>
            </div>
          );
        })}
      </div>
  );
}
