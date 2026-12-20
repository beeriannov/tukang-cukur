'use client';

import { MessageSquare, TrendingUp } from 'lucide-react';
import { calcAvgRating, calcUtilityTotal, summarizeReport, type ReportRange } from '@/lib/gameRules';
import { useGameStore } from '@/store/useGameStore';

interface FinanceTabProps {
  reportRange: ReportRange;
  setReportRange: (range: ReportRange) => void;
}

export default function FinanceTab({ reportRange, setReportRange }: FinanceTabProps) {
  const dailyHistory = useGameStore((s) => s.dailyHistory);
  const dailyRevenue = useGameStore((s) => s.dailyRevenue);
  const reviews = useGameStore((s) => s.reviews);
  const transactions = useGameStore((s) => s.transactions);
  const priceMultiplier = useGameStore((s) => s.priceMultiplier);
  const promoActive = useGameStore((s) => s.promoActive);
  const ownedBranches = useGameStore((s) => s.ownedBranches);
  const utilityBillPerDay = useGameStore((s) => s.utilityBillPerDay);
  const setPriceMultiplier = useGameStore((s) => s.setPriceMultiplier);
  const togglePromo = useGameStore((s) => s.togglePromo);
  const safeReviews = reviews ?? [];
  const safeHistory = dailyHistory ?? [];
  const safePriceMult = priceMultiplier ?? 1.0;
  const avgRating = calcAvgRating(reviews);
  const utilityTotal = calcUtilityTotal(utilityBillPerDay, ownedBranches.length);
  const { revenue: reportRev, expense: reportExp, net: reportNet, customers: reportCust } = summarizeReport(
    safeHistory,
    reportRange,
    dailyRevenue
  );
  const chartPoints = safeHistory.slice(-10);
  const maxChartVal = Math.max(100000, ...chartPoints.map((p) => p.revenue));

  return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-base flex items-center gap-2">
              <TrendingUp size={18} className="text-sky-400" /> Laporan Bisnis
            </h3>
            <div className="flex gap-1.5">
              {(['daily', 'weekly', 'monthly'] as ReportRange[]).map((r) => (
                <button
                  key={r}
                  onClick={() => setReportRange(r)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                    reportRange === r ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {r === 'daily' ? 'Harian' : r === 'weekly' ? 'Mingguan' : 'Bulanan'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
              <p className="text-[10px] text-slate-400">Pendapatan</p>
              <p className="font-bold text-sm text-emerald-400">Rp{reportRev.toLocaleString('id-ID')}</p>
            </div>
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
              <p className="text-[10px] text-slate-400">Pengeluaran</p>
              <p className="font-bold text-sm text-rose-400">Rp{reportExp.toLocaleString('id-ID')}</p>
            </div>
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
              <p className="text-[10px] text-slate-400">Laba Bersih</p>
              <p className={`font-bold text-sm ${reportNet >= 0 ? 'text-amber-300' : 'text-rose-400'}`}>
                {reportNet >= 0 ? '+' : ''}Rp{reportNet.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
              <p className="text-[10px] text-slate-400">Rating Toko / Pelanggan</p>
              <p className="font-bold text-sm text-sky-300">{avgRating}★ · {reportCust} org</p>
            </div>
          </div>

          {/* Simple SVG trend chart */}
          {chartPoints.length > 0 && (
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
              <p className="text-[11px] text-slate-400 mb-2">Grafik Pendapatan ({chartPoints.length} Hari Terakhir)</p>
              <div className="flex items-end gap-2 h-24">
                {chartPoints.map((pt) => {
                  const pct = Math.max(8, Math.round((pt.revenue / maxChartVal) * 100));
                  return (
                    <div key={pt.day} className="flex-1 flex flex-col items-center gap-1">
                      <div
                        className="w-full rounded-t bg-sky-400/80 hover:bg-amber-400 transition-all"
                        style={{ height: `${pct}%` }}
                        title={`Hari ${pt.day}: Rp${pt.revenue.toLocaleString('id-ID')}`}
                      />
                      <span className="text-[9px] text-slate-500">H{pt.day}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pricing & Promo Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-300">Tarif Layanan:</span>
              <button
                onClick={() => setPriceMultiplier(safePriceMult - 0.1)}
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold"
              >
                -10%
              </button>
              <span className="text-xs font-bold text-amber-300 w-12 text-center">
                {Math.round(safePriceMult * 100)}%
              </span>
              <button
                onClick={() => setPriceMultiplier(safePriceMult + 0.1)}
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold"
              >
                +10%
              </button>
            </div>
            <button
              onClick={togglePromo}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                promoActive
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              Promo Diskon 15%: {promoActive ? 'AKTIF' : 'OFF'}
            </button>
            <span className="text-[11px] text-slate-400">
              Tagihan Listrik/Air: Rp{utilityTotal.toLocaleString('id-ID')}/hari
            </span>
          </div>
        </div>

        {/* Customer Reviews */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
          <h3 className="font-bold mb-3 flex items-center gap-2">
            <MessageSquare size={17} className="text-amber-400" /> Ulasan Pelanggan ({safeReviews.length})
          </h3>
          {safeReviews.length === 0 ? (
            <p className="text-sm text-slate-400">Belum ada ulasan. Layani pelanggan untuk mulai membangun reputasi!</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-2.5">
              {safeReviews.slice(0, 8).map((rv) => (
                <div key={rv.id} className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs">{rv.customerName} ({rv.personalityLabel})</span>
                    <span className="text-xs text-amber-400">{'★'.repeat(rv.rating)}{'☆'.repeat(5 - rv.rating)}</span>
                  </div>
                  <p className="text-[11px] text-slate-300">&ldquo;{rv.comment}&rdquo;</p>
                  <p className="text-[10px] text-slate-500">{rv.serviceName} · {rv.timeLabel}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Transaction Ledger */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
          <h3 className="font-bold mb-3">Riwayat Kas Terbaru</h3>
          {transactions.length === 0 ? (
            <p className="text-sm text-slate-400">Belum ada transaksi tercatat. Layani pelanggan pertamamu!</p>
          ) : (
            <div className="space-y-2">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between py-2 border-b border-slate-800 last:border-0 text-sm"
                >
                  <div>
                    <p className="font-medium">{tx.description}</p>
                    <p className="text-[11px] text-slate-400">{tx.timeLabel} · {tx.category}</p>
                  </div>
                  <span
                    className={`font-bold ${
                      tx.txType === 'income' ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {tx.txType === 'income' ? '+' : '-'}Rp{tx.amount.toLocaleString('id-ID')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
  );
}
