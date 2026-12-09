#!/usr/bin/env node
/**
 * EvdekiHesap kurulum sihirbazı:  npm run setup
 *
 * .env dosyasını oluşturur (gizli anahtarları kendisi üretir), veritabanı
 * dosyasını hazırlar ve uygulamayı derler. İstediğiniz zaman yeniden
 * çalıştırabilirsiniz; harcamalarınız silinmez.
 */
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import readline from "node:readline";

const ENV_FILE = ".env";
const MIN_PASSWORD_LENGTH = 12;

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 20 || (major === 20 && minor < 6)) {
  console.error(`❌ Node.js 20.6 veya üstü gerekli (sizdeki: ${process.versions.node}).`);
  console.error("   https://nodejs.org adresinden LTS sürümünü kurup tekrar deneyin.");
  process.exit(1);
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
let muted = false;
rl._writeToOutput = (s) => {
  if (!muted) rl.output.write(s);
  else if (s.includes("\n")) rl.output.write("\n");
};

function ask(question, { def = "", hidden = false } = {}) {
  return new Promise((resolve) => {
    const suffix = def ? ` [${def}]` : "";
    rl.output.write(`${question}${suffix}: `);
    muted = hidden;
    rl.question("", (answer) => {
      muted = false;
      resolve(answer.trim() || def);
    });
  });
}

async function yesNo(question, def = false) {
  const answer = (await ask(`${question} (${def ? "E/h" : "e/H"})`)).toLowerCase();
  if (!answer) return def;
  return answer.startsWith("e") || answer.startsWith("y");
}

// .env içinde güvenle yazılamayan karakterler (tırnak, ters bölü, $ ve satır sonu)
const UNSAFE = /["\\$\n\r]/;

async function askName(label, def) {
  while (true) {
    const name = await ask(label, { def });
    if (!name) continue;
    if (UNSAFE.test(name) || name.includes(",") || name.includes(":")) {
      console.log('   İsimde " \\ $ , : karakterleri kullanılamaz.');
      continue;
    }
    return name;
  }
}

async function askPassword() {
  console.log(`\nGiriş şifresi: en az ${MIN_PASSWORD_LENGTH} karakter.`);
  console.log('Akılda kalan birkaç kelime iyi bir seçimdir, ör. "mavi-kedi-balkon-çay".');
  while (true) {
    const pw = await ask("Şifre (yazarken görünmez)", { hidden: true });
    if (pw.length < MIN_PASSWORD_LENGTH) {
      console.log(`   En az ${MIN_PASSWORD_LENGTH} karakter olmalı.`);
      continue;
    }
    if (UNSAFE.test(pw)) {
      console.log('   Şifrede " \\ ve $ karakterleri kullanılamaz.');
      continue;
    }
    const again = await ask("Şifre (tekrar)", { hidden: true });
    if (pw !== again) {
      console.log("   Şifreler aynı değil, tekrar deneyin.");
      continue;
    }
    return pw;
  }
}

async function askTelegram(p1, p2) {
  console.log("\n— Telegram botu (isteğe bağlı) —");
  console.log('Telegram\'dan "Market 500" yazarak harcama girmenizi sağlar.');
  console.log("Bot, bilgisayarınızda `npm run bot` açıkken çalışır. Sonra da eklenebilir.");
  if (!(await yesNo("Şimdi kurmak ister misiniz?"))) return { token: "", ids: "" };

  console.log("\n1) Telegram'da @BotFather'a /newbot yazın, adımları izleyin ve verdiği token'ı kopyalayın.");
  let token = "";
  while (!/^\d+:[A-Za-z0-9_-]{20,}$/.test(token)) {
    token = await ask("Bot token");
    if (!token) return { token: "", ids: "" };
    if (!/^\d+:[A-Za-z0-9_-]{20,}$/.test(token)) console.log("   Bu bir bot token'ına benzemiyor (örn. 123456789:AA...).");
  }

  console.log("\n2) Her kişi Telegram'da @userinfobot'a /start yazıp kendi sayısal ID'sini öğrensin.");
  console.log("   Bot yalnızca bu ID'lere cevap verir. Telegram kullanmayan kişi için boş bırakın.");
  const entries = [];
  for (const name of [p1, p2]) {
    while (true) {
      const id = await ask(`${name} için Telegram ID`);
      if (!id) break;
      if (/^\d+$/.test(id)) {
        entries.push(`${id}:${name}`);
        break;
      }
      console.log("   ID yalnızca rakamlardan oluşur.");
    }
  }
  if (entries.length === 0) console.log("   ID girilmedi: bot kimseye cevap vermeyecek. .env'den sonra ekleyebilirsiniz.");
  return { token, ids: entries.join(",") };
}

function writeEnv({ p1, p2, password, token, ids }) {
  const content = `# EvdekiHesap ayarları — \`npm run setup\` ile oluşturuldu.
# Bu dosya gizlidir: kimseyle paylaşmayın, repoya eklemeyin.

# Veritabanı dosyası (prisma/data.db). Yedek almak için bu dosyayı kopyalayın.
DATABASE_URL="file:./data.db"

# Kişiler
NEXT_PUBLIC_PARTNER_1_NAME="${p1}"
NEXT_PUBLIC_PARTNER_2_NAME="${p2}"

# Web girişi
APP_PASSWORD="${password}"
# Oturum çerezlerini imzalar. Değiştirirseniz tüm cihazlarda oturum kapanır.
AUTH_SECRET="${randomBytes(32).toString("hex")}"

# Telegram (isteğe bağlı). Boşsa bot kapalıdır.
TELEGRAM_BOT_TOKEN="${token}"
# "TelegramID:İsim" biçiminde, virgülle. İsimler yukarıdaki kişi adlarıyla aynı olmalı.
ALLOWED_TELEGRAM_USER_IDS="${ids}"
`;
  writeFileSync(ENV_FILE, content, { mode: 0o600 });
}

function run(cmd, label) {
  console.log(`\n▶ ${label}...`);
  try {
    execSync(cmd, { stdio: "inherit" });
  } catch {
    console.error(`\n❌ "${label}" adımı başarısız oldu. Yukarıdaki hataya bakın; düzelttikten sonra \`npm run setup\` ile devam edebilirsiniz.`);
    process.exit(1);
  }
}

async function main() {
  console.log("🏠 EvdekiHesap kurulumu\n");

  let configure = true;
  if (existsSync(ENV_FILE)) {
    configure = await yesNo("Ayarlar zaten var (.env). Baştan oluşturulsun mu? Harcamalar silinmez.");
  }

  let hasTelegram = false;
  if (configure) {
    const p1 = await askName("Birinci kişinin adı", "Ayşe");
    let p2 = await askName("İkinci kişinin adı", "Ali");
    while (p2 === p1) {
      console.log("   İki kişinin adı farklı olmalı.");
      p2 = await askName("İkinci kişinin adı", "");
    }
    const password = await askPassword();
    const tg = await askTelegram(p1, p2);
    hasTelegram = !!tg.token;
    writeEnv({ p1, p2, password, ...tg });
    console.log("\n✅ Ayarlar .env dosyasına kaydedildi.");
  }
  rl.close();

  run("npx prisma db push --skip-generate", "Veritabanı hazırlanıyor");
  run("npm run build", "Uygulama derleniyor (1-2 dakika sürebilir)");

  console.log(`
🎉 Kurulum tamam!

  Uygulamayı açmak için:   npm start
  Sonra tarayıcıda:        http://localhost:3000
${hasTelegram ? "  Telegram botu için (ikinci bir terminalde):   npm run bot\n" : ""}
  Not: Kişi adlarını veya ayarları değiştirirseniz \`npm run setup\` komutunu
  yeniden çalıştırın (uygulama yeniden derlenir, harcamalar silinmez).
`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
