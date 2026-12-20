'use client';

import { BRANCHES_CATALOG } from '@/lib/gameData';
import { useGameStore } from '@/store/useGameStore';

export default function BranchesTab({ onFeedback }: { onFeedback: (message: string) => void }) {
  const ownedBranches = useGameStore((s) => s.ownedBranches);
  const level = useGameStore((s) => s.level);
  const balance = useGameStore((s) => s.balance);
  const openBranch = useGameStore((s) => s.openBranch);
  const setLastFeedback = onFeedback;

  return (
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {BRANCHES_CATALOG.map((branch) => {
          const owned = ownedBranches.includes(branch.id);
          const locked = level < branch.requiredLevel;
          const netPerDay = branch.dailyRevenueBase - branch.rentPerDay;
          return (
            <div key={branch.id} className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-amber-300 font-semibold">{branch.city}</p>
                    <h3 className="font-bold text-base">{branch.name}</h3>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
                    Lv.{branch.requiredLevel}+
                  </span>
                </div>
                <div className="mt-2 space-y-1 text-xs text-slate-400">
                  <p>Persaingan: <strong className="text-slate-200">{branch.competitionLevel}</strong> · Daya beli: <strong className="text-slate-200">{branch.buyingPower}</strong></p>
                  <p>Sewa: Rp{branch.rentPerDay.toLocaleString('id-ID')}/hari</p>
                  {branch.dailyRevenueBase > 0 && (
                    <p className="text-emerald-400">Est. Profit Bersih: +Rp{netPerDay.toLocaleString('id-ID')}/hari</p>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="font-bold text-sm text-white">
                  {branch.openCost === 0 ? 'Cabang Utama' : `Rp${branch.openCost.toLocaleString('id-ID')}`}
                </span>
                <button
                  disabled={owned || locked || balance < branch.openCost}
                  onClick={() => setLastFeedback(openBranch(branch.id).message)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                    owned
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:opacity-40'
                  }`}
                >
                  {owned ? 'Beroperasi' : locked ? `Butuh Lv.${branch.requiredLevel}` : 'Buka Cabang'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
  );
}
