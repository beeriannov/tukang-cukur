'use client';

import { UPGRADES_CATALOG } from '@/lib/gameData';
import { useGameStore } from '@/store/useGameStore';

export default function UpgradesTab({ onFeedback }: { onFeedback: (message: string) => void }) {
  const installedUpgrades = useGameStore((s) => s.installedUpgrades);
  const level = useGameStore((s) => s.level);
  const balance = useGameStore((s) => s.balance);
  const buyUpgrade = useGameStore((s) => s.buyUpgrade);
  const setLastFeedback = onFeedback;

  return (
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {UPGRADES_CATALOG.map((item) => {
          const owned = installedUpgrades.includes(item.slug);
          const locked = level < item.requiredLevel;
          return (
            <div
              key={item.slug}
              className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-base">{item.name}</h3>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-semibold">
                    Lv.{item.requiredLevel}+
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">{item.description}</p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="font-bold text-sm text-emerald-400">
                  Rp{item.cost.toLocaleString('id-ID')}
                </span>
                <button
                  disabled={owned || locked || balance < item.cost}
                  onClick={() => {
                    const res = buyUpgrade(item.slug);
                    setLastFeedback(res.message);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                    owned
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:opacity-40'
                  }`}
                >
                  {owned ? 'Terpasang' : locked ? `Butuh Lv.${item.requiredLevel}` : 'Beli & Pasang'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
  );
}
