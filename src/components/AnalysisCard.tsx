"use client";

import { useEffect, useState } from "react";
import { formatCurrency } from "@/lib/utils";
import { formatRelativeDate } from "@/lib/utils";
import type { Analysis, CategoryChange } from "@/lib/analysis";
import { Card, CardTitle, Skeleton } from "./ui";

function ChangeRow({ c }: { c: CategoryChange }) {
  const up = c.delta > 0;
  return (
    <li className="flex items-baseline justify-between gap-3 text-sm">
      <span className="truncate">
        <span className="mr-1.5">{c.emoji}</span>
        {c.name}
      </span>
      <span className={`num shrink-0 font-medium ${up ? "text-danger" : "text-accent"}`}>
        {up ? "+" : "−"}
        {formatCurrency(Math.abs(c.delta))}
      </span>
    </li>
  );
}

/** Ayın otomatik analizi: kıyas, kategori değişimi, en büyük harcamalar. */
export function AnalysisCard({ month, refreshKey }: { month: string; refreshKey: unknown }) {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    fetch(`/api/analysis?month=${month}`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        if (d.success) setAnalysis(d.analysis);
        else setFailed(true);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [month, refreshKey]);

  if (failed) return null;
  if (!analysis) {
    return (
      <Card>
        <CardTitle>Analiz</CardTitle>
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="mt-2 h-4 w-2/3" />
        <Skeleton className="mt-2 h-4 w-4/5" />
      </Card>
    );
  }
  if (!analysis.hasData) return null;

  return (
    <Card className="print-keep">
      <CardTitle aside={analysis.isCurrent ? `${analysis.daysCounted}. gün` : undefined}>Analiz</CardTitle>

      <ul className="space-y-2 text-[15px] leading-snug">
        {analysis.insights.map((text, i) => (
          <li key={i} className="flex gap-2.5">
            <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-faint" />
            <span>{text}</span>
          </li>
        ))}
      </ul>

      {(analysis.increases.length > 0 || analysis.decreases.length > 0) && (
        <div className="mt-5 grid gap-5 border-t border-line pt-4 sm:grid-cols-2">
          {analysis.increases.length > 0 && (
            <div>
              <h3 className="mb-2 text-xs font-medium text-muted">Artanlar</h3>
              <ul className="space-y-1.5">
                {analysis.increases.map((c) => (
                  <ChangeRow key={c.name} c={c} />
                ))}
              </ul>
            </div>
          )}
          {analysis.decreases.length > 0 && (
            <div>
              <h3 className="mb-2 text-xs font-medium text-muted">Azalanlar</h3>
              <ul className="space-y-1.5">
                {analysis.decreases.map((c) => (
                  <ChangeRow key={c.name} c={c} />
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {analysis.topExpenses.length > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <h3 className="mb-2 text-xs font-medium text-muted">En büyük harcamalar</h3>
          <ul className="space-y-1.5">
            {analysis.topExpenses.map((e) => (
              <li key={e.id} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">
                  <span className="mr-1.5">{e.emoji}</span>
                  {e.description || e.category}
                  <span className="ml-1.5 text-xs text-faint">
                    {e.userName} · {formatRelativeDate(e.date)}
                  </span>
                </span>
                <span className="num shrink-0 font-medium">{formatCurrency(e.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
