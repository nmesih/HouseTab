import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ success: true, message: "Çıkış yapıldı" });
  response.cookies.delete(SESSION_COOKIE);
  response.cookies.delete("evdekihesap_auth");
  return response;
}
