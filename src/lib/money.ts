/**
 * Para yardımcıları. Veritabanında tutarlar Decimal(12,2) olarak saklanır;
 * toplamlar kuruş (tam sayı) üzerinden alınır, böylece kayan nokta hatası olmaz.
 */

/** Prisma Decimal / number / string değerini JS sayısına çevirir. */
export function toNumber(value: unknown): number {
  return Number(value);
}

/** Tutarı en yakın kuruşa yuvarlar (2 ondalık). */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function toCents(value: unknown): number {
  return Math.round(Number(value) * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

export function sumMoney(values: unknown[]): number {
  return fromCents(values.reduce<number>((acc, v) => acc + toCents(v), 0));
}
