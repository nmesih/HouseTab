import { CATEGORIES, getCategoryInfo } from "../categories";

export interface ParsedExpense {
  amount: number;
  category: string;
  description: string;
  rawText: string;
}

/**
 * Kullanıcıdan gelen serbest metni (Örn: "Market 500", "Elektrik 350", "450,50 migros kahve")
 * akıllıca tutar, kategori ve açıklamaya ayrıştırır.
 */
export function parseExpenseText(text: string): ParsedExpense | null {
  if (!text || typeof text !== "string") return null;

  const trimmed = text.trim();
  if (!trimmed) return null;

  // 1. Tutar tespiti
  const tokens = trimmed.split(/\s+/);

  let amount: number | null = null;
  let amountTokenIndex = -1;

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    // Tutar olabilecek temizleme: örn "500TL", "₺500", "500tl", "350,50"
    const cleaned = token
      .replace(/[₺tlTL]/gi, "")
      .replace(/\s+/g, "")
      .trim();

    // Türkçe sayı formatı (1.250,50 veya 500,50 veya 500.50)
    let parsedNum: number | null = null;

    if (/^\d+(\.\d{3})*,\d+$/.test(cleaned)) {
      // 1.250,50 formatı
      parsedNum = parseFloat(cleaned.replace(/\./g, "").replace(",", "."));
    } else if (/^\d+(,\d+)?$/.test(cleaned)) {
      // 500 veya 500,50 formatı
      parsedNum = parseFloat(cleaned.replace(",", "."));
    } else if (/^\d+(\.\d+)?$/.test(cleaned)) {
      // 500.50 formatı
      parsedNum = parseFloat(cleaned);
    }

    if (parsedNum !== null && !isNaN(parsedNum) && parsedNum > 0) {
      amount = parsedNum;
      amountTokenIndex = i;
      break;
    }
  }

  if (amount === null) {
    return null; // Tutar bulunamadıysa geçerli bir harcama metni değildir
  }

  // Tutar kelimesi dışındaki kelimeleri toplayalım
  const textTokens = tokens.filter((_, idx) => idx !== amountTokenIndex);
  const remainingText = textTokens.join(" ").trim();
  if (!remainingText) {
    // Sadece sayı girildiyse (örn: "500") -> Kategori: Diğer
    return {
      amount,
      category: "Diğer",
      description: "",
      rawText: trimmed,
    };
  }

  // 2. Kategori Tespiti
  const normalizedRemaining = remainingText.toLocaleLowerCase("tr-TR");

  // Önce tam kelime / sözcük eşleştirmesi yapalım
  // Kelimeleri uzunluklarına göre azalan sırada sıralayalım (örn: "superonline" -> "su"'dan önce test edilmeli)
  const allKeywords: { keyword: string; category: string }[] = [];

  for (const cat of CATEGORIES) {
    // Kategori ana adını ekle
    allKeywords.push({
      keyword: cat.name.toLocaleLowerCase("tr-TR"),
      category: cat.name,
    });
    // Kategori anahtar kelimelerini ekle
    for (const kw of cat.keywords) {
      allKeywords.push({
        keyword: kw.toLocaleLowerCase("tr-TR"),
        category: cat.name,
      });
    }
  }

  // Uzunluğa göre sırala (en uzun kelimeler önce eşleşsin)
  allKeywords.sort((a, b) => b.keyword.length - a.keyword.length);

  let detectedCategory = "Diğer";

  for (const item of allKeywords) {
    // Kelime sınırı kontrolü: Başı ve sonu harf/rakam olmayan veya metin başı/sonu olan
    // Unicode harf desteği ile:
    const escaped = item.keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const wordBoundaryRegex = new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}([^\\p{L}\\p{N}]|$)`, "iu");

    if (wordBoundaryRegex.test(normalizedRemaining)) {
      detectedCategory = item.category;
      break;
    }
  }

  // 3. Açıklama oluşturma
  let description = remainingText;

  // Kalan metin yalnızca kategori adıysa ("Market 500") not tutmaya gerek yok;
  // "manikür" gibi daha özel kelimeler not olarak kalır.
  const catDef = getCategoryInfo(detectedCategory);
  if (normalizedRemaining === catDef.name.toLocaleLowerCase("tr-TR")) {
    description = "";
  }

  return {
    amount,
    category: detectedCategory,
    description: description.trim(),
    rawText: trimmed,
  };
}
