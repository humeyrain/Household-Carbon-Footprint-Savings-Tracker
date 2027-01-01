# 1 Ocak 2027 · Hava tahmini güncellemesi

Yerel PostgreSQL test veritabanı ve canlı Open-Meteo ile 161 sunucu ve 161 arayüz testi geçti. Arayüz lint kontrolü ve iki derleme başarılı oldu. 29 Aralık sonuçları önceki sürüme aittir.

Render isteği HTTP 429 aldığında, geçerli tahmin yoksa tarayıcı Erzurum merkezinin sabit koordinatlarıyla Open-Meteo'ya başvurur. Tarayıcı üzerinden gelen veriler sunucuda kontrol edilir ve sadece o isteğin yanıtında kullanılır. Ortak veritabanına yazılmaz. Tarayıcı sağlayıcıya bağlanırken kullanıcının IP adresi sağlayıcı tarafından görülebilir. Profil, parola ve uygulama çerezleri sağlayıcıya gönderilmez.

Yayın denemesinde 1–3 Ocak için 3 gün, 72 saat ve örnek haneye yönelik 4 öneri doğrulandı. Öneri sayısı koşullara bağlıdır. Yerel Chromium testinde ana sunucu yanıtı süresi geçmiş olarak canlandırıldı ve gerçek sağlayıcı yanıtı test aracından tarayıcıya aktarıldı. Açık panel tahminin süresi dolduğunda yeni veri ister. İnternet veya sağlayıcı erişilemezse eski tahmin ve önerileri gizler. Açık panel geçersiz sonuçtan sonra bir dakika içinde yeniden dener. Yayın deposu sürümü ecbe2f6. Bu yerel pakette Windows başlatıcısı değişmedi.

---

# Son doğrulama · 29 Aralık 2026

**Kapsam** — Yerel ders sunumu için paketlenen sürüm. Linux ortamında Node.js 24.24.0, PostgreSQL 19.0, Vite 8.4.1, Vitest 5.1.2 ve Chromium kullanıldı. Uygulama ve test veritabanları bu çalışma için ayrı oluşturuldu. Öğrencinin bilgisayarına veya GitHub deposuna yazılmadı.

## Ölçülen sonuçlar

| Denetim | Sonuç |
|---|---|
| Backend | 21 dosyada 158 test geçti. TypeScript ve derleme başarılı. |
| Frontend | 20 dosyada 159 test geçti. ESLint, TypeScript ve üretim derlemesi başarılı. |
| Test toplamı | 317 geçti, 0 başarısız, 0 atlanan. Kapsam ölçümündeki 116 birim testi bu sayıya dahildir. |
| PostgreSQL | İki temiz kurulumda sınırlı rol denetlendi. Test şemasında 11 tablo ve 12 SQL doğrulaması geçti. |
| API | 28 ayrı HTTP yöntemi ve yol birleşimi için en az bir başarılı yanıt gözlendi. |
| Hava | Canlı testler etkinleştirildi. Ocak 2025 arşivi, üç gün ve 72 saatlik tahmin, tahmin önerileri ve veritabanı hazırlığı geçti. Sonraki çağrılarda önbellek kullanılabilir. |
| Tarayıcı | 360, 768 ve 1440 pikselde 13’er görünüm. 39 görünüm kontrolü geçti. Klavyeyle giriş, üç grafik kaynağı, öneri işareti, hedef güncelleme ve yenileme, silmeyi iptal etme ve çıkış denendi. |
| Başlatma | Vite üzerinden 5173 portundaki /api/health/ready isteğine 3000 portundaki Express uygulaması READY döndürdü. |
| Bağımlılıklar | İki npm audit raporunda da bilinen açık sayısı 0. Sonuç tarama anıyla sınırlıdır. |
| Üretim ayarı | Düz HTTP reddedildi. Yerel vekilden HTTPS bilgisiyle yapılan oturum açmada Secure, HttpOnly ve SameSite=Lax doğrulandı. Render üzerindeki HTTPS doğrulaması aşağıda yer alıyor. |

