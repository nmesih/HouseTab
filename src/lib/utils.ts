import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { TIME_ZONE, todayStr } from "./time";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const wholeFormatter = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const centFormatter = new Intl.NumberFormat("tr-TR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Türk Lirası: "5.340 ₺", kuruş varsa "45,50 ₺". */
export function formatCurrency(amount: number): string {
  const value = Number(amount) || 0;
  const hasCents = Math.round(value * 100) % 100 !== 0;
  return `${(hasCents ? centFormatter : wholeFormatter).format(value)} ₺`;
}

/** Grafik eksenleri için kısa biçim: 12.500 -> "12,5 B" */
export function formatCompact(amount: number): string {
  if (Math.abs(amount) >= 1000) {
    return `${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 }).format(amount / 1000)} B`;
  }
  return wholeFormatter.format(amount);
}

const BACK_VOWELS = "aıou";
const VOWELS = "aeıioöuü";

/** Özel isme yönelme hâli eki: Ayşe'ye, Zeynep'e, Ali'ye, Can'a. */
export function dative(name: string): string {
  const lower = name.toLocaleLowerCase("tr-TR");
  const lastVowel = lower.split("").reverse().find((ch) => VOWELS.includes(ch));
  const back = lastVowel ? BACK_VOWELS.includes(lastVowel) : false;
  const endsWithVowel = VOWELS.includes(lower[lower.length - 1] || "");
  return `${name}'${endsWithVowel ? "y" : ""}${back ? "a" : "e"}`;
}

// Tarihi Türkçe formatta gösterir: 7 Kasım 2024 veya 07.11.2024
export function formatDate(date: string | Date, options?: Intl.DateTimeFormatOptions): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(
    "tr-TR",
    { timeZone: TIME_ZONE, ...(options || {
      day: "numeric",
      month: "short",
      year: "numeric",
    }) }
  ).format(d);
}

// Kısa tarih (Bugün, Dün veya 7 Kas)
export function formatRelativeDate(dateStr: string | Date): string {
  const d = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
  const now = new Date();
  const day = todayStr(d);
  const isToday = day === todayStr(now);
  const isYesterday = day === todayStr(new Date(now.getTime() - 24 * 60 * 60 * 1000));

  if (isToday) return "Bugün";
  if (isYesterday) return "Dün";

  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "short",
    timeZone: TIME_ZONE,
  }).format(d);
}
