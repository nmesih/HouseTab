/**
 * Web oturum yönetimi (Edge middleware ve Node route'larında çalışır).
 *
 * Çerez değeri: "<verildiği zaman (ms)>.<HMAC-SHA256 imzası>"
 * İmza AUTH_SECRET ile atılır; sırrı bilmeyen geçerli bir çerez üretemez.
 * AUTH_SECRET değiştirildiğinde tüm açık oturumlar anında geçersiz olur.
 */

export const SESSION_COOKIE = "evdekihesap_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 90; // 90 gün

const MIN_SECRET_LENGTH = 32;
const MIN_PASSWORD_LENGTH = 12;

const encoder = new TextEncoder();

function getSecret(): string | null {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) return null;
  return secret;
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hmac(message: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(message)));
}

/** Uzunluk dahil sabit zamanlı karşılaştırma (aynı uzunlukta hex dizeler için). */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createSessionToken(): Promise<string> {
  const secret = getSecret();
  if (!secret) throw new Error("AUTH_SECRET yapılandırılmamış");
  const issuedAt = Date.now().toString();
  return `${issuedAt}.${await hmac(`v1.${issuedAt}`, secret)}`;
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  const secret = getSecret();
  if (!secret || !token) return false;

  const [issuedAt, signature] = token.split(".");
  if (!issuedAt || !signature || !/^\d+$/.test(issuedAt)) return false;

  const age = Date.now() - Number(issuedAt);
  if (age < 0 || age > SESSION_MAX_AGE_SECONDS * 1000) return false;

  return safeEqual(signature, await hmac(`v1.${issuedAt}`, secret));
}

/**
 * Girilen şifreyi APP_PASSWORD ile sabit zamanda karşılaştırır.
 * APP_PASSWORD yoksa veya çok kısaysa giriş tamamen kapalıdır (fail-closed).
 */
export async function checkPassword(attempt: unknown): Promise<boolean> {
  const expected = process.env.APP_PASSWORD;
  const secret = getSecret();
  if (!expected || expected.length < MIN_PASSWORD_LENGTH || !secret) return false;
  if (typeof attempt !== "string" || attempt.length === 0 || attempt.length > 256) return false;

  // Her iki değeri de HMAC'leyip eşit uzunlukta karşılaştır: uzunluk sızmaz.
  const [a, b] = await Promise.all([hmac(attempt, secret), hmac(expected, secret)]);
  return safeEqual(a, b);
}

export function isAuthConfigured(): boolean {
  const pw = process.env.APP_PASSWORD;
  return !!getSecret() && !!pw && pw.length >= MIN_PASSWORD_LENGTH;
}
