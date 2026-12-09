import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCategoryInfo } from "@/lib/categories";
import { roundMoney, toNumber } from "@/lib/money";
import {
  daysInMonth,
  istanbulParts,
  startOfMonth,
  startOfNextMonth,
  startOfNextYear,
  startOfYear,
} from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const month = searchParams.get("month"); // "YYYY-MM"
    const year = searchParams.get("year");   // "YYYY"

    const nowParts = istanbulParts();
    const currentYear =
      year && /^\d{4}$/.test(year) ? parseInt(year, 10) : nowParts.year;

    let startDate: Date;
    let endDate: Date; // dışlayıcı üst sınır (lt)
    let isMonthly = false;
    let lastDayOfMonth = 0;
    let daysCounted = 0; // ortalamaya giren gün sayısı

    if (month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      isMonthly = true;
      const [y, m] = month.split("-").map(Number);
      startDate = startOfMonth(y, m);
      endDate = startOfNextMonth(y, m);
      lastDayOfMonth = daysInMonth(y, m);
      // İçinde bulunulan ay için yalnızca geçen günler sayılır; gelecek aylar 0.
      const cmp = y * 12 + m - (nowParts.year * 12 + nowParts.month);
      daysCounted = cmp < 0 ? lastDayOfMonth : cmp === 0 ? nowParts.day : 0;
    } else {
      startDate = startOfYear(currentYear);
      endDate = startOfNextYear(currentYear);
    }

    const rows = await prisma.expense.findMany({
      where: {
        date: {
          gte: startDate,
          lt: endDate,
        },
      },
      orderBy: { date: "asc" },
    });
    // Decimal -> number (iki ondalıklı); toplamlar roundMoney ile kuruşa sabitlenir
    const expenses = rows.map((e) => ({ ...e, amount: toNumber(e.amount) }));

    const totalAmount = expenses.reduce((sum, e) => roundMoney(sum + e.amount), 0);
    const totalCount = expenses.length;

    // 1. Kategori Bazlı Dağılım
    const categoryMap: Record<string, { total: number; count: number }> = {};
    for (const exp of expenses) {
      if (!categoryMap[exp.category]) {
        categoryMap[exp.category] = { total: 0, count: 0 };
      }
      categoryMap[exp.category].total = roundMoney(categoryMap[exp.category].total + exp.amount);
      categoryMap[exp.category].count += 1;
    }

    const categoryBreakdown = Object.entries(categoryMap)
      .map(([name, data]) => {
        const info = getCategoryInfo(name);
        return {
          name,
          total: data.total,
          count: data.count,
          percentage: totalAmount > 0 ? Number(((data.total / totalAmount) * 100).toFixed(1)) : 0,
          color: info.color,
          emoji: info.emoji,
        };
      })
      .sort((a, b) => b.total - a.total);

    // 2. Kişi Bazlı Dağılım
    const userMap: Record<string, { total: number; count: number }> = {};
    for (const exp of expenses) {
      if (!userMap[exp.userName]) {
        userMap[exp.userName] = { total: 0, count: 0 };
      }
      userMap[exp.userName].total = roundMoney(userMap[exp.userName].total + exp.amount);
      userMap[exp.userName].count += 1;
    }

    const partner1Default = process.env.NEXT_PUBLIC_PARTNER_1_NAME || "Ayşe";
    const partner2Default = process.env.NEXT_PUBLIC_PARTNER_2_NAME || "Ali";

    // Emin olmak için iki ana partneri de ekleyelim
    if (!userMap[partner1Default]) userMap[partner1Default] = { total: 0, count: 0 };
    if (!userMap[partner2Default]) userMap[partner2Default] = { total: 0, count: 0 };

    const spenderBreakdown = Object.entries(userMap).map(([userName, data]) => {
      return {
        userName,
        total: data.total,
        count: data.count,
        percentage: totalAmount > 0 ? Number(((data.total / totalAmount) * 100).toFixed(1)) : 0,
      };
    });

    // Hesap denkleşmesi (50/50 eşit paylaşım simülasyonu)
    const p1Amount = userMap[partner1Default]?.total || 0;
    const p2Amount = userMap[partner2Default]?.total || 0;
    const diff = roundMoney(p1Amount - p2Amount);
    const halfDiff = roundMoney(Math.abs(diff) / 2);
    const settlement = {
      p1Name: partner1Default,
      p1Amount,
      p2Name: partner2Default,
      p2Amount,
      difference: roundMoney(Math.abs(diff)),
      settleAmount: halfDiff,
      debtor: diff > 0 ? partner2Default : diff < 0 ? partner1Default : null,
      creditor: diff > 0 ? partner1Default : diff < 0 ? partner2Default : null,
    };

    // 3. Zaman Grafikleri (Aylık ise gün gün, Yıllık ise ay ay)
    let timeSeries: any[] = [];

    if (isMonthly) {
      // Seçilen ayın günleri (1'den son güne kadar)
      const lastDay = lastDayOfMonth;
      const dayMap: Record<number, number> = {};
      for (let i = 1; i <= lastDay; i++) {
        dayMap[i] = 0;
      }
      for (const exp of expenses) {
        const d = istanbulParts(exp.date).day;
        dayMap[d] = roundMoney((dayMap[d] || 0) + exp.amount);
      }
      timeSeries = Object.entries(dayMap).map(([day, amount]) => ({
        day: `${day}`,
        amount,
      }));
    } else {
      // Yıllık: 12 ayın dökümü
      const monthNames = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
      interface MonthItem {
        month: string;
        monthIndex: number;
        total: number;
        [key: string]: string | number;
      }

      const monthsData: MonthItem[] = monthNames.map((name, idx) => ({
        month: name,
        monthIndex: idx,
        total: 0,
        [partner1Default]: 0,
        [partner2Default]: 0,
      }));

      for (const exp of expenses) {
        const m = istanbulParts(exp.date).month - 1;
        if (monthsData[m]) {
          monthsData[m].total = roundMoney(monthsData[m].total + exp.amount);
          if (exp.userName === partner1Default) {
            const current = Number(monthsData[m][partner1Default] || 0);
            monthsData[m][partner1Default] = roundMoney(current + exp.amount);
          } else if (exp.userName === partner2Default) {
            const current = Number(monthsData[m][partner2Default] || 0);
            monthsData[m][partner2Default] = roundMoney(current + exp.amount);
          }
        }
      }
      timeSeries = monthsData;
    }

    // Yıllık ortalama: ilk harcamanın olduğu aydan, yıl bitmediyse bu aya kadar
    let monthsCounted = 0;
    if (!isMonthly && expenses.length > 0) {
      const firstMonth = istanbulParts(expenses[0].date).month;
      const lastMonth =
        currentYear < nowParts.year ? 12 : currentYear === nowParts.year ? nowParts.month : 0;
      monthsCounted = Math.max(lastMonth - firstMonth + 1, 0);
    }

    // Verisi olan yıllar (yıl seçici için)
    const bounds = await prisma.expense.aggregate({ _min: { date: true }, _max: { date: true } });
    const availableYears: number[] = [];
    if (bounds._min.date && bounds._max.date) {
      const from = istanbulParts(bounds._min.date).year;
      const to = Math.max(istanbulParts(bounds._max.date).year, nowParts.year);
      for (let y = to; y >= from; y--) availableYears.push(y);
    } else {
      availableYears.push(nowParts.year);
    }

    return NextResponse.json({
      success: true,
      period: isMonthly ? month : `${currentYear}`,
      isMonthly,
      totalAmount,
      totalCount,
      averageDaily: daysCounted > 0 ? roundMoney(totalAmount / daysCounted) : 0,
      daysCounted,
      averageMonthly: monthsCounted > 0 ? roundMoney(totalAmount / monthsCounted) : 0,
      monthsCounted,
      availableYears,
      categoryBreakdown,
      spenderBreakdown,
      settlement,
      timeSeries,
    });
  } catch (error) {
    console.error("GET /api/summary error:", error);
    return NextResponse.json({ error: "Sunucu hatası." }, { status: 500 });
  }
}
