import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  checkPassword,
  createSessionToken,
  isAuthConfigured,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

// Basit kaba-kuvvet freni: IP başına 15 dakikada en fazla 5 hatalı deneme.
// Asıl koruma uzun bir APP_PASSWORD'dür; bu sınır ek bir katmandır.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;
const failures = new Map<string, { count: number; first: number }>();

function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.ip || "unknown";
}

function isLocked(ip: string): boolean {
  const entry = failures.get(ip);
  if (!entry) return false;
  if (Date.now() - entry.first > WINDOW_MS) {
    failures.delete(ip);
    return false;
  }
  return entry.count >= MAX_FAILURES;
}

function recordFailure(ip: string) {
  const entry = failures.get(ip);
  if (!entry || Date.now() - entry.first > WINDOW_MS) {
    failures.set(ip, { count: 1, first: Date.now() });
  } else {
    entry.count++;
  }
}

export async function POST(req: NextRequest) {
  if (!isAuthConfigured()) {
    console.error("Giriş kapalı: APP_PASSWORD (en az 12 karakter) ve AUTH_SECRET (en az 32 karakter) gerekli.");
    return NextResponse.json({ error: "Giriş şu anda yapılandırılmamış." }, { status: 503 });
  }

  const ip = clientIp(req);
  if (isLocked(ip)) {
    return NextResponse.json(
      { error: "Çok fazla hatalı deneme. Lütfen 15 dakika sonra tekrar deneyin." },
      { status: 429 }
    );
  }

  let password: unknown;
  try {
    ({ password } = await req.json());
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  if (!(await checkPassword(password))) {
    recordFailure(ip);
    // Otomatik denemeleri yavaşlatmak için küçük bir gecikme
    await new Promise((r) => setTimeout(r, 1000));
    return NextResponse.json(
      { error: "Girdiğiniz şifre hatalı. Lütfen tekrar deneyin." },
      { status: 401 }
    );
  }

  failures.delete(ip);

  const response = NextResponse.json({ success: true, message: "Giriş başarılı" });
  response.cookies.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    // Yerel ağda (http://192.168...) telefondan da giriş yapılabilsin diye
    // Secure bayrağı yalnızca bağlantı gerçekten HTTPS ise konur.
    secure: req.nextUrl.protocol === "https:",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  // Eski (tahmin edilebilir) çerezi temizle
  response.cookies.delete("evdekihesap_auth");

  return response;
}
