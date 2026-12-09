import { Bot, InlineKeyboard } from "grammy";
import { prisma } from "../prisma";
import { parseExpenseText } from "./parser";
import { dative, formatCurrency } from "../utils";
import { CATEGORIES, getCategoryInfo } from "../categories";
import { getAllowedTelegramUsers } from "./access";
import { analysisToTelegramHtml, computeAnalysis } from "../analysis";
import { roundMoney, toNumber } from "../money";
import { TIME_ZONE, istanbulParts, startOfMonth, startOfNextMonth } from "../time";

// Bot instance singleton
let botInstance: Bot | null = null;

const PARTNER_1 = process.env.NEXT_PUBLIC_PARTNER_1_NAME || "Ayşe";
const PARTNER_2 = process.env.NEXT_PUBLIC_PARTNER_2_NAME || "Ali";
const UNDO_WINDOW_MS = 24 * 60 * 60 * 1000;
const HTML = { parse_mode: "HTML" as const };

/** Telegram HTML mesajları için kaçış. */
function esc(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Gönderenin adını yalnızca Telegram ID'sinden çözer (izin listesi). */
function nameFor(ctx: any): string {
  return getAllowedTelegramUsers().get(String(ctx.from?.id)) as string;
}

type SavedExpense = {
  id: string;
  amount: unknown;
  category: string;
  description: string | null;
  userName: string;
};

/** Kayıt onay mesajı: "✓ 500 ₺ · 🛒 Market / not / Ali · bugün" */
function confirmationText(e: SavedExpense): string {
  const cat = getCategoryInfo(e.category);
  let text = `<b>${formatCurrency(toNumber(e.amount))}</b> · ${cat.emoji} ${esc(e.category)}`;
  if (e.description) text += `\n${esc(e.description)}`;
  text += `\n<i>${esc(e.userName)} · bugün</i>`;
  return text;
}

function actionsKeyboard(id: string) {
  return new InlineKeyboard().text("Kategoriyi değiştir", `cat:${id}`).text("Geri al", `undo:${id}`);
}

function categoryKeyboard(id: string) {
  const kb = new InlineKeyboard();
  CATEGORIES.forEach((c, i) => {
    kb.text(`${c.emoji} ${c.name}`, `set:${id}:${i}`);
    if (i % 2 === 1) kb.row();
  });
  return kb.row().text("Vazgeç", `back:${id}`);
}

const HELP_TEXT =
  `Harcamayı tek satırda yaz, sıra önemli değil:\n` +
  `<code>Market 450</code>\n<code>350 taksi kadıköy</code>\n<code>Elektrik 380</code>\n\n` +
  `Kategoriler: ${CATEGORIES.map((c) => `${c.emoji} ${esc(c.name)}`).join(", ")}\n\n` +
  `Kategoriyi yanlış bulursam kayıttan sonraki butonla değiştirebilirsin.\n\n` +
  `/ozet bu ayın özeti\n/rapor analiz: geçen aya göre değişim, tahmin\n/rapor gecen geçen ayın raporu\n/son son 5 harcama\n/ben kimin adına kaydediyorum`;

export function getTelegramBot(): Bot | null {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || token.trim() === "") {
    return null;
  }

  if (botInstance) {
    return botInstance;
  }

  const bot = new Bot(token);

  // Yetkilendirme: yalnızca izin listesindeki Telegram ID'leri.
  // Mesajlar, komutlar ve buton tıklamaları dahil TÜM güncellemeler için çalışır.
  // Yetkisiz kişilere hiçbir yanıt verilmez; bot dışarıya bilgi sızdırmaz.
  bot.use(async (ctx, next) => {
    const telegramId = ctx.from?.id ? String(ctx.from.id) : null;
    const allowed = getAllowedTelegramUsers();

    if (allowed.size === 0) {
      console.error(
        "ALLOWED_TELEGRAM_USER_IDS boş: bot tüm istekleri reddediyor. " +
          'Örnek: ALLOWED_TELEGRAM_USER_IDS="111111111:Ayşe,222222222:Ali"'
      );
      return;
    }

    if (!telegramId || !allowed.has(telegramId)) {
      console.warn(`Yetkisiz Telegram erişim denemesi engellendi (id=${telegramId ?? "yok"})`);
      return;
    }

    // Yalnızca birebir (özel) sohbetlerde çalış; gruplara eklenirse yanıt verme.
    if (ctx.chat && ctx.chat.type !== "private") {
      return;
    }

    await next();
  });

  bot.command("start", async (ctx) => {
    await ctx.reply(`Merhaba ${esc(nameFor(ctx))}.\n\n${HELP_TEXT}`, HTML);
  });

  bot.command(["yardim", "help"], async (ctx) => {
    await ctx.reply(HELP_TEXT, HTML);
  });

  bot.command(["ben", "kimim"], async (ctx) => {
    await ctx.reply(`Bu hesaptan girilen harcamalar <b>${esc(nameFor(ctx))}</b> adına kaydediliyor.`, HTML);
  });

  // /ozet: bu ayın toplamı, kişi dağılımı, denkleşme ve en büyük kategoriler
  bot.command("ozet", async (ctx) => {
    try {
      const now = new Date();
      const { year, month } = istanbulParts(now);
      const rows = await prisma.expense.findMany({
        where: { date: { gte: startOfMonth(year, month), lt: startOfNextMonth(year, month) } },
      });

      const monthName = new Intl.DateTimeFormat("tr-TR", { month: "long", timeZone: TIME_ZONE }).format(now);
      if (rows.length === 0) {
        await ctx.reply(`${monthName} ayında henüz harcama yok.`);
        return;
      }

      const byUser: Record<string, number> = { [PARTNER_1]: 0, [PARTNER_2]: 0 };
      const byCategory: Record<string, number> = {};
      let total = 0;
      for (const r of rows) {
        const amount = toNumber(r.amount);
        total = roundMoney(total + amount);
        byUser[r.userName] = roundMoney((byUser[r.userName] || 0) + amount);
        byCategory[r.category] = roundMoney((byCategory[r.category] || 0) + amount);
      }

      let text = `<b>${esc(monthName)}: ${formatCurrency(total)}</b> · ${rows.length} harcama\n\n`;
      text += `${esc(PARTNER_1)}: ${formatCurrency(byUser[PARTNER_1])}\n`;
      text += `${esc(PARTNER_2)}: ${formatCurrency(byUser[PARTNER_2])}\n`;

      const diff = roundMoney(byUser[PARTNER_1] - byUser[PARTNER_2]);
      const half = roundMoney(Math.abs(diff) / 2);
      if (half >= 1) {
        const [debtor, creditor] = diff > 0 ? [PARTNER_2, PARTNER_1] : [PARTNER_1, PARTNER_2];
        text += `<i>${esc(debtor)}, ${esc(dative(creditor))} ${formatCurrency(half)} gönderirse eşitlenir.</i>\n`;
      }

      text += `\n`;
      const top = Object.entries(byCategory).sort((a, b) => b[1] - a[1]).slice(0, 4);
      for (const [cat, amt] of top) {
        text += `${getCategoryInfo(cat).emoji} ${esc(cat)}: ${formatCurrency(amt)}\n`;
      }

      await ctx.reply(text, HTML);
    } catch (err) {
      console.error("Telegram /ozet hatası:", err);
      await ctx.reply("Özet alınamadı, birazdan tekrar dene.");
    }
  });

  // /rapor [gecen]: analiz (önceki ayla kıyas, kategori değişimi, ay sonu tahmini)
  bot.command("rapor", async (ctx) => {
    try {
      const { year, month } = istanbulParts();
      const wantsLast = /gec|geç|önce|once/i.test(ctx.match || "");
      const idx = year * 12 + (month - 1) - (wantsLast ? 1 : 0);
      const analysis = await computeAnalysis(Math.floor(idx / 12), (idx % 12) + 1);
      await ctx.reply(analysisToTelegramHtml(analysis), HTML);
    } catch (err) {
      console.error("Telegram /rapor hatası:", err);
      await ctx.reply("Rapor hazırlanamadı, birazdan tekrar dene.");
    }
  });

  bot.command("son", async (ctx) => {
    try {
      const rows = await prisma.expense.findMany({ take: 5, orderBy: { date: "desc" } });
      if (rows.length === 0) {
        await ctx.reply("Henüz harcama yok.");
        return;
      }
      const day = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: TIME_ZONE });
      const lines = rows.map((r) => {
        const cat = getCategoryInfo(r.category);
        const label = esc(r.description || r.category);
        return `${cat.emoji} <b>${formatCurrency(toNumber(r.amount))}</b> ${label}\n<i>${esc(r.userName)} · ${day.format(r.date)}</i>`;
      });
      await ctx.reply(lines.join("\n\n"), HTML);
    } catch (err) {
      console.error("Telegram /son hatası:", err);
      await ctx.reply("Harcamalar yüklenemedi, birazdan tekrar dene.");
    }
  });

  // Serbest metin: harcama girişi
  bot.on("message:text", async (ctx) => {
    const text = ctx.message.text.trim();
    if (text.startsWith("/")) return;

    const parsed = parseExpenseText(text);
    if (!parsed) {
      await ctx.reply(`Tutarı bulamadım. Örnek: <code>Market 450</code> ya da <code>300 yemek pide</code>`, HTML);
      return;
    }

    try {
      const saved = await prisma.expense.create({
        data: {
          amount: roundMoney(parsed.amount),
          category: parsed.category,
          description: parsed.description || null,
          userName: nameFor(ctx),
          source: "telegram",
          date: new Date(),
        },
      });
      await ctx.reply(confirmationText(saved), { ...HTML, reply_markup: actionsKeyboard(saved.id) });
    } catch (err) {
      console.error("Harcama kaydetme hatası:", err);
      await ctx.reply("Harcama kaydedilemedi, tekrar dener misin?");
    }
  });

  // --- Kayıt sonrası butonlar ---

  bot.callbackQuery(/^cat:(\w+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.editMessageReplyMarkup({ reply_markup: categoryKeyboard(ctx.match[1]) });
  });

  bot.callbackQuery(/^back:(\w+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.editMessageReplyMarkup({ reply_markup: actionsKeyboard(ctx.match[1]) });
  });

  bot.callbackQuery(/^set:(\w+):(\d+)$/, async (ctx) => {
    const id = ctx.match[1];
    const category = CATEGORIES[Number(ctx.match[2])];
    if (!category) {
      await ctx.answerCallbackQuery();
      return;
    }
    try {
      const updated = await prisma.expense.update({ where: { id }, data: { category: category.name } });
      await ctx.answerCallbackQuery({ text: `${category.name} olarak güncellendi` });
      await ctx.editMessageText(confirmationText(updated), { ...HTML, reply_markup: actionsKeyboard(id) });
    } catch {
      await ctx.answerCallbackQuery({ text: "Bu harcama artık yok." });
      await ctx.editMessageReplyMarkup({ reply_markup: undefined });
    }
  });

  bot.callbackQuery(/^undo:(\w+)$/, async (ctx) => {
    const id = ctx.match[1];
    const expense = await prisma.expense.findUnique({ where: { id } });
    if (!expense) {
      await ctx.answerCallbackQuery({ text: "Bu harcama zaten silinmiş." });
      await ctx.editMessageReplyMarkup({ reply_markup: undefined });
      return;
    }
    if (Date.now() - expense.createdAt.getTime() > UNDO_WINDOW_MS) {
      await ctx.answerCallbackQuery({
        text: "24 saatten eski kayıtlar buradan silinmez; web'den silebilirsin.",
        show_alert: true,
      });
      return;
    }
    await prisma.expense.delete({ where: { id } });
    await ctx.answerCallbackQuery({ text: "Silindi" });
    await ctx.editMessageText(`<s>${confirmationText(expense)}</s>\n<i>Geri alındı</i>`, HTML);
  });

  botInstance = bot;
  return bot;
}
