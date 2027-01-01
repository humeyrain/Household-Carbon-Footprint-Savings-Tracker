# Household Carbon Footprint & Savings Tracker

Erzurum’daki haneler elektrik, doğal gaz ve su tüketimlerini kaydeder. Uygulama tahmini emisyonları, kişi başına düşen miktarı, geçmiş dönemlerle farkları ve aylık hedefi gösterir. Hava koşulları karşılaştırma ve önerilerde kullanılır.

## Mevcut Windows kurulumuyla açma

1. PostgreSQL’i açık bırakın. Önceki API ve Vite terminallerini Ctrl+C ile durdurun.
2. ZIP’i ayrı bir klasöre çıkarın. Proje kökünde `start-local.cmd` dosyasını çalıştırın. İlk çalıştırmada npm paketlerinin indirilmesi için internet gerekir.
3. Başlatıcı önce bu klasördeki `backend/.env` dosyasını arar. Bulamazsa kullanıcı profilindeki `Projects/Household-Carbon-Footprint-Savings-Tracker/backend/.env` dosyasını yerinde okur. Ayar dosyasını kopyalamaz. 3000 ve 5173 portlarının boş olması gerekir.
4. API hazır olduğunda uygulama [tarayıcıda](http://localhost:5173) açılır. İki terminal açık kalmalıdır. Kapatmak için ikisinde de Ctrl+C kullanın.

Bu yöntem mevcut uygulama veritabanını kullanır. Başlatıcı SQL çalıştırmaz. Arayüzden kaydettiğiniz değişiklikler gerçek uygulama verilerine yazılır. Sunum için ayrı bir demo hesabı kullanın.

## Yeni bir bilgisayara kurulum

Node.js 24, npm ve PostgreSQL gerekir. Sunucuda yönetici hesabıyla aşağıdaki işlemleri yalnızca boş veritabanları için yapın.

1. Oturum açabilen, yönetici yetkisi olmayan `carbon_app` rolünü oluşturup parola atayın. Yöneticiye ait `carbon_tracker` ve `carbon_tracker_test` veritabanlarını oluşturun.
2. İki veritabanında da `database/migrations` altındaki 001, 002 ve 003 dosyalarını sırayla, ardından `database/seeds/001_weather_locations.sql` dosyasını çalıştırın.
3. Yalnızca `carbon_tracker` içinde `database/seeds/002_emission_factors.sql` dosyasını çalıştırın.
4. Yalnızca `carbon_tracker_test` içinde `database/tests` altındaki 001 ve 002 dosyalarını sırayla çalıştırın. Bu veritabanında örnek katsayılar kullanılır.
5. `backend/.env.example` dosyasından yerel `backend/.env` oluşturun. Veritabanı portunu ve parolayı girin. SESSION_SECRET için benzersiz rastgele bir değer üretin. Örneğin `node -p "require('crypto').randomBytes(48).toString('hex')"` komutunu kullanabilirsiniz. Gizli değerleri paylaşmayın.

Windows başlatıcısı yerine iki terminal de kullanabilirsiniz. İlk terminalde `backend`, ikincisinde `frontend` dizininde sırasıyla `npm ci` ve `npm run dev` çalıştırın. API yalnızca yerel 127.0.0.1 adresinde çalışır.

## Sunum akışı

1. Hane profilinde dört kişi ve doğal gaz bağlantısı seçin. Seçilen ayın profilini onaylayın.
2. Hesaplamayı göstermek için örnek olarak 100 kWh, 100 Sm³ ve 100 m³ girin. Bu değerler örnek test girdileridir. Raporlarda 258,98 kg CO₂e ve kişi başına 64,75 kg CO₂e beklenir.
3. Devam eden ayda 350 kg CO₂e hedefi seçin. Yaklaşık %74 kullanılır, 91,02 kg kalır. Sonuç ay bitince ve kayıtlar tamamlanınca kesinleşir.
4. Karşılaştırma için geçmiş tüketimleri olan tamamlanmış bir ay seçin. Doğal gazda geçen yılın aynı ayını, elektrik ve suda önceki üç geçerli ayı gösterin. Farklı referanslar varsa tek bir toplam fark verilmez.
5. Erzurum için ısıtma derece-gün değerini ve bir önerinin gerekçesini açın. Tahmin için internet gerekir. “Uyguladım” işareti tarayıcıda saklanır. Tüketimdeki değişim tek başına önerinin etkisini kanıtlamaz.

## Dosya rehberi

| Dizin | İçerik |
|---|---|
| backend | Express, TypeScript, PostgreSQL erişimi, Decimal.js ve iş kuralları |
| frontend | React, Vite, Chart.js ve arayüz testleri |
| database | Sıralı şema kurulumu, katsayılar ve ayrı test verileri |
| scripts | Performans ve Chromium kontrolleri |
| docs | [Doğrulama](docs/final-verification.md), [ilk gereksinimler](docs/requirements.md), [API](docs/implemented-api.md), [katsayılar](docs/emission-factors-2026.md) ve [iş bölümü planı](docs/group-responsibilities.md) |
| formal | Rodin ana modeli, animasyon projesi ve [kapsam eşleştirmesi](formal/requirements-map.md) |

İlk tasarım belgelerindeki örnek katsayılar ve taslak API için güncel karşılığı yukarıdaki bağlantılarda bulabilirsiniz. Su hesabında Birleşik Krallık verisi yaklaşık değer olarak kullanılır. Doğal gaz doğrudan yanmayla sınırlıdır. Bu sonuçlar hanenin tüm yaşam döngüsünü kapsamaz.

## Dağıtım sınırı

Yerel ders sunumu için geliştirilmiştir. Üretimde HTTPS, NODE_ENV=production ve tam bir HTTPS kökeni olarak APP_ORIGIN gerekir. Yerel ters vekil gelen X-Forwarded-Proto ve X-Forwarded-For başlıklarını güvenilir değerlerle değiştirmeli ve API dışarıdan doğrudan erişilememelidir. Dış sunucuya kurmadan önce sertifika, oturum, yedekleme ve ağ ayarlarını o ortamda doğrulayın.
