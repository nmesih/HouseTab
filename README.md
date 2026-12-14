# 🏠 HouseTab — EvdekiHesap

İki kişilik ortak ev bütçesi. Harcamaları web ekranından ya da isteğe bağlı bir Telegram botuna `Market 500` yazarak girersiniz. Uygulama aylık/yıllık raporu, kategori dağılımını ve "kim kime ne kadar borçlu" hesabını çıkarır.

**Her şey kendi bilgisayarınızda çalışır.** Hesap açmanız, bir sunucu kiralamanız ya da verilerinizi bir yere yüklemeniz gerekmez. Harcamalar proje klasöründeki tek bir dosyada (`prisma/data.db`) durur.

---

## Kurulum

Gerekenler: [Node.js](https://nodejs.org) (önerilen: 22 veya 24 LTS; en az 20.6) ve [Git](https://git-scm.com). Git kurmak istemiyorsanız GitHub'da **Code → Download ZIP** ile indirebilirsiniz; klasörün adı `HouseTab-main` olur.

Kurulu olup olmadığını `node -v` ve `git --version` komutlarıyla kontrol edebilirsiniz.

**Windows kullanıcıları:** Komutları PowerShell yerine **Komut İstemi** (cmd) penceresinde çalıştırın. Node.js'i yeni kurduysanız açık pencereyi kapatıp yenisini açın.

```bash
git clone https://github.com/nmesih/HouseTab.git
cd HouseTab
npm install
npm run setup
```

`npm run setup` size şunları sorar:

1. İki kişinin adı
2. Bir giriş şifresi (en az 12 karakter)
3. Telegram botunu kurmak isteyip istemediğiniz (isteğe bağlı, sonra da eklenebilir)

Gizli anahtarları kendisi üretir, veritabanını hazırlar ve uygulamayı derler.

`npm install` sırasında görünen `deprecated`, `Update available` (Prisma, npm) ve `allowScripts` satırları uyarıdır, hata değildir. `npm audit fix --force` çalıştırmayın; projeyi bozabilir.

## Kullanım

```bash
npm start
```

Tarayıcıda **http://localhost:3000** adresini açıp şifrenizle girin. Kapatmak için terminalde `Ctrl+C`.

**Telefondan kullanmak:** Telefon ve bilgisayar aynı Wi-Fi'deyken telefonun tarayıcısında `http://<bilgisayarın-yerel-IP'si>:3000` adresini açın (ör. `http://192.168.1.20:3000`). Safari'de Paylaş → *Ana Ekrana Ekle* ile uygulama gibi açılır. Yerel IP'nizi macOS'ta *Sistem Ayarları → Wi-Fi → Ayrıntılar*, Windows'ta `ipconfig` komutuyla bulabilirsiniz.

## Telegram botu (isteğe bağlı)

Kurulumda Telegram adımını doldurduysanız, ikinci bir terminalde:

```bash
npm run bot
```

Bot, bu komut açık kaldığı sürece cevap verir. Bilgisayar kapalıyken yazdığınız mesajlar kaybolmaz; bot 24 saat içinde açılırsa hepsini işler.

Bota yazabilecekleriniz:

| Mesaj | Ne yapar |
| --- | --- |
| `Market 500` | 500 ₺ Market harcaması kaydeder |
| `350 taksi kadıköy` | 350 ₺ Ulaşım, açıklamasıyla |
| `Elektrik 380` | 380 ₺ Fatura |
| `/ozet` | Bu ayın özeti |
| `/rapor`, `/rapor gecen` | Bu ayın / geçen ayın analizi |
| `/son` | Son 5 harcama |
| `/ben` | Kimin adına kaydettiğiniz |
| `/yardim` | Yardım |

Her kayıttan sonra "Kategoriyi değiştir" ve "Geri al" butonları çıkar. Bot çalışıyorsa her ayın 1'inde saat 09:00'dan sonra geçen ayın raporunu iki kişiye de gönderir (o gün kapalıysa, ay içinde ilk açıldığında).

**Botu sonradan eklemek:** `npm run setup` komutunu yeniden çalıştırın ("Baştan oluşturulsun mu?" sorusuna *e* deyin). Harcamalarınız silinmez.

## Özellikler

- **Özet:** Bu ayın toplamı, kişi başı dağılım, kategori çubukları, son harcamalar
- **Aylık rapor:** Geçen aya göre değişim, kategori artış/azalışları, 3 aylık ortalama, ay sonu tahmini, yazdırma/PDF görünümü
- **Yıllık rapor:** 12 aylık trend, kategori oranları, kimin ne kadar harcadığı
- **Hesap eşitleme:** "Ali, Ayşe'ye 1.250 ₺ gönderirse hesap eşitlenir"
- **14 kategori:** Market, Fatura, Kira, İnternet, Dışarıda Yemek, Ulaşım, Giyim, Kişisel Bakım, Ev & Eşya, Eğlence & Abonelik, Sağlık, Hediye, Seyahat, Diğer. Anahtar kelimeler `src/lib/categories.ts` içinde.
- Harcamaya dokununca düzenleme/silme, karanlık mod, telefona uygun arayüz

## Verileriniz

- Tüm harcamalar `prisma/data.db` dosyasındadır. **Yedek almak için bu dosyayı kopyalamanız yeterli.**
- Ayarlarınız ve şifreniz `.env` dosyasındadır. Bu dosyayı kimseyle paylaşmayın.
- İkisi de `.gitignore`'dadır; projeyi fork'layıp değişiklik gönderseniz bile repoya girmezler.

## Güncelleme

```bash
git pull
npm install
npm run setup
```

Son adımda "Baştan oluşturulsun mu?" sorusuna *H* derseniz ayarlarınız korunur; yalnızca veritabanı güncellenir ve uygulama yeniden derlenir.

## Güvenlik

- Tüm sayfalar ve API'ler oturum ister. Oturum çerezi `AUTH_SECRET` ile imzalanır; bu değeri değiştirmek tüm cihazlardaki oturumları kapatır. Hatalı şifre denemeleri sınırlandırılır.
- Bot yalnızca `ALLOWED_TELEGRAM_USER_IDS` listesindeki Telegram ID'lerine cevap verir, başkalarına hiç yanıt vermez. Kimin adına kayıt yapılacağı ID'den belirlenir. Bot yalnızca özel sohbette çalışır.
- `npm start` uygulamayı yerel ağınıza da açar (telefondan erişim için). Ortak bir Wi-Fi'de (kafe, ofis) çalıştırıyorsanız bunu göz önünde bulundurun; şifre yine de gereklidir.

## Örnek veri

Denemek için boş bir kurulumda örnek harcamalar yükleyebilirsiniz. **Dikkat: bu komut mevcut tüm harcamaları siler.**

```bash
SEED_CONFIRM=TUM_VERIYI_SIL npm run seed
```

## Geliştirme

```bash
npm run dev          # http://localhost:3000, değişiklikler anında yansır
npm run test:parser  # "Market 500" çözümleyici testleri
```

Teknolojiler: Next.js 14, React, Tailwind CSS, Prisma + SQLite, grammY (Telegram), Recharts.

```
prisma/schema.prisma          Veritabanı şeması
scripts/setup.mjs             Kurulum sihirbazı
src/app/                      Sayfalar (özet, aylık, yıllık, giriş) ve API'ler
src/components/               Arayüz bileşenleri
src/lib/                      Analiz, kategoriler, para/saat yardımcıları, oturum
src/lib/telegram/             Bot ve "Market 500" çözümleyicisi
src/scripts/telegram-poll.ts  Botu bu bilgisayarda çalıştıran komut (npm run bot)
```

## Lisans

[MIT](LICENSE)
