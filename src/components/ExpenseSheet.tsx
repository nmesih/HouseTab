"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { ExpenseForm } from "./ExpenseForm";
import type { ExpenseItem } from "@/lib/types";

interface ExpenseSheetProps {
  open: boolean;
  expense?: ExpenseItem | null;
  onClose: () => void;
  onSaved: () => void;
}

/** Telefonda alttan açılan, masaüstünde ortada duran harcama penceresi. */
export function ExpenseSheet({ open, expense, onClose, onSaved }: ExpenseSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const sourceNote =
    expense && (expense.source === "telegram" ? "Telegram'dan eklendi" : "Web'den eklendi");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-surface px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-4 shadow-2xl sm:max-w-lg sm:rounded-3xl sm:pb-6">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line sm:hidden" />
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">{expense ? "Harcamayı düzenle" : "Yeni harcama"}</h2>
            {sourceNote && <p className="text-xs text-faint">{sourceNote}</p>}
          </div>
          <button onClick={onClose} aria-label="Kapat" className="-mr-2 rounded-lg p-2 text-faint hover:bg-surface-2 hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </div>
        <ExpenseForm
          key={expense?.id ?? "new"}
          expense={expense}
          onDone={() => {
            onSaved();
            onClose();
          }}
        />
      </div>
    </div>
  );
}
