"use client";

import { useState } from "react";
import { BalanceCard } from "@/components/BalanceCard";
import { CategoryBars } from "@/components/CategoryBars";
import { ExpenseList } from "@/components/ExpenseList";
import { YearlyChart } from "@/components/charts/Charts";
import { HeroSkeleton, LoadError, useExpenseSheet } from "@/components/PeriodView";
import { Hero } from "@/components/ui";
import { formatCurrency } from "@/lib/utils";
import { istanbulParts } from "@/lib/time";
import { PARTNER_1, PARTNER_2 } from "@/lib/partners";
import { usePeriodData } from "@/lib/useExpenses";

export default function YearlyPage() {
  const [year, setYear] = useState(istanbulParts().year);
  const { summary, expenses, loading, error, reload } = usePeriodData(`year=${year}`, `year=${year}`);
  const { sheet, openEdit } = useExpenseSheet(reload);

  const years = summary?.availableYears ?? [year];

  return (
    <div className="space-y-4">
      {years.length > 1 && (
        <div className="-mt-1 mb-1 flex gap-1">
          {years.map((y) => (
            <button
              key={y}
              onClick={() => setYear(y)}
              className={`num rounded-lg px-3 py-1.5 text-sm ${
                y === year ? "bg-surface-2 font-medium" : "text-muted hover:text-ink"
              }`}
            >
              {y}
            </button>
          ))}
        </div>
      )}

      {error && <LoadError onRetry={reload} />}

      {loading ? (
        <HeroSkeleton />
      ) : (
        <Hero
          label={`${year} toplamı`}
          amount={formatCurrency(summary?.totalAmount ?? 0)}
          detail={
            summary && summary.totalCount > 0
              ? `${summary.totalCount} harcama · ayda ortalama ${formatCurrency(summary.averageMonthly)} (${summary.monthsCounted} ay)`
              : "Bu yılda harcama yok"
          }
        />
      )}

      {summary && !loading && (
        <>
          {summary.totalCount > 0 && <YearlyChart data={summary.timeSeries} p1={PARTNER_1} p2={PARTNER_2} />}
          <BalanceCard settlement={summary.settlement} />
          <CategoryBars data={summary.categoryBreakdown} />
          <ExpenseList expenses={expenses} title="Harcamalar" showFilters onSelect={openEdit} />
        </>
      )}

      {sheet}
    </div>
  );
}
