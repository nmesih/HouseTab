"use client";

import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import { Logo } from "@/components/Logo";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Giriş başarısız.");
      window.location.href = "/";
    } catch (err: any) {
      setError(err.message || "Giriş başarısız.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[75vh] items-center justify-center">
      <form onSubmit={handleLogin} className="w-full max-w-xs">
        <div className="mb-8 flex flex-col items-center gap-3">
          <Logo size={48} />
          <h1 className="text-xl font-semibold tracking-tight">EvdekiHesap</h1>
        </div>

        <label className="mb-2 block text-xs font-medium text-muted" htmlFor="password">
          Şifre
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-[15px] outline-none transition-colors focus:border-accent"
        />

        {error && <p className="mt-3 text-sm text-danger">{error}</p>}

        <button
          type="submit"
          disabled={loading || !password}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3 text-sm font-medium text-accent-ink transition-opacity disabled:opacity-40"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Giriş yap
        </button>
      </form>
    </div>
  );
}
