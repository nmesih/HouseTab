import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

// Oturum olmadan erişilebilen yollar (tam eşleşme).
// Uygulama ikonu ve manifest de herkese açık: telefon "ana ekrana ekle" sırasında
// bunları oturum çerezi olmadan isteyebilir; hiçbir veri içermezler.
const PUBLIC_PATHS = new Set([
  "/login",
  "/api/auth/login",
  "/manifest.webmanifest",
  "/icon.svg",
  "/apple-icon.png",
]);

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (PUBLIC_PATHS.has(pathname)) {
    return NextResponse.next();
  }

  const isAuthenticated = await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);

  if (!isAuthenticated) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Yetkisiz erişim. Lütfen giriş yapın." }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  // Yalnızca Next.js'in kendi derleme çıktıları ve favicon muaf; geri kalan her şey korumalı.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
