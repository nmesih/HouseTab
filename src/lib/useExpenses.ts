"use client";

import { useCallback, useEffect, useState } from "react";
import type { ExpenseItem, Summary } from "./types";

/** Özet + harcama listesini birlikte yükler; `reload` ile tazelenir. */
export function usePeriodData(summaryQuery: string, expensesQuery: string) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const reload = useCallback(async () => {
    try {
      const [s, e] = await Promise.all([
        fetch(`/api/summary?${summaryQuery}`).then((r) => r.json()),
        fetch(`/api/expenses?${expensesQuery}`).then((r) => r.json()),
      ]);
      if (s.success) setSummary(s);
      if (e.success) setExpenses(e.expenses);
      setError(!s.success || !e.success);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [summaryQuery, expensesQuery]);

  useEffect(() => {
    setLoading(true);
    reload();
  }, [reload]);

  return { summary, expenses, loading, error, reload };
}