### Örnek hane ve hassasiyet

Dört kişi ve her kaynaktan 100 birim için uygulama katsayılarıyla sonuçlar 46,20 + 193,65 + 19,13 = 258,98 kg CO₂e oldu. Kişi başına 64,75 kg hesaplandı. 350 kg sınırında %74 ve 91,02 kg kalan değerleri doğrulandı. İç toplam 258,983691 kg olduğu için 258,980 kg sınırının üstünde ve 258,984 kg sınırının altındadır. İki durumda da yuvarlanmış yüzde 100 olur. İlerleme açıklaması artık tam değerle belirlenir. Ay kapanana kadar nihai durum beklemededir.

### Performans

100 örnek hesap, 2.400 aylık profil ve 7.200 tüketim kaydı kullanıldı. 10 eşzamanlı oturum ve 100 ısınma isteğinden sonra 1.000 adet 12 aylık rapor isteğinin tamamı iki saniyeden kısa sürdü. Hedef en az %95 idi. Ortanca 28,37 ms, 95. yüzdelik 54,12 ms ve en yüksek süre 174,12 ms oldu. Dış servis isteği sayısı sıfırdı. Ölçüm yerel API ve veritabanını kapsar. Deney hesapları ve eklenen sentetik hava kayıtları temizlendi.

### Backend birim testlerinin kapsamı

| Modül | Satır | Karar dalı |
|---|---:|---:|
| Emisyon | %97,43 | %91,89 |
| Öneri motoru | %96,61 | %92,77 |
| Karşılaştırma | %95,83 | %95,95 |
| Tasarruf | %92,50 | %97,67 |
| Hedef durumu ve ilerleme | %94,73 | %93,93 |
| Isıtma derece-gün | %90,90 | %84,21 |

V8 ile birim testlerinin yüklediği dosyalarda toplam satır kapsamı %91,51 ve dal kapsamı %89,96 oldu. Bunlar tüm uygulamanın kapsamı değildir. İlk test planındaki çekirdek modül başına %80 önerisi tabloda sağlandı.

## Gereksinimlerin doğrulama eşleştirmesi

| Kod | Kontrol ve kanıt |
|---|---|
| FR-01–02 | auth.integration, AuthPages, AuthProvider ve tarayıcıda oturum açma, çıkış |
| FR-03–04 | household-consumption.integration ve HouseholdForm ile genel ve aylık hane ayrımı |
| FR-05–09 | Üç kaynak, kayıt ekleme, kendi kaydını okuma, güncelleme ve silme. ConsumptionPage ve veritabanı testleri |
| FR-10–12 | emission, reports.integration ve ReportPanels ile toplam, kişi başı, eksik veri, sıfır ve uygulanamayan kaynak |
| FR-13 | ConsumptionHistory, ReportPanels, reports.integration ve tarayıcıda grafik kaynağı değiştirme |
| FR-14 | comparison ve weather-comparison.integration ile referanslar ve farklı ay uzunlukları |
| FR-15 | advice ve WeatherAdvicePanels ile eşik, gerekçe, hane koşulları ve öneri tekrarı |
| FR-16–17 | FutureGoals, goal, GoalSavingsPanels ve advice-goals-savings.integration ile açık, gelecek ve kapalı aylar |
| FR-18–19 | Hesaplar arası veri yalıtımı, account-deletion.integration, oturum iptali ve silmeyi iptal etme |
| FR-20 | reports.integration, ReportPanels ve raporlardaki açılır katsayı, kaynak ve yöntem açıklamaları |
| FR-21–22 | weather-live.integration, weather-data ve hdd ile arşiv, veri bütünlüğü ve eşikler |
| FR-23 | comparison, weather-comparison.integration ve advice ile ısıtma ihtiyacı ve tüketim yorumları |
| FR-24–25 | weather-live.integration, WeatherAdvicePanels ve advice ile tahmin, geçerlilik ve kaynak |
| NFR-01 | Yukarıdaki kontrollü performans deneyi |
| NFR-02–03 | password, security, auth.integration, production-transport ve sahiplik denetimleri |
| NFR-04–05 | SQL kısıtları, validation, emission, Decimal.js ve örnek hane |
| NFR-06–07 | Türkçe alan adları, hata ve form testleri, üç ekran genişliği. Bağımsız kullanıcı araştırması yapılmadı. |
| NFR-08 | Modüler sunucu klasörleri, tip denetimi, kod biçimi ve doküman incelemesi |
| NFR-09–10 | İşlemler, silme, veri yalıtımı ve ortak referansların korunması. Tüm arıza türleri simüle edilmedi. |
| NFR-11 | Hava sağlayıcısı cevapları, eksik veri ve normal raporda dış istek olmaması |
| NFR-12 | Yerel oturum ve istek testleri. Yayın denemesi aşağıda kayıtlıdır. |

