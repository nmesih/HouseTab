import { prisma } from "./prisma";
import { getCategoryInfo } from "./categories";
import { roundMoney, toNumber } from "./money";
import { PARTNER_1, PARTNER_2 } from "./partners";
import { daysInMonth, istanbulParts, startOfMonth, startOfNextMonth } from "./time";
import { dative, formatCurrency } from "./utils";

/** Her ay tekrarlayan, kontrol edilemeyen giderler. */
export const FIXED_CATEGORIES = ["Kira", "Fatura", "İnternet"];

const MONTH_NAMES = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];

export interface CategoryChange {
  name: string;
  emoji: string;
  current: number;
  previous: number;
  delta: number;
}

export interface TopExpense {
  id: string;
  amount: number;
  category: string;
  emoji: string;
  description: string | null;
  userName: string;
  date: string;
}

export interface Analysis {
  year: number;
  month: number;
  label: string; // "Aralık 2026"
  isCurrent: boolean;
  daysCounted: number;
  total: number;
  count: number;
  hasData: boolean;
  previous: { label: string; total: number; comparable: boolean; delta: number; pct: number | null } | null;
  increases: CategoryChange[];
  decreases: CategoryChange[];
  average: { months: number; value: number; delta: number; pct: number | null; basis: "total" | "projection" } | null;
  topExpenses: TopExpense[];
  fixed: { total: number; share: number };
  variable: { total: number };
  people: { name: string; current: number; previous: number; delta: number }[];
  /** Bu ayın kişi toplamları (hesap eşitleme için) */
  userTotals: { name: string; total: number }[];
  projection: number | null;
  /** Düz metin cümleler (arayüz, bot ve yazdırma ortak kullanır) */
  insights: string[];
}

interface MonthStats {
  total: number;
  count: number;
  byCategory: Record<string, number>;
  byUser: Record<string, number>;
}

function shiftMonth(year: number, month: number, delta: number) {
  const idx = year * 12 + (month - 1) + delta;
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
}

