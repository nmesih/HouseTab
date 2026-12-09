"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { ExpenseSheet } from "./ExpenseSheet";
import { Skeleton } from "./ui";
import type { ExpenseItem } from "@/lib/types";

/** "Ekle" butonu + düzenleme penceresi durumu. Sayfalar arasında ortak. */
export function useExpenseSheet(onSaved: () => void) {
  const [state, setState] = useState<{ open: boolean; expense: ExpenseItem | null }>({
    open: false,
    expense: null,
  });
  const sheet = (
    <ExpenseSheet
      open={state.open}
      expense={state.expense}
      onClose={() => setState({ open: false, expense: null })}
      onSaved={onSaved}
    />
  );
  return {
    sheet,
    openNew: () => setState({ open: true, expense: null }),
    openEdit: (expense: ExpenseItem) => setState({ open: true, expense }),
  };
}

export function AddButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="no-print flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-4 py-2.5 text-sm font-medium text-accent-ink shadow-sm transition-transform active:scale-95"
    >
      <Plus className="h-4 w-4" strokeWidth={2.5} />
      Ekle
    </button>
  );
}

export function HeroSkeleton() {
  return (
    <div className="mb-5">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-2 h-11 w-48" />
      <Skeleton className="mt-2 h-4 w-40" />
    </div>
  );
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mb-4 flex items-center justify-between rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
      Veriler yüklenemedi.
      <button onClick={onRetry} className="font-medium underline underline-offset-2">
        Tekrar dene
      </button>
    </div>
  );
}