İlk test planında 29 işlem öngörülmüştü. API-03 için ayrı /auth/csrf yolu uygulanmadı. Durum değiştiren isteklerde özel X-Carbon-Request başlığı zorunludur ve Origin mevcutsa izin verilen kökenle eşleştirilir. [Güncel sözleşme](implemented-api.md) geçerlidir. Bu tablo planın her manuel senaryosunun tek tek uygulandığı anlamına gelmez.

## Rodin

Ana modelde M0–M5 için sırasıyla 9, 43, 11, 37, 55 ve 32 yükümlülük var. 187 yükümlülüğün adları kayıtlı sonuçlarla eşleşti ve tamamının güven değeri 1000. İki projenin XML dosyaları okundu. Animasyon kopyası ayrı tutuldu. Sonraki temiz Rodin 3.9 çalıştırmasında 187 yükümlülüğün tamamı yeniden ispatlandı. Model kaynakları teslim paketiyle birebir eşleşti. [Çalıştırma bilgileri](rodin/Dogrulama.md) ve [ispat listesi](rodin/Sonuclar.csv) ektedir. ProB animasyonu yeniden doğrulanmadı. Bu kayıtlar TypeScript uygulamasının matematiksel doğruluğunu kanıtlamaz.

## Windows ve Render doğrulaması · 29 Aralık 2026

**Windows** — Proje sahibi, CarbonTracker_Final.zip için Windows başlatıcısının PASS sonucunu bildirdi. Denetim start-local.cmd ile API ve PostgreSQL hazırlığını, Vite giriş sayfasını ve 5173 bağlantı noktası üzerinden API erişimini kapsar. Bu sürümde yalnızca doğrulama belgeleri güncellendi. ZIP arşivinin özeti değiştiğinden eski harici kontrol aracı ilk arşivle kullanılmalıdır. Normal açılış için proje kökündeki start-local.cmd yeterlidir.

**Yayın ortamı** — Ayrı carbon-tracker-render deposunun f61c064 sürümü Render üzerinde çalıştı. Bu paket yerel kurulumu içerir. Yayın ortamı ayrı bir veritabanı ve sunucu başlatıcısı kullanır. Aşağıdaki kayıtlar HTTPS üzerinden API denemelerine aittir. Gerçek cihazda tüm arayüz akışlarını kapsamaz.

| Denetim | Gözlenen sonuç |
|---|---|
| HTTPS ve bağlantı | Ana sayfa 200, /api/health/ready 200 ve READY, oturumsuz /api/auth/me 401 |
| Oturum | Kayıt 201, giriş ve çıkış 200, çıkış sonrası 401. Çerezde Secure, HttpOnly ve SameSite=Lax görüldü. |
| Kasım 2026 raporu | Dört kişi, 100 kWh, 100 Sm³ ve 100 m³ ile 258,98 kg CO₂e toplam ve 64,75 kg CO₂e kişi başı |
| Erzurum hava durumu | Ocak 2025 arşivinde 31 gün ve 706,00 HDD. Üç günlük tahminde 72 saat. |
| Öneriler | Aralık 2026 için 8 aylık öneri, sorgu anındaki tahmin için 5 öneri. Sayılar koşullara göre değişebilir. |
| Hedef | 350 kg CO₂e hedefinde %74 ve 91,02 kg kalan değer gözlendi. Hedef 340 olarak güncellendi ve tekrar okundu. %76, 81,02 kg kalan ve PENDING durumu doğrulandı. |
| Temizlik | İki ayrı denemede oluşturulan geçici hesaplar için silme yanıtı 204 oldu. |