function monthLabel(year: number, month: number) {
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

function signed(n: number) {
  return `${n >= 0 ? "+" : "−"}${formatCurrency(Math.abs(n))}`;
}

function emptyStats(): MonthStats {
  return { total: 0, count: 0, byCategory: {}, byUser: {} };
}

/** Bir ayın harcamalarını toplar. `maxDay` verilirse yalnızca o güne kadar olanları sayar. */
function statsFor(rows: { date: Date; amount: number; category: string; userName: string }[], year: number, month: number, maxDay?: number) {
  const s = emptyStats();
  for (const r of rows) {
    const p = istanbulParts(r.date);
    if (p.year !== year || p.month !== month) continue;
    if (maxDay && p.day > maxDay) continue;
    s.total = roundMoney(s.total + r.amount);
    s.count += 1;
    s.byCategory[r.category] = roundMoney((s.byCategory[r.category] || 0) + r.amount);
    s.byUser[r.userName] = roundMoney((s.byUser[r.userName] || 0) + r.amount);
  }
  return s;
}

function pctOf(delta: number, base: number): number | null {
  return base > 0 ? Math.round((delta / base) * 100) : null;
}

export async function computeAnalysis(year: number, month: number): Promise<Analysis> {
  const now = istanbulParts();
  const isCurrent = year === now.year && month === now.month;
  const dim = daysInMonth(year, month);
  const daysCounted = isCurrent ? now.day : dim;

  // Seçilen ay + önceki 3 ay tek sorguda
  const first = shiftMonth(year, month, -3);
  const rawRows = await prisma.expense.findMany({
    where: { date: { gte: startOfMonth(first.year, first.month), lt: startOfNextMonth(year, month) } },
    orderBy: { date: "asc" },
  });
  const rows = rawRows.map((r) => ({ ...r, amount: toNumber(r.amount) }));

  const cur = statsFor(rows, year, month);
  const prevYM = shiftMonth(year, month, -1);
  const prevComparable = statsFor(rows, prevYM.year, prevYM.month, isCurrent ? daysCounted : undefined);
  const hasPrev = prevComparable.count > 0;

  const base: Analysis = {
    year,
    month,
    label: monthLabel(year, month),
    isCurrent,
    daysCounted,
    total: cur.total,
    count: cur.count,
    hasData: cur.count > 0,
    previous: null,
    increases: [],
    decreases: [],
    average: null,
    topExpenses: [],
    fixed: { total: 0, share: 0 },
    variable: { total: 0 },
    people: [],
    userTotals: [],
    projection: null,
    insights: [],
  };
  if (!base.hasData) return base;

  base.userTotals = [PARTNER_1, PARTNER_2].map((name) => ({ name, total: cur.byUser[name] || 0 }));

  // Önceki ayla kıyas (içinde bulunulan ayda aynı günlere kadar)
  if (hasPrev) {
    const delta = roundMoney(cur.total - prevComparable.total);
    base.previous = {
      label: monthLabel(prevYM.year, prevYM.month),
      total: prevComparable.total,
      comparable: true,
      delta,
      pct: pctOf(delta, prevComparable.total),
    };

    const names = new Set([...Object.keys(cur.byCategory), ...Object.keys(prevComparable.byCategory)]);
    const changes: CategoryChange[] = Array.from(names).map((name) => {
      const c = cur.byCategory[name] || 0;
      const p = prevComparable.byCategory[name] || 0;
      return { name, emoji: getCategoryInfo(name).emoji, current: c, previous: p, delta: roundMoney(c - p) };
    });
    base.increases = changes.filter((c) => c.delta >= 1).sort((a, b) => b.delta - a.delta).slice(0, 3);
    base.decreases = changes.filter((c) => c.delta <= -1).sort((a, b) => a.delta - b.delta).slice(0, 3);

    base.people = [PARTNER_1, PARTNER_2].map((name) => {
      const c = cur.byUser[name] || 0;
      const p = prevComparable.byUser[name] || 0;
      return { name, current: c, previous: p, delta: roundMoney(c - p) };
    });
  }

  // Sabit / değişken ayrımı
  const fixedTotal = roundMoney(
    FIXED_CATEGORIES.reduce((s, c) => s + (cur.byCategory[c] || 0), 0)
  );
  base.fixed = { total: fixedTotal, share: cur.total > 0 ? Math.round((fixedTotal / cur.total) * 100) : 0 };
  base.variable = { total: roundMoney(cur.total - fixedTotal) };

  // Ay sonu tahmini: sabit giderler olduğu gibi, değişken harcamalar mevcut hızla
  if (isCurrent && daysCounted >= 10) {
    base.projection = roundMoney(fixedTotal + (base.variable.total / daysCounted) * dim);
  }

  // Önceki 3 tam ayın ortalaması (en az 2 ay veri varsa)
  const pastTotals = [1, 2, 3]
    .map((i) => shiftMonth(year, month, -i))
    .map((ym) => statsFor(rows, ym.year, ym.month))
    .filter((s) => s.count > 0)
    .map((s) => s.total);
  if (pastTotals.length >= 2) {
    const value = roundMoney(pastTotals.reduce((a, b) => a + b, 0) / pastTotals.length);
    const compare = base.projection ?? (isCurrent ? null : cur.total);
    if (compare !== null) {
      const delta = roundMoney(compare - value);
      base.average = {
        months: pastTotals.length,
        value,
        delta,
        pct: pctOf(delta, value),
        basis: base.projection !== null ? "projection" : "total",
      };
    }
  }

  // En büyük 5 harcama
  base.topExpenses = rows
    .filter((r) => {
      const p = istanbulParts(r.date);
      return p.year === year && p.month === month;
    })
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5)
    .map((r) => ({
      id: r.id,
      amount: r.amount,
      category: r.category,
      emoji: getCategoryInfo(r.category).emoji,
      description: r.description,
      userName: r.userName,
      date: r.date.toISOString(),
    }));

  base.insights = buildInsights(base);
  return base;
}

