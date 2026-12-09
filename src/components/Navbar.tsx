"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, CalendarDays, BarChart3, LogOut } from "lucide-react";
import { Logo } from "./Logo";

const LINKS = [
  { href: "/", label: "Bu ay", icon: Home },
  { href: "/aylik", label: "Aylık", icon: CalendarDays },
  { href: "/yillik", label: "Yıllık", icon: BarChart3 },
];

export function Navbar() {
  const pathname = usePathname();
  if (pathname === "/login") return null;

  const handleLogout = async () => {
    if (!confirm("Oturum kapatılsın mı?")) return;
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  };

  return (
    <>
      <header className="no-print sticky top-0 z-30 border-b border-line bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Logo />
            <span className="text-[15px] font-semibold tracking-tight">EvdekiHesap</span>
          </Link>

          <nav className="hidden items-center gap-1 sm:flex">
            {LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
                  pathname === href ? "bg-surface-2 font-medium text-ink" : "text-muted hover:text-ink"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>

          <button
            onClick={handleLogout}
            aria-label="Çıkış yap"
            title="Çıkış yap"
            className="-mr-2 rounded-lg p-2 text-faint transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        </div>
      </header>

      {/* Telefon: alt sekme çubuğu (başparmakla erişim) */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] sm:hidden">
        <div className="grid grid-cols-3">
          {LINKS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] ${
                  active ? "font-medium text-accent" : "text-faint"
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.8} />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