## Tekrar çalıştırma

Önce [kurulumu](../README.md) tamamlayın. Yerel uygulamayı durdurun. Aşağıdaki komutları proje kökünden ayrı bir PowerShell penceresinde çalıştırın. Test veritabanı ayrı ve yalnızca testlere ayrılmış olmalıdır.

```powershell
$ErrorActionPreference = "Stop"
function Invoke-CheckedCommand {
    param([string]$Command, [string[]]$Parameters)
    & $Command @Parameters
    if ($LASTEXITCODE -ne 0) { throw "$Command kontrolu basarisiz." }
}
Push-Location frontend
Invoke-CheckedCommand npm.cmd @("ci")
Invoke-CheckedCommand npm.cmd @("run","lint")
Invoke-CheckedCommand npm.cmd @("test","--","--maxWorkers=4")
Invoke-CheckedCommand npm.cmd @("run","build")
Pop-Location
Push-Location backend
Invoke-CheckedCommand npm.cmd @("ci")
Invoke-CheckedCommand npm.cmd @("run","typecheck")
Invoke-CheckedCommand npm.cmd @("run","build")
$env:NODE_ENV = "test"
$env:DB_NAME = "carbon_tracker_test"
$env:CARBON_INTEGRATION_TEST = "1"
$env:CARBON_LIVE_WEATHER = "1"
Invoke-CheckedCommand npm.cmd @("test","--","--no-file-parallelism","--maxWorkers=2")
Invoke-CheckedCommand npm.cmd @("run","coverage")
Invoke-CheckedCommand node @("../scripts/performance.cjs")
Pop-Location
$tools = Join-Path $env:TEMP ("carbon-browser-" + [guid]::NewGuid().ToString("N"))
Invoke-CheckedCommand npm.cmd @("install","--prefix",$tools,"playwright-core")
$env:CARBON_PLAYWRIGHT_MODULE = Join-Path $tools "node_modules\playwright-core"
Invoke-CheckedCommand node @("scripts/responsive-check.cjs")
```

Chrome kurulu olmalıdır. Canlı testler için internet gerekir. Testten sonra bu PowerShell penceresini kapatın. Uygulama veritabanına test katsayıları yüklemeyin.

## API testlerinde gözlenen başarılı yanıtlar

| Yöntem ve yol | HTTP |
|---|---|
| `DELETE /api/auth/account` | 204 |
| `DELETE /api/consumption/:id` | 204 |
| `GET /api/advice` | 200 |
| `GET /api/advice/forecast` | 200 |
| `GET /api/auth/me` | 200 |
| `GET /api/consumption` | 200 |
| `GET /api/consumption/:id` | 200 |
| `GET /api/goals` | 200 |
| `GET /api/health` | 200 |
| `GET /api/health/ready` | 200 |
| `GET /api/household` | 200 |
| `GET /api/household/months/:month` | 200 |
| `GET /api/reference/emission-factors` | 200 |
| `GET /api/reference/methodology` | 200 |
| `GET /api/reports/comparison` | 200 |
| `GET /api/reports/history` | 200 |
| `GET /api/reports/monthly` | 200 |
| `GET /api/reports/savings` | 200 |
| `GET /api/weather/forecast` | 200 |
| `GET /api/weather/monthly` | 200 |
| `POST /api/auth/login` | 200 |
| `POST /api/auth/logout` | 200 |
| `POST /api/auth/register` | 201 |
| `POST /api/consumption` | 201 |
| `PUT /api/consumption/:id` | 200 |
| `PUT /api/goals/:month` | 200, 201 |
| `PUT /api/household` | 200 |
| `PUT /api/household/months/:month` | 200, 201 |
