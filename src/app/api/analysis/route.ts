import { NextRequest, NextResponse } from "next/server";
import { computeAnalysis } from "@/lib/analysis";
import { istanbulParts } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const month = new URL(req.url).searchParams.get("month") ?? "";
    const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month);
    if (!m) {
      return NextResponse.json({ error: "Geçersiz ay." }, { status: 400 });
    }
    const [year, mon] = [Number(m[1]), Number(m[2])];
    const now = istanbulParts();
    if (year * 12 + mon > now.year * 12 + now.month) {
      return NextResponse.json({ error: "Gelecek ay için analiz yok." }, { status: 400 });
    }
    return NextResponse.json({ success: true, analysis: await computeAnalysis(year, mon) });
  } catch (error) {
    console.error("GET /api/analysis error:", error);
    return NextResponse.json({ error: "Analiz hesaplanamadı." }, { status: 500 });
  }
}
