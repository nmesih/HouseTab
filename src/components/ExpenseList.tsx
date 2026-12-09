"use client";

import React, { useMemo, useState } from "react";
import { formatCurrency, formatRelativeDate } from "@/lib/utils";
import { getCategoryInfo } from "@/lib/categories";
import { PARTNERS, personColor } from "@/lib/partners";
import type { ExpenseItem } from "@/lib/types";
import { Card, CardTitle } from "./ui";

interface ExpenseListProps {
  expenses: ExpenseItem[];
  title?: string;
  aside?: React.ReactNode;
  onSelect: (expense: ExpenseItem) => void;
  showFilters?: boolean;
  pageSize?: number;
}

const ALL = "";

export function ExpenseList({
  expenses,
  title = "Son harcamalar",
  aside,
  onSelect,
  showFilters = false,
  pageSize = 30,
}: ExpenseListProps) {
  const [category, setCategory] = useState(ALL);
  const [person, setPerson] = useState(ALL);
  const [visible, setVisible] = useState(pageSize);

  const categories = useMemo(
    () => Array.from(new Set(expenses.map((e) => e.category))).sort((a, b) => a.localeCompare(b, "tr")),
    [expenses]
  );

  const filtered = expenses.filter(
    (e) => (category === ALL || e.category === category) && (person === ALL || e.userName === person)
  );
  
  const selectClass =
    "rounded-lg border border-line bg-surface px-2 py-1 text-xs text-ink outline-none focus:border-accent";

  return (
    <Card className="print-flow !px-0 sm:!px-0">
      <div className="px-4 sm:px-5">
        <CardTitle aside={aside}>{title}</CardTitle>
        {showFilters && expenses.length > 0 && (
          <div className="no-print -mt-1 mb-2 flex flex-wrap gap-2">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={selectClass} aria-label="Kategori filtresi">
              <option value={ALL}>Tüm kategoriler</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select value={person} onChange={(e) => setPerson(e.target.value)} className={selectClass} aria-label="Kişi filtresi">
              <option value={ALL}>İkimiz</option>
              {PARTNERS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            {(category || person) && (
              <span className="num self-center text-xs text-muted">
                {filtered.length} kayıt · {formatCurrency(filtered.reduce((s, e) => s + e.amount, 0))}
              </span>
            )}
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-faint">Harcama yok.</p>
      ) : (
        <ul>
          {filtered.map((e, index) => {
            const cat = getCategoryInfo(e.category);
            return (
              <li key={e.id} className={index >= visible ? "hidden print:block" : undefined}>
                <button
                  onClick={() => onSelect(e)}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-surface-2 active:bg-surface-2 sm:px-5"
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base"
                    style={{ background: `color-mix(in srgb, ${cat.color} 16%, transparent)` }}
                    aria-hidden="true"
                  >
                    {cat.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px]">{e.description || e.category}</span>
                    <span className="flex items-center gap-1.5 text-xs text-muted">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: personColor(e.userName) }} />
                      <span className="truncate">
                        {e.userName} · {e.description ? `${e.category} · ` : ""}
                        {formatRelativeDate(e.date)}
                      </span>
                    </span>
                  </span>
                  <span className="num shrink-0 text-[15px] font-medium">{formatCurrency(e.amount)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {filtered.length > visible && (
        <div className="no-print px-4 pt-2 sm:px-5">
          <button
            onClick={() => setVisible((v) => v + pageSize)}
            className="w-full rounded-xl py-2 text-sm text-accent hover:bg-surface-2"
          >
            Daha fazla göster ({filtered.length - visible})
          </button>
        </div>
      )}
    </Card>
  );
}
