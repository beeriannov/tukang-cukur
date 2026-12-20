'use client';

import { Gift, Users } from 'lucide-react';
import { EMPLOYEE_ROLES_CATALOG, GAME_BALANCE } from '@/lib/gameData';
import { calcPassiveDailyNet } from '@/lib/gameRules';
import { useGameStore } from '@/store/useGameStore';

export default function EmployeesTab({ onFeedback }: { onFeedback: (message: string) => void }) {
  const employees = useGameStore((s) => s.employees);
  const level = useGameStore((s) => s.level);
  const balance = useGameStore((s) => s.balance);
  const ownedBranches = useGameStore((s) => s.ownedBranches);
  const utilityBillPerDay = useGameStore((s) => s.utilityBillPerDay);
  const hireEmployee = useGameStore((s) => s.hireEmployee);
  const trainEmployee = useGameStore((s) => s.trainEmployee);
  const giveBonusEmployee = useGameStore((s) => s.giveBonusEmployee);
  const fireEmployee = useGameStore((s) => s.fireEmployee);
  const setLastFeedback = onFeedback;
  const passiveDailyNet = calcPassiveDailyNet(employees, ownedBranches, utilityBillPerDay);

  return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Users size={18} className="text-amber-400" /> Tim Saat Ini ({employees.length}/6)
            </h3>
            <span className="text-xs text-emerald-400 font-semibold">
              Net Pasif/Hari maks. (butuh ≥{GAME_BALANCE.PASSIVE_ACTIVITY_TARGET} pelanggan/hari; termasuk Listrik/Air): {passiveDailyNet >= 0 ? '+' : ''}Rp{passiveDailyNet.toLocaleString('id-ID')}
            </span>
          </div>
          {employees.length === 0 ? (
            <p className="text-sm text-slate-400">Belum ada karyawan. Rekrut di bawah untuk menambah omzet harian otomatis!</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {employees.map((emp) => (
                <div key={emp.id} className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-sm">{emp.name}</p>
                      <p className="text-xs text-amber-300">{emp.roleLabel} · Skill {emp.skill} · Speed {emp.speed}</p>
                    </div>
                    <span className="text-xs text-emerald-400 font-semibold">
                      +Rp{emp.passiveIncomePerDay.toLocaleString('id-ID')}/hr
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Gaji: Rp{emp.salaryPerDay.toLocaleString('id-ID')}/hr · Kepuasan: {emp.satisfaction}%
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setLastFeedback(trainEmployee(emp.id).message)}
                      className="flex-1 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-xs font-semibold"
                    >
                      Training (350rb)
                    </button>
                    <button
                      onClick={() => setLastFeedback(giveBonusEmployee(emp.id).message)}
                      className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold"
                    >
                      <Gift size={12} /> Bonus
                    </button>
                    <button
                      onClick={() => fireEmployee(emp.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold"
                    >
                      PHK
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <h3 className="font-bold text-sm text-slate-300">Lowongan & Rekrutmen</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {EMPLOYEE_ROLES_CATALOG.map((cand) => {
            const locked = level < cand.requiredLevel;
            return (
              <div key={cand.role} className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between">
                    <h4 className="font-bold text-base">{cand.roleLabel}</h4>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-semibold">
                      Lv.{cand.requiredLevel}+
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{cand.description}</p>
                  <p className="text-xs text-emerald-400 mt-2">
                    Est. Omzet: +Rp{cand.passiveIncomePerDay.toLocaleString('id-ID')}/hari
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Gaji: Rp{cand.salaryPerDay.toLocaleString('id-ID')}/hari
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                  <span className="font-bold text-xs text-white">
                    Biaya: Rp{cand.hiringFee.toLocaleString('id-ID')}
                  </span>
                  <button
                    disabled={locked || balance < cand.hiringFee}
                    onClick={() => setLastFeedback(hireEmployee(cand.role).message)}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-bold"
                  >
                    {locked ? `Lv.${cand.requiredLevel}` : 'Rekrut'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
  );
}
