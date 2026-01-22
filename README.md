# 🎯 Sprint Poker - Story Pointing Tool

Sprint planlamalarında ekip katılımını artırmak için geliştirilmiş basit bir web uygulaması.

## Özellikler

- **İsim ile Giriş**: Sadece isim girerek sisteme dahil olma (authentication yok)
- **Gizli Oylama**: Herkes gizli şekilde story point verebilir (1, 2, 3, 5, 8, 13)
- **Sonuç Analizi**: Tüm oylar tamamlandıktan sonra:
  - Ortalama story point
  - En düşük oy + veren kişinin adı
  - En yüksek oy + veren kişinin adı
  - Toplam oy sayısı
- **Sprint Sıfırlama**: Oyları silip yeniden başlama (kullanıcılar korunur)

## Teknoloji Stack

- **Frontend + Backend**: Next.js (App Router) + TypeScript
- **Database**: SQLite (local) + Prisma ORM
- **Styling**: Tailwind CSS

## Kurulum

### 1. Bağımlılıkları yükleyin

```bash
npm install
```

### 2. Veritabanı migration'ını çalıştırın

```bash
npx prisma migrate dev
```

Bu komut aynı zamanda örnek task'ları da oluşturacaktır (seed).

### 3. Uygulamayı başlatın

```bash
npm run dev
```

Tarayıcınızda [http://localhost:3000](http://localhost:3000) adresini açın.

## Kullanım

1. **Giriş**: Ana sayfada adınızı girin ve "Başla" butonuna tıklayın
2. **Oylama**: Her task için 1-13 arasında bir story point seçin
3. **Sonuçlar**: Tüm kullanıcılar tüm task'lara oy verdikten sonra "Sonuçları Gör" butonu aktif olur
4. **Sıfırlama**: Sonuç sayfasında "Sprint Sıfırla" butonu ile oyları temizleyebilirsiniz

## Veritabanı Komutları

```bash
# Migration oluştur ve çalıştır
npm run db:migrate

# Seed data'yı yeniden yükle
npm run db:seed

# Veritabanını sıfırla
npm run db:reset
```

## Proje Yapısı

```
sprint-poker/
├── prisma/
│   ├── schema.prisma    # Veritabanı şeması
│   ├── seed.ts          # Örnek task'lar
│   └── dev.db           # SQLite veritabanı
├── src/
│   ├── app/
│   │   ├── page.tsx     # İsim giriş sayfası
│   │   ├── vote/        # Oylama sayfası
│   │   └── results/     # Sonuç sayfası
│   └── lib/
│       ├── actions.ts   # Server actions
│       └── prisma.ts    # Prisma client
└── package.json
```
