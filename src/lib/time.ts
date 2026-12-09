/**
 * Türkiye saati yardımcıları (sunucu ve tarayıcıda aynı sonucu verir).
 *
 * Sunucu UTC'de çalışıyor olabilir; "ay", "gün" gibi sınırlar ise Türkiye
 * saatine göre belirlenmelidir. Türkiye 2016'dan beri yıl boyunca sabit UTC+3
 * kullanır (yaz/kış saati yok), bu yüzden sabit bir kayma yeterlidir.
 */
export const TIME_ZONE = "Europe/Istanbul";
const OFFSET_HOURS = 3;

export interface DateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Verilen anın Türkiye saatindeki yıl/ay/gün değeri. */
export function istanbulParts(date: Date = new Date()): DateParts {
  const p = Object.fromEntries(partsFormatter.formatToParts(date).map((x) => [x.type, x.value]));
  return { year: Number(p.year), month: Number(p.month), day: Number(p.day) };
}

/** Türkiye saatine göre bugünün tarihi: "YYYY-MM-DD". */
export function todayStr(date: Date = new Date()): string {
  const { year, month, day } = istanbulParts(date);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Türkiye saatine göre içinde bulunulan ay: "YYYY-MM". */
export function currentMonthStr(date: Date = new Date()): string {
  return todayStr(date).slice(0, 7);
}

/** Türkiye saatiyle ayın ilk anı (UTC olarak). */
export function startOfMonth(year: number, month: number): Date {
  return new Date(Date.UTC(year, month - 1, 1, -OFFSET_HOURS));
}

/** Bir sonraki ayın ilk anı: aralık sınırı olarak `lt` ile kullanılır. */
export function startOfNextMonth(year: number, month: number): Date {
  return new Date(Date.UTC(year, month, 1, -OFFSET_HOURS));
}

export function startOfYear(year: number): Date {
  return new Date(Date.UTC(year, 0, 1, -OFFSET_HOURS));
}

export function startOfNextYear(year: number): Date {
  return new Date(Date.UTC(year + 1, 0, 1, -OFFSET_HOURS));
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Formdan gelen "YYYY-MM-DD" tarihini kayda dönüştürür.
 * Bugünse şu anı, başka bir günse o günün öğlen 12:00'sini (Türkiye saati)
 * kullanır; böylece saat dilimi kayması günü değiştirmez.
 */
export function dateFromDayString(value: string, now: Date = new Date()): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const result = new Date(Date.UTC(y, mo - 1, d, 12 - OFFSET_HOURS));
  if (isNaN(result.getTime()) || istanbulParts(result).day !== d) return null; // 31 Şubat gibi
  return value === todayStr(now) ? now : result;
}
