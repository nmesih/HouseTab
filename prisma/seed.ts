import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // GÜVENLİK: Bu script TÜM harcamaları siler. Gerçek veritabanında yanlışlıkla
  // çalışmasın diye açık onay ister.
  if (process.env.SEED_CONFIRM !== "TUM_VERIYI_SIL") {
    console.error(
      "⛔ Seed TÜM harcamaları silip örnek veri yükler. Yalnızca test veritabanında,\n" +
        "   bilerek çalıştırın: SEED_CONFIRM=TUM_VERIYI_SIL npm run seed"
    );
    process.exit(1);
  }

  console.log("🌱 Örnek harcama verileri yükleniyor...");

  // Eski verileri temizleyelim
  await prisma.expense.deleteMany({});

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  // Örnek harcamalar listesi (Son 3 aya yayılan)
  const sampleExpenses = [
    // Bu Ayki Harcamalar (Kasım / Mevcut Ay)
    {
      amount: 1450.5,
      category: "Market",
      description: "Migros haftalık gıda alışverişi",
      userName: "Ayşe",
      date: new Date(year, month, Math.min(now.getDate(), 5), 14, 20),
      source: "telegram",
    },
    {
      amount: 15000.0,
      category: "Kira",
      description: "Ev kirası bedeli",
      userName: "Ali",
      date: new Date(year, month, 1, 10, 0),
      source: "web",
    },
    {
      amount: 620.0,
      category: "Fatura",
      description: "Elektrik ve su faturası",
      userName: "Ayşe",
      date: new Date(year, month, 3, 11, 45),
      source: "telegram",
    },
    {
      amount: 380.0,
      category: "İnternet",
      description: "Turkcell Superonline fiber internet",
      userName: "Ali",
      date: new Date(year, month, 4, 9, 15),
      source: "web",
    },
    {
      amount: 780.0,
      category: "Dışarıda Yemek",
      description: "Hafta sonu akşam yemeği (Pizzacı)",
      userName: "Ayşe",
      date: new Date(year, month, Math.min(now.getDate(), 6), 20, 10),
      source: "telegram",
    },
    {
      amount: 340.0,
      category: "Ulaşım",
      description: "Taksi ve İstanbulkart yüklemesi",
      userName: "Ali",
      date: new Date(year, month, Math.min(now.getDate(), 6), 18, 30),
      source: "telegram",
    },
    {
      amount: 510.0,
      category: "Market",
      description: "A101 ve yerel manav alışverişi",
      userName: "Ayşe",
      date: new Date(year, month, Math.min(now.getDate(), 7), 16, 0),
      source: "web",
    },
    {
      amount: 290.0,
      category: "Dışarıda Yemek",
      description: "Starbucks kahve & tatlı",
      userName: "Ali",
      date: new Date(year, month, Math.min(now.getDate(), 7), 12, 15),
      source: "telegram",
    },
    {
      amount: 215.0,
      category: "Diğer",
      description: "Eczane ve kişisel bakım",
      userName: "Ayşe",
      date: new Date(year, month, Math.min(now.getDate(), 7), 13, 0),
      source: "telegram",
    },

    // Geçen Ayki Harcamalar (Önceki Ay)
    {
      amount: 15000.0,
      category: "Kira",
      description: "Ev kirası",
      userName: "Ali",
      date: new Date(year, month - 1, 1, 10, 0),
      source: "web",
    },
    {
      amount: 4200.0,
      category: "Market",
      description: "Aylık toplu market & gıda",
      userName: "Ayşe",
      date: new Date(year, month - 1, 8, 15, 30),
      source: "web",
    },
    {
      amount: 590.0,
      category: "Fatura",
      description: "Elektrik & Gaz faturası",
      userName: "Ali",
      date: new Date(year, month - 1, 12, 11, 0),
      source: "telegram",
    },
    {
      amount: 380.0,
      category: "İnternet",
      description: "Fiber internet faturası",
      userName: "Ayşe",
      date: new Date(year, month - 1, 5, 14, 0),
      source: "web",
    },
    {
      amount: 2150.0,
      category: "Dışarıda Yemek",
      description: "Doğum günü yemeği ve kafeler",
      userName: "Ali",
      date: new Date(year, month - 1, 18, 20, 0),
      source: "telegram",
    },
    {
      amount: 850.0,
      category: "Ulaşım",
      description: "Araç yakıtı (Opet)",
      userName: "Ayşe",
      date: new Date(year, month - 1, 20, 17, 45),
      source: "telegram",
    },
    {
      amount: 650.0,
      category: "Diğer",
      description: "Ev dekorasyon ve mutfak gereçleri",
      userName: "Ayşe",
      date: new Date(year, month - 1, 25, 16, 20),
      source: "web",
    },

    // 2 Ay Önceki Harcamalar
    {
      amount: 15000.0,
      category: "Kira",
      description: "Ev kirası",
      userName: "Ali",
      date: new Date(year, month - 2, 1, 10, 0),
      source: "web",
    },
    {
      amount: 3850.0,
      category: "Market",
      description: "Market alışverişleri",
      userName: "Ayşe",
      date: new Date(year, month - 2, 10, 14, 0),
      source: "telegram",
    },
    {
      amount: 540.0,
      category: "Fatura",
      description: "Doğalgaz & Su",
      userName: "Ayşe",
      date: new Date(year, month - 2, 15, 12, 0),
      source: "web",
    },
    {
      amount: 1750.0,
      category: "Dışarıda Yemek",
      description: "Dışarıda yemekler ve kahveler",
      userName: "Ali",
      date: new Date(year, month - 2, 22, 21, 0),
      source: "telegram",
    },
    {
      amount: 920.0,
      category: "Ulaşım",
      description: "Benzin ve feribot bileti",
      userName: "Ayşe",
      date: new Date(year, month - 2, 14, 9, 30),
      source: "web",
    },
  ];

  for (const exp of sampleExpenses) {
    await prisma.expense.create({ data: exp });
  }

  console.log(`✅ ${sampleExpenses.length} adet örnek harcama başarıyla eklendi!`);
}

main()
  .catch((e) => {
    console.error("Seed hatası:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
