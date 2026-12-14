import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/money";
import { parseExpenseInput } from "@/lib/expense-input";

export const dynamic = "force-dynamic";

const ID_PATTERN = /^[a-z0-9]{10,40}$/i;

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id || !ID_PATTERN.test(id)) {
    return NextResponse.json({ error: "Geçersiz kayıt." }, { status: 400 });
  }

  try {
    const existing = await prisma.expense.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Harcama bulunamadı." }, { status: 404 });
    }

    const parsed = parseExpenseInput(await req.json(), existing.date);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const updated = await prisma.expense.update({ where: { id }, data: parsed.value });
    return NextResponse.json({ success: true, expense: { ...updated, amount: toNumber(updated.amount) } });
  } catch (error) {
    console.error("PATCH /api/expenses/[id] error:", error);
    return NextResponse.json({ error: "Harcama güncellenemedi." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id || !ID_PATTERN.test(id)) {
    return NextResponse.json({ error: "Geçersiz kayıt." }, { status: 400 });
  }

  try {
    await prisma.expense.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/expenses/[id] error:", error);
    return NextResponse.json({ error: "Harcama silinemedi." }, { status: 500 });
  }
}
