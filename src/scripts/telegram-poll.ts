import { existsSync, readFileSync, writeFileSync } from "fs";
import { getTelegramBot } from "../lib/telegram/bot";
import { getAllowedTelegramUsers } from "../lib/telegram/access";
import { analysisToTelegramHtml, computeAnalysis } from "../lib/analysis";
import { istanbulParts } from "../lib/time";

/**
 * Telegram botunu bu bilgisayarda çalıştırır (long polling).
 * İnternete açık bir adres, webhook veya sunucu gerekmez; bot yalnızca bu
 * komut çalışırken cevap verir.
 *
 * Aylık rapor: Her ayın ilk günü saat 09:00'dan sonra (bilgisayar kapalıysa
 * ay içinde bot ilk açıldığında) geçen ayın raporunu izinli kişilere gönderir.
 */

const STATE_FILE = ".bot-state.json";
const CHECK_EVERY_MS = 60 * 60 * 1000; // saatte bir
const REPORT_HOUR = 9;

type State = { lastReportedMonth?: string };

function monthKey(year: number, month: number) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

function previousMonth(): { year: number; month: number } {
  const now = istanbulParts();
  const idx = now.year * 12 + (now.month - 1) - 1;
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
}

function readState(): State | null {
  if (!existsSync(STATE_FILE)) return null;
  try {
    return JSON.parse(readFileSync(STATE_FILE, "utf8"));
  } catch {
    return null;
  }
}

function writeState(state: State) {
  writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

async function maybeSendMonthlyReport(bot: NonNullable<ReturnType<typeof getTelegramBot>>) {
  const { year, month } = previousMonth();
  const key = monthKey(year, month);
  const state = readState();

  // İlk çalıştırmada geçmiş ayın raporunu hemen göndermeyelim; bir sonraki aydan başlasın.
  if (!state) {
    writeState({ lastReportedMonth: key });
    return;
  }
  if (state.lastReportedMonth === key) return;

  const istanbulHour = (new Date().getUTCHours() + 3) % 24;
  if (istanbulParts().day === 1 && istanbulHour < REPORT_HOUR) return;

  const recipients = Array.from(getAllowedTelegramUsers().keys());
  if (recipients.length === 0) return;

  const text = analysisToTelegramHtml(await computeAnalysis(year, month));
  let sent = 0;
  for (const id of recipients) {
    try {
      await bot.api.sendMessage(Number(id), text, { parse_mode: "HTML" });
      sent++;
    } catch (err) {
      console.error(`Aylık rapor gönderilemedi (id=${id}):`, err);
    }
  }
  if (sent > 0) {
    writeState({ lastReportedMonth: key });
    console.log(`📊 ${key} aylık raporu ${sent} kişiye gönderildi.`);
  }
}

async function main() {
  console.log("🤖 Telegram botu başlatılıyor...");

  const bot = getTelegramBot();
  if (!bot) {
    console.error("❌ TELEGRAM_BOT_TOKEN tanımlı değil.");
    console.log("💡 `npm run setup` komutunu yeniden çalıştırıp Telegram adımında token'ı girin,");
    console.log("   ya da .env dosyasındaki TELEGRAM_BOT_TOKEN satırını doldurun.");
    process.exit(1);
  }

  if (getAllowedTelegramUsers().size === 0) {
    console.error("❌ ALLOWED_TELEGRAM_USER_IDS boş: bot kimseye cevap vermez.");
    console.log('💡 .env örneği: ALLOWED_TELEGRAM_USER_IDS="111111111:Ayşe,222222222:Ali"');
    process.exit(1);
  }

  try {
    const me = await bot.api.getMe();
    // Daha önce bir webhook kurulduysa polling çalışmaz; temizleyelim.
    await bot.api.deleteWebhook();
    console.log(`✅ @${me.username} bağlandı. Telegram'da "Market 500" yazmayı deneyin.`);
    console.log("   Bot bu pencere açık kaldığı sürece çalışır. Kapatmak için Ctrl+C.");
    console.log("--------------------------------------------------");

    const runReport = () =>
      maybeSendMonthlyReport(bot).catch((err) => console.error("Aylık rapor hatası:", err));
    runReport();
    setInterval(runReport, CHECK_EVERY_MS);

    await bot.start();
  } catch (err: any) {
    console.error("❌ Bot çalışırken hata oluştu:", err?.message || err);
    process.exit(1);
  }
}

main();
