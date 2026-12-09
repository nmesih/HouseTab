"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Printer } from "lucide-react";
import { AnalysisCard } from "@/components/AnalysisCard";
import { BalanceCard } from "@/components/BalanceCard";
import { CategoryBars } from "@/components/CategoryBars";
import { ExpenseList } from "@/components/ExpenseList";
import { DailyChart } from "@/components/charts/Charts";
import { AddButton, HeroSkeleton, LoadError, useExpenseSheet } from "@/components/PeriodView";
import { Hero } from "@/components/ui";
import { formatCurrency } from "@/lib/utils";
import { TIME_ZONE, istanbulParts } from "@/lib/time";
import { usePeriodData } from "@/lib/useExpenses";

export default function MonthlyPage() {
  const now = istanbulParts();
  const [ym, setYm] = useState({ y: now.year, m: now.month });
  const monthStr = `${ym.y}-${String(ym.m).padStart(2, "0")}`;
  const isCurrent = ym.y === now.year && ym.m === now.month;

  const { summary, expenses, loading, error, reload } = usePeriodData(`month=${monthStr}`, `month=${monthStr}`);
  const { sheet, openNew, openEdit } = useExpenseSheet(reload);

  const shift = (delta: number) =>
    setYm(({ y, m }) => {
      const idx = y * 12 + (m - 1) + delta;
      return { y: Math.floor(idx / 12), m: (idx % 12) + 1 };
    });

  const label = new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric" }).format(
    new Date(ym.y, ym.m - 1, 15)
  );

  const detail =
    summary && summary.totalCount > 0
      ? `${summary.totalCount} harcama · günde ortalama ${formatCurrency(summary.averageDaily)}${
          isCurrent ? ` (${summary.daysCounted} gün)` : ""
        }`
      : "Bu ayda harcama yok";

  return (
    <div className="space-y-4">
      {/* Yalnızca yazdırmada görünen başlık */}
      <div className="print-only mb-2 border-b border-line pb-3">
        <div className="text-lg font-semibold">EvdekiHesap · {label} raporu</div>
        <div className="text-xs text-muted">
          Oluşturulma: {new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeZone: TIME_ZONE }).format(new Date())}
        </div>
      </div>

      <div className="no-print -mt-1 mb-1 flex items-center gap-1">
        <button onClick={() => shift(-1)} aria-label="Önceki ay" className="-ml-2 rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-ink">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <span className="min-w-[8.5rem] text-center text-sm font-medium capitalize">{label}</span>
        <button
          onClick={() => shift(1)}
          disabled={isCurrent}
          aria-label="Sonraki ay"
          className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
        {!isCurrent && (
          <button onClick={() => setYm({ y: now.year, m: now.month })} className="ml-1 text-xs text-accent">
            Bu aya dön
          </button>
        )}
        <button
          onClick={() => window.print()}
          aria-label="Yazdır veya PDF olarak kaydet"
          title="Yazdır / PDF"
          className="ml-auto flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-muted hover:bg-surface-2 hover:text-ink"
        >
          <Printer className="h-4 w-4" />
          <span className="hidden sm:inline">PDF</span>
        </button>
      </div>

      {error && <LoadError onRetry={reload} />}

      {loading ? (
        <HeroSkeleton />
      ) : (
        <Hero label="Toplam" amount={formatCurrency(summary?.totalAmount ?? 0)} detail={detail} right={<AddButton onClick={openNew} />} />
      )}

      {summary && !loading && (
        <>
          <AnalysisCard month={monthStr} refreshKey={summary.totalAmount} />
          <BalanceCard settlement={summary.settlement} />
          <CategoryBars data={summary.categoryBreakdown} />
          {summary.totalCount > 0 && <DailyChart data={summary.timeSeries} />}
          <ExpenseList expenses={expenses} title="Harcamalar" showFilters onSelect={openEdit} />
        </>
      )}

      {sheet}
    </div>
  );
}
