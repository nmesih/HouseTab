"use client";

import Link from "next/link";
import { BalanceCard } from "@/components/BalanceCard";
import { CategoryBars } from "@/components/CategoryBars";
import { ExpenseList } from "@/components/ExpenseList";
import { AddButton, HeroSkeleton, LoadError, useExpenseSheet } from "@/components/PeriodView";
import { Hero } from "@/components/ui";
import { formatCurrency } from "@/lib/utils";
import { TIME_ZONE, currentMonthStr } from "@/lib/time";
import { usePeriodData } from "@/lib/useExpenses";

export default function HomePage() {
  const month = currentMonthStr();
  const { summary, expenses, loading, error, reload } = usePeriodData(`month=${month}`, "limit=8");
  const { sheet, openNew, openEdit } = useExpenseSheet(reload);

  const monthName = new Intl.DateTimeFormat("tr-TR", { month: "long", timeZone: TIME_ZONE }).format(new Date());

  return (
    <div className="space-y-4">
      {error && <LoadError onRetry={reload} />}

      {loading && !summary ? (
        <HeroSkeleton />
      ) : (
        <Hero
          label={<span className="capitalize">{monthName}</span>}
          amount={formatCurrency(summary?.totalAmount ?? 0)}
          detail={
            summary && summary.totalCount > 0
              ? `${summary.totalCount} harcama · günde ortalama ${formatCurrency(summary.averageDaily)}`
              : "Bu ay henüz harcama yok"
          }
          right={<AddButton onClick={openNew} />}
        />
      )}

      {summary && <BalanceCard settlement={summary.settlement} />}
      {summary && <CategoryBars data={summary.categoryBreakdown} />}

      <ExpenseList
        expenses={expenses}
        onSelect={openEdit}
        aside={
          <Link href="/aylik" className="text-accent">
            Tümü
          </Link>
        }
      />

      {sheet}
    </div>
  );
}
