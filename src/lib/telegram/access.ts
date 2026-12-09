/**
 * Telegram erişim listesi.
 *
 * ALLOWED_TELEGRAM_USER_IDS="111111111:Ayşe,222222222:Ali"
 *
 * Yalnızca bu listedeki Telegram kullanıcı ID'leri botu kullanabilir; her ID
 * sabit olarak bir kişiye bağlıdır. Liste boşsa bot herkesi reddeder
 * (fail-closed). Telegram ID'si değiştirilemez ve taklit edilemez; ad ve
 * kullanıcı adı ise herkes tarafından değiştirilebildiği için kullanılmaz.
 */
export function getAllowedTelegramUsers(): Map<string, string> {
  const raw = process.env.ALLOWED_TELEGRAM_USER_IDS || "";
  const map = new Map<string, string>();

  for (const entry of raw.split(",")) {
    const [id, name] = entry.split(":").map((s) => s?.trim());
    if (!id || !/^\d+$/.test(id) || !name) continue;
    map.set(id, name);
  }

  return map;
}
