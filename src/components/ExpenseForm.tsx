"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { CATEGORIES } from "@/lib/categories";
import { PARTNERS, getLastUser, personColor, setLastUser } from "@/lib/partners";
import { todayStr } from "@/lib/time";
import type { ExpenseItem } from "@/lib/types";

interface ExpenseFormProps {
  /** Verilirse düzenleme modu */
  expense?: ExpenseItem | null;
  onDone: () => void;
}

function formatAmountInput(value: number): string {
  return String(value).replace(".", ",");
}

export function ExpenseForm({ expense, onDone }: ExpenseFormProps) {
  const editing = !!expense;
  const [amount, setAmount] = useState(expense ? formatAmountInput(expense.amount) : "");
  const [category, setCategory] = useState(expense?.category ?? "Market");
  const [description, setDescription] = useState(expense?.description ?? "");
  const [userName, setUserName] = useState(expense?.userName ?? PARTNERS[0]);
  const [date, setDate] = useState(expense ? todayStr(new Date(expense.date)) : todayStr());
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const amountRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editing) {
      setUserName(getLastUser());
      amountRef.current?.focus();
    }
  }, [editing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numeric = parseFloat(amount.replace(/\./g, "").replace(",", "."));
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError("Geçerli bir tutar girin.");
      return;
    }

    setBusy("save");
    try {
      const res = await fetch(editing ? `/api/expenses/${expense!.id}` : "/api/expenses", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: numeric, category, description, userName, date }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Kaydedilemedi.");
      if (!editing) setLastUser(userName);
      onDone();
    } catch (err: any) {
      setError(err.message || "Bir hata oluştu.");
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async () => {
    if (!expense || !confirm("Bu harcama silinsin mi?")) return;
    setBusy("delete");
    try {
      const res = await fetch(`/api/expenses/${expense.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Silinemedi.");
      onDone();
    } catch (err: any) {
      setError(err.message || "Bir hata oluştu.");
      setBusy(null);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[15px] outline-none transition-colors placeholder:text-faint focus:border-accent";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="relative">
        <input
          ref={amountRef}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          aria-label="Tutar"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="num w-full border-0 border-b-2 border-line bg-transparent pb-2 pr-8 text-4xl font-semibold outline-none transition-colors placeholder:text-faint focus:border-accent"
        />
        <span className="absolute bottom-3 right-0 text-2xl text-faint">₺</span>
      </div>

      <fieldset>
        <legend className="mb-2 text-xs font-medium text-muted">Kategori</legend>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => {
            const selected = category === cat.name;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => setCategory(cat.name)}
                aria-pressed={selected}
                className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                  selected
                    ? "border-accent bg-accent text-accent-ink"
                    : "border-line text-ink hover:bg-surface-2"
                }`}
              >
                <span className="mr-1">{cat.emoji}</span>
                {cat.name}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <fieldset>
          <legend className="mb-2 text-xs font-medium text-muted">Ödeyen</legend>
          <div className="flex rounded-xl bg-surface-2 p-1">
            {PARTNERS.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setUserName(name)}
                aria-pressed={userName === name}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-sm transition-colors ${
                  userName === name ? "bg-surface font-medium shadow-sm" : "text-muted"
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: personColor(name) }} />
                {name}
              </button>
            ))}
          </div>
        </fieldset>

        <label className="block">
          <span className="mb-2 block text-xs font-medium text-muted">Tarih</span>
          <input
            type="date"
            value={date}
            max={todayStr()}
            onChange={(e) => setDate(e.target.value)}
            className={`${inputClass} py-[7px]`}
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-2 block text-xs font-medium text-muted">Not</span>
        <input
          type="text"
          placeholder="İsteğe bağlı"
          maxLength={500}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={inputClass}
        />
      </label>

      {error && <p className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-sm text-danger">{error}</p>}

      <div className="flex gap-2">
        {editing && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={busy !== null}
            aria-label="Sil"
            className="flex items-center justify-center gap-1.5 rounded-xl border border-line px-4 py-3 text-sm text-danger transition-colors hover:bg-danger-soft disabled:opacity-50"
          >
            {busy === "delete" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Sil
          </button>
        )}
        <button
          type="submit"
          disabled={busy !== null || !amount}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent py-3 text-sm font-medium text-accent-ink transition-opacity disabled:opacity-40"
        >
          {busy === "save" && <Loader2 className="h-4 w-4 animate-spin" />}
          {editing ? "Kaydet" : "Ekle"}
        </button>
      </div>
    </form>
  );
}
