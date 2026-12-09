export interface CategoryDef {
  name: string;
  emoji: string;
  color: string;
  keywords: string[];
}

/**
 * Kategori tanımları. Bot, mesajdaki kelimeleri bu anahtar kelimelerle
 * eşleştirir (en uzun eşleşme önce). Eşleşme yoksa "Diğer" seçilir.
 * Adlar veritabanında saklandığı için mevcut adları değiştirmeyin.
 */
export const CATEGORIES: CategoryDef[] = [
  {
    name: "Market",
    emoji: "🛒",
    color: "#4f8a5b",
    keywords: [
      "market", "migros", "bim", "a101", "şok", "sok", "carrefour", "getir",
      "istegelsin", "pazar", "manav", "kasap", "bakkal", "file", "kahvaltılık",
      "deterjan", "ekmek", "su", "mandıra", "şarküteri", "fırın", "temizlik",
      "ıslak mendil", "peçete", "tuvalet kağıdı", "protein bar", "macrocenter",
    ],
  },
  {
    name: "Fatura",
    emoji: "⚡",
    color: "#c9962b",
    keywords: [
      "fatura", "faturası", "elektrik", "doğalgaz", "dogalgaz", "gaz", "iski",
      "igdas", "enerjisa", "ck", "bogazici", "aidat",
    ],
  },
  {
    name: "Kira",
    emoji: "🏠",
    color: "#5b6bb5",
    keywords: ["kira", "kirası", "ev sahibi", "kira bedeli", "depozito"],
  },
  {
    name: "İnternet",
    emoji: "🌐",
    color: "#3d8fb0",
    keywords: [
      "internet", "superonline", "türk telekom", "turk telekom", "vodafone",
      "turkcell", "fiber", "wifi", "modem", "telefon faturası", "hat",
    ],
  },
  {
    name: "Dışarıda Yemek",
    emoji: "🍽️",
    color: "#c8553d",
    keywords: [
      "yemek", "dışarıda", "restoran", "cafe", "kafe", "kahve", "starbucks",
      "yemeksepeti", "trendyol yemek", "getir yemek", "burger", "pizza", "döner",
      "kebap", "öğle yemeği", "akşam yemeği", "kahvaltı", "lokanta", "tatlı",
    ],
  },
  {
    name: "Ulaşım",
    emoji: "🚗",
    color: "#8a6bb8",
    keywords: [
      "ulaşım", "ulasim", "taksi", "uber", "bitaksi", "metro", "marmaray",
      "metrobüs", "otobüs", "akbil", "istanbulkart", "benzin", "yakıt", "mazot",
      "otopark", "hgs", "ogs", "vapur", "otoyol", "köprü", "oto yıkama", "lastik",
    ],
  },
  {
    name: "Giyim",
    emoji: "👕",
    color: "#b5658f",
    keywords: [
      "giyim", "kıyafet", "kiyafet", "elbise", "pantolon", "gömlek", "tişört",
      "mont", "kaban", "ceket", "kazak", "etek", "ayakkabı", "çanta", "çorap",
      "zara", "mango", "lcw", "lc waikiki", "koton", "defacto", "boyner", "h&m",
    ],
  },
  {
    name: "Kişisel Bakım",
    emoji: "💅",
    color: "#d98a9c",
    keywords: [
      "kişisel bakım", "bakım", "cilt bakımı", "cilt", "manikür", "pedikür",
      "kuaför", "berber", "saç", "tırnak", "parfüm", "kozmetik", "makyaj",
      "şampuan", "epilasyon", "sephora", "gratis", "watsons", "rossmann",
    ],
  },
  {
    name: "Ev & Eşya",
    emoji: "🛋️",
    color: "#8b6f4e",
    keywords: [
      "ev alışverişi", "eşya", "mobilya", "ikea", "koçtaş", "bardak", "tabak",
      "nevresim", "havlu", "elektronik", "dyson", "teknosa", "mediamarkt",
      "vatan", "beyaz eşya", "dekorasyon",
    ],
  },
  {
    name: "Eğlence & Abonelik",
    emoji: "🎟️",
    color: "#d97b2b",
    keywords: [
      "eğlence", "abonelik", "sinema", "konser", "tiyatro", "maç", "netflix",
      "spotify", "youtube", "youtube premium", "disney", "exxen", "blutv",
      "amazon prime", "icloud", "oyun", "steam", "playstation", "bowling",
    ],
  },
  {
    name: "Sağlık",
    emoji: "💊",
    color: "#3fa38a",
    keywords: [
      "sağlık", "eczane", "ilaç", "doktor", "hastane", "muayene", "diş",
      "dişçi", "tahlil", "vitamin", "lens", "gözlük",
    ],
  },
  {
    name: "Hediye",
    emoji: "🎁",
    color: "#a8476a",
    keywords: ["hediye", "doğum günü", "çiçek", "düğün", "nişan", "bağış"],
  },
  {
    name: "Seyahat",
    emoji: "🧳",
    color: "#4a9bd1",
    keywords: [
      "seyahat", "tatil", "otel", "apart", "pansiyon", "airbnb", "booking",
      "uçak", "uçak bileti", "pegasus", "thy", "tur",
    ],
  },
  {
    name: "Diğer",
    emoji: "📦",
    color: "#8c8a84",
    keywords: ["diğer", "diger", "masraf", "harcama"],
  },
];

export const CATEGORY_NAMES = CATEGORIES.map((c) => c.name);

export function getCategoryInfo(name: string): CategoryDef {
  const normalized = name.trim().toLocaleLowerCase("tr-TR");
  const found = CATEGORIES.find((c) => c.name.toLocaleLowerCase("tr-TR") === normalized);
  return found || CATEGORIES[CATEGORIES.length - 1]; // Diğer
}
