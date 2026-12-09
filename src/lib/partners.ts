export const PARTNER_1 = process.env.NEXT_PUBLIC_PARTNER_1_NAME || "Ayşe";
export const PARTNER_2 = process.env.NEXT_PUBLIC_PARTNER_2_NAME || "Ali";
export const PARTNERS = [PARTNER_1, PARTNER_2];

/** Kişiye ait sabit renk (CSS değişkeni). */
export function personColor(name: string): string {
  return name === PARTNER_2 ? "var(--p2)" : "var(--p1)";
}

const LAST_USER_KEY = "evdekihesap_active_user";

export function getLastUser(): string {
  try {
    const saved = localStorage.getItem(LAST_USER_KEY);
    if (saved && PARTNERS.includes(saved)) return saved;
  } catch {}
  return PARTNER_1;
}

export function setLastUser(name: string) {
  try {
    localStorage.setItem(LAST_USER_KEY, name);
  } catch {}
}