function buildInsights(a: Analysis): string[] {
  const out: string[] = [];

  // 1. Önceki ay
  if (a.previous) {
    const { delta, pct, label } = a.previous;
    const monthOnly = label.split(" ")[0];
    const scope = a.isCurrent ? `${monthOnly} ayının aynı dönemine` : `${monthOnly} ayına`;
    if (Math.abs(delta) < 1 || (pct !== null && Math.abs(pct) < 2)) {
      out.push(`${scope} göre neredeyse aynı seviyede.`);
    } else {
      const more = delta > 0;
      out.push(
        `${scope} göre ${pct !== null ? `%${Math.abs(pct)} ` : ""}${more ? "daha fazla" : "daha az"} (${signed(delta)}).`
      );
    }
  } else {
    out.push("Önceki ayda veri olmadığı için kıyas yapılamadı.");
  }

  // 2. Kategori değişimleri
  if (a.increases[0]) {
    const c = a.increases[0];
    out.push(`En çok artan kategori: ${c.emoji} ${c.name} (${signed(c.delta)}).`);
  }
  if (a.decreases[0]) {
    const c = a.decreases[0];
    out.push(`En çok azalan kategori: ${c.emoji} ${c.name} (${signed(c.delta)}).`);
  }

  // 3. Tek kalemin ağırlığı
  const top = a.topExpenses[0];
  if (top && a.total > 0 && top.amount / a.total >= 0.25 && a.count > 1) {
    const share = Math.round((top.amount / a.total) * 100);
    out.push(
      `Tek bir harcama (${formatCurrency(top.amount)}${top.description ? `, ${top.description}` : `, ${top.category}`}) ayın %${share}'ini oluşturuyor.`
    );
  }

  // 4. Sabit giderler
  if (a.fixed.total > 0) {
    out.push(
      `Sabit giderler (kira, fatura, internet) ${formatCurrency(a.fixed.total)}, ayın %${a.fixed.share}'i. Değişken harcamalar ${formatCurrency(a.variable.total)}.`
    );
  }

  // 5. Kişiler
  const [p1, p2] = a.people;
  if (p1 && p2 && (Math.abs(p1.delta) >= 1 || Math.abs(p2.delta) >= 1)) {
    const word = (d: number) => (Math.abs(d) < 1 ? "aynı" : signed(d));
    out.push(`Kişi bazında değişim: ${p1.name} ${word(p1.delta)}, ${p2.name} ${word(p2.delta)}.`);
  }

  // 6. Ortalama
  if (a.average) {
    const { value, delta, pct, months, basis } = a.average;
    const subject = basis === "projection" ? "Ay sonu tahmini" : "Bu ay";
    if (Math.abs(delta) < 1 || (pct !== null && Math.abs(pct) < 2)) {
      out.push(`${subject}, son ${months} ayın ortalamasıyla (${formatCurrency(value)}) aynı seviyede.`);
    } else {
      out.push(
        `${subject}, son ${months} ayın ortalamasının (${formatCurrency(value)}) ${pct !== null ? `%${Math.abs(pct)} ` : ""}${delta > 0 ? "üzerinde" : "altında"}.`
      );
    }
  }

  // 7. Tahmin
  if (a.projection !== null) {
    out.push(`Bu hızla giderse ay kabaca ${formatCurrency(a.projection)} ile kapanır (sabit giderler olduğu gibi, değişken harcamalar şimdiki hızla).`);
  }

  return out;
}

/** Bota gönderilen kısa aylık rapor (Telegram HTML). */
export function analysisToTelegramHtml(a: Analysis): string {
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  if (!a.hasData) return `<b>${esc(a.label)}</b>\nBu ayda harcama yok.`;

  let text = `<b>${esc(a.label)}${a.isCurrent ? " (şimdiye kadar)" : ""}: ${formatCurrency(a.total)}</b> · ${a.count} harcama\n\n`;
  text += a.insights.map((i) => `• ${esc(i)}`).join("\n");

  if (a.topExpenses.length > 0) {
    text += `\n\n<b>En büyük harcamalar</b>\n`;
    text += a.topExpenses
      .slice(0, 3)
      .map((e) => `${e.emoji} ${formatCurrency(e.amount)} ${esc(e.description || e.category)}`)
      .join("\n");
  }

  // Hesap eşitleme (yarı yarıya paylaşım)
  const [u1, u2] = a.userTotals;
  if (u1 && u2) {
    const diff = roundMoney(u1.total - u2.total);
    const half = roundMoney(Math.abs(diff) / 2);
    text += `\n\n${esc(u1.name)}: ${formatCurrency(u1.total)} · ${esc(u2.name)}: ${formatCurrency(u2.total)}`;
    if (half >= 1) {
      const [debtor, creditor] = diff > 0 ? [u2.name, u1.name] : [u1.name, u2.name];
      text += `\n<i>${esc(debtor)}, ${esc(dative(creditor))} ${formatCurrency(half)} gönderirse eşitlenir.</i>`;
    }
  }

  return text;
}
