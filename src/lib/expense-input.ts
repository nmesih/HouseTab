import { CATEGORY_NAMES } from "./categories";
import { roundMoney } from "./money";
import { dateFromDayString, todayStr } from "./time";

export const PARTNERS: string[] = [
  process.env.NEXT_PUBLIC_PARTNER_1_NAME || "Ayşe",
  process.env.NEXT_PUBLIC_PARTNER_2_NAME || "Ali",
];
const MAX_AMOUNT = 10_000_000;

export interface ExpenseInput {
  amount: number;
  category: string;
  description: string | null;
  userName: string;
  date: Date;
}

/**
 * Web formundan gelen harcamayı doğrular. `existingDate` verilirse (düzenleme)
 * ve gün değişmediyse kaydın orijinal saati korunur.
 */
export function parseExpenseInput(
  body: any,
  existingDate?: Date
): { ok: true; value: ExpenseInput } | { ok: false; error: string } {
  const { amount, category, description, userName, date } = body ?? {};

  const parsedAmount = roundMoney(parseFloat(amount));
  if (!Number.isFinite(parsedAmount) || parsedAmount < 0.01 || parsedAmount > MAX_AMOUNT) {
    return { ok: false, error: "Geçerli bir tutar girin." };
  }

  if (typeof category !== "string" || !CATEGORY_NAMES.includes(category.trim())) {
    return { ok: false, error: "Bir kategori seçin." };
  }

  let expenseDate: Date | null;
  if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    expenseDate =
      existingDate && todayStr(existingDate) === date ? existingDate : dateFromDayString(date);
  } else if (date) {
    expenseDate = new Date(date);
  } else {
    expenseDate = existingDate ?? new Date();
  }
  if (!expenseDate || isNaN(expenseDate.getTime())) {
    return { ok: false, error: "Geçersiz tarih." };
  }

  const spender = typeof userName === "string" ? userName.trim() : PARTNERS[0];
  if (!PARTNERS.includes(spender)) {
    return { ok: false, error: "Geçersiz kişi." };
  }

  if (description != null && (typeof description !== "string" || description.length > 500)) {
    return { ok: false, error: "Açıklama en fazla 500 karakter olabilir." };
  }

  return {
    ok: true,
    value: {
      amount: parsedAmount,
      category: category.trim(),
      description: description ? description.trim() || null : null,
      userName: spender,
      date: expenseDate,
    },
  };
}
