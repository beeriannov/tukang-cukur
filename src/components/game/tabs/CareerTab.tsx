'use client';

import { RotateCcw, Trophy } from 'lucide-react';
import { SKILL_TREE_CATALOG } from '@/lib/gameData';
import { calcAvailableSkillPoints, calcAvgRating } from '@/lib/gameRules';
import { useGameStore } from '@/store/useGameStore';
import { CAREER_TITLES } from '@/types/game';

export default function CareerTab({ onFeedback }: { onFeedback: (message: string) => void }) {
  const characterName = useGameStore((s) => s.characterName);
  const level = useGameStore((s) => s.level);
  const customersServed = useGameStore((s) => s.customersServed);
  const ownedBranches = useGameStore((s) => s.ownedBranches);
  const achievements = useGameStore((s) => s.achievements);
  const unlockedSkills = useGameStore((s) => s.unlockedSkills);
  const reviews = useGameStore((s) => s.reviews);
  const resetLocalProgress = useGameStore((s) => s.resetLocalProgress);
  const unlockSkill = useGameStore((s) => s.unlockSkill);
  const setLastFeedback = onFeedback;
  const safeSkills = unlockedSkills ?? [];
  const careerTitle = CAREER_TITLES[level] ?? 'Beginner Barber';
  const availableSkillPoints = calcAvailableSkillPoints(level, unlockedSkills);
  const avgRating = calcAvgRating(reviews);

  return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-400">Posisi Saat Ini ({characterName})</p>
            <h3 className="text-xl font-black text-amber-400">Lv.{level} · {careerTitle}</h3>
            <p className="text-xs text-slate-400 mt-1">
              Total pelanggan: {customersServed} · Rating rata-rata: {avgRating}★ · Cabang: {ownedBranches.length}
            </p>
          </div>
          <button
            onClick={resetLocalProgress}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold"
          >
            <RotateCcw size={14} /> Reset Progres Lokal
          </button>
        </div>

        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-base text-sky-300">Skill Tree Barber</h3>
              <p className="text-xs text-slate-400">Dapat 1 Skill Point setiap naik level. Bonus langsung aktif di gameplay!</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold">
              Skill Point Tersedia: {availableSkillPoints}
            </span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {SKILL_TREE_CATALOG.map((sk) => {
              const unlocked = safeSkills.includes(sk.id);
              const lockedLvl = level < sk.requiredLevel;
              const canBuy = !unlocked && !lockedLvl && availableSkillPoints >= sk.costPoints;
              return (
                <div
                  key={sk.id}
                  className={`rounded-xl border p-3 flex flex-col justify-between gap-2 ${
                    unlocked
                      ? 'bg-sky-500/10 border-sky-400/40'
                      : 'bg-slate-950 border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-semibold">
                        {sk.branch} · Lv.{sk.requiredLevel}+
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold">
                        {sk.costPoints} SP
                      </span>
                    </div>
                    <h4 className="font-bold text-sm mt-1.5">{sk.name}</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">{sk.description}</p>
                  </div>
                  <button
                    disabled={!canBuy}
                    onClick={() => setLastFeedback(unlockSkill(sk.id).message)}
                    className={`w-full py-1.5 rounded-lg text-xs font-bold ${
                      unlocked
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : canBuy
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {unlocked ? 'Aktif' : lockedLvl ? `Butuh Lv.${sk.requiredLevel}` : `Buka (${sk.costPoints} SP)`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {achievements.map((a) => (
            <div
              key={a.id}
              className={`rounded-2xl border p-4 ${
                a.unlocked
                  ? 'bg-emerald-500/10 border-emerald-500/40'
                  : 'bg-slate-900 border-slate-800 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm">{a.title}</h4>
                <Trophy size={16} className={a.unlocked ? 'text-amber-400' : 'text-slate-600'} />
              </div>
              <p className="text-xs text-slate-400 mt-1">{a.description}</p>
              <p className="text-xs font-semibold text-emerald-400 mt-2">
                Reward: Rp{a.rewardCash.toLocaleString('id-ID')} {a.unlocked ? '· Terbuka!' : ''}
              </p>
            </div>
          ))}
        </div>
      </div>
  );
}
