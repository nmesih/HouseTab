import { parseExpenseText } from "../lib/telegram/parser";

const testCases = [
  { input: "Market 500", expectedCat: "Market", expectedAmt: 500 },
  { input: "Elektrik 350", expectedCat: "Fatura", expectedAmt: 350 },
  { input: "350 Elektrik faturası", expectedCat: "Fatura", expectedAmt: 350 },
  { input: "500 migros kahvaltılık", expectedCat: "Market", expectedAmt: 500 },
  { input: "Starbucks 180 kahve", expectedCat: "Dışarıda Yemek", expectedAmt: 180 },
  { input: "350,50 taksi kadikoy", expectedCat: "Ulaşım", expectedAmt: 350.5 },
  { input: "Kira 15000", expectedCat: "Kira", expectedAmt: 15000 },
  { input: "superonline 380", expectedCat: "İnternet", expectedAmt: 380 },
  { input: "120 eczane ağrı kesici", expectedCat: "Sağlık", expectedAmt: 120 },
  { input: "1350 manikür", expectedCat: "Kişisel Bakım", expectedAmt: 1350 },
  { input: "879 giyim zara", expectedCat: "Giyim", expectedAmt: 879 },
  { input: "2000 bardak ikea", expectedCat: "Ev & Eşya", expectedAmt: 2000 },
  { input: "1150 maç bileti", expectedCat: "Eğlence & Abonelik", expectedAmt: 1150 },
  { input: "1657 hediye", expectedCat: "Hediye", expectedAmt: 1657 },
  { input: "945 bursa apart", expectedCat: "Seyahat", expectedAmt: 945 },
  { input: "su faturası 210", expectedCat: "Fatura", expectedAmt: 210 },
  { input: "625 hepsiburada", expectedCat: "Diğer", expectedAmt: 625 },
  { input: "merhaba nasılsın", expectedNull: true },
];

console.log("🧪 Telegram Metin Ayrıştırıcısı Test Ediliyor...\n");

let passed = 0;

for (const tc of testCases) {
  const res = parseExpenseText(tc.input);

  if (tc.expectedNull) {
    if (res === null) {
      console.log(`✅ [GEÇTİ] "${tc.input}" -> null (Doğru şekilde harcama olmadığı anlaşıldı)`);
      passed++;
    } else {
      console.error(`❌ [BAŞARISIZ] "${tc.input}" null bekleniyordu ama parsed:`, res);
    }
    continue;
  }

  if (!res) {
    console.error(`❌ [BAŞARISIZ] "${tc.input}" çözümlenemedi!`);
    continue;
  }

  const catMatch = res.category === tc.expectedCat;
  const amtMatch = res.amount === tc.expectedAmt;

  if (catMatch && amtMatch) {
    console.log(
      `✅ [GEÇTİ] "${tc.input}" -> Tutar: ${res.amount} ₺, Kategori: ${res.category}${
        res.description ? `, Açıklama: "${res.description}"` : ""
      }`
    );
    passed++;
  } else {
    console.error(
      `❌ [BAŞARISIZ] "${tc.input}" Beklenen: ${tc.expectedCat} / ${tc.expectedAmt}, Elde Edilen: ${res.category} / ${res.amount}`
    );
  }
}

console.log(`\n🎉 Toplam ${passed}/${testCases.length} test başarıyla geçti!`);
if (passed !== testCases.length) {
  process.exit(1);
}
