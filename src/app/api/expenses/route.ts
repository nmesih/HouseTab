import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sumMoney, toNumber } from "@/lib/money";
import { parseExpenseInput } from "@/lib/expense-input";
import { startOfMonth, startOfNextMonth, startOfNextYear, startOfYear } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const month = searchParams.get("month"); // Format: "YYYY-MM" (Örn: "2024-11")
    const year = searchParams.get("year");   // Format: "YYYY" (Örn: "2024")
    const category = searchParams.get("category");
    const userName = searchParams.get("userName");
    const limitRaw = searchParams.get("limit") ? parseInt(searchParams.get("limit")!, 10) : NaN;
    const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 1000) : undefined;

    const where: any = {};

    if (month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      const [y, m] = month.split("-").map(Number);
      where.date = { gte: startOfMonth(y, m), lt: startOfNextMonth(y, m) };
    } else if (year && /^\d{4}$/.test(year)) {
      const y = parseInt(year, 10);
      where.date = { gte: startOfYear(y), lt: startOfNextYear(y) };
    }

    if (category && category !== "Tümü") {
      where.category = category;
    }

    if (userName && userName !== "Tümü") {
      where.userName = userName;
    }

    const rows = await prisma.expense.findMany({
      where,
      orderBy: { date: "desc" },
      take: limit,
    });
    const expenses = rows.map((e) => ({ ...e, amount: toNumber(e.amount) }));

    const totalAmount = sumMoney(expenses.map((e) => e.amount));

    return NextResponse.json({
      success: true,
      count: expenses.length,
      totalAmount,
      expenses,
    });
  } catch (error) {
    console.error("GET /api/expenses error:", error);
    return NextResponse.json({ error: "Harcamalar yüklenemedi." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const parsed = parseExpenseInput(await req.json());
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const newExpense = await prisma.expense.create({
      data: { ...parsed.value, source: "web" },
    });

    return NextResponse.json(
      { success: true, expense: { ...newExpense, amount: toNumber(newExpense.amount) } },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/expenses error:", error);
    return NextResponse.json({ error: "Harcama kaydedilemedi." }, { status: 500 });
  }
}
