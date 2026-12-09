import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "EvdekiHesap",
  description: "Ortak ev harcamaları",
  appleWebApp: { capable: true, title: "EvdekiHesap", statusBarStyle: "default" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f4ef" },
    { media: "(prefers-color-scheme: dark)", color: "#141311" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body className="min-h-screen">
        <Navbar />
        <main className="mx-auto w-full max-w-3xl px-4 pb-28 pt-5 sm:px-6 sm:pb-12 sm:pt-8">
          {children}
        </main>
      </body>
    </html>
  );
}
