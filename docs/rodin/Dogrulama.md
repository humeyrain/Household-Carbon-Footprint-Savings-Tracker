# Carbon Tracker · Rodin doğrulaması

29 Aralık 2026 · Linux x86_64 · Java 21 · Rodin 3.9 · SMT Solvers 1.5.0

Yeni çalışma alanına yalnızca .project, C0–C5.buc ve M0–M5.bum kopyalandı. Eski .bpr, .bps ve .bpo dosyaları kullanılmadı. Rodin temiz ve tam derlemeden sonra standart otomatik taktikleri, ardından SMT destekli otomatik taktikleri çalıştırdı. Etkin çözücüler CVC4, Z3, veriT ve CVC3 idi. Her ispat yükümlülüğü için yeni çıktılarda ad, kayıtlı ispat ve 1000 güven değeri kontrol edildi.

| Model | Üretilen | Başarılı | Açık |
|---|---:|---:|---:|
| M0 | 9 | 9 | 0 |
| M1 | 43 | 43 | 0 |
| M2 | 11 | 11 | 0 |
| M3 | 37 | 37 | 0 |
| M4 | 55 | 55 | 0 |
| M5 | 32 | 32 | 0 |
| Toplam | 187 | 187 | 0 |

Rodin, projede özel karakter kodlaması seçilmediği uyarısını verdi. Model veya ispat hatası kaydedilmedi. Bu sonuçlar Event-B modelini kapsar. ProB animasyonu, Windows çalıştırması ve uygulama kodu ayrı kontrollerdir.

Mevcut projeyi korumak için ayrı bir Rodin çalışma alanı kullanın. Arşivi çıkardıktan sonra File > Import > General > Existing Projects into Workspace ile HouseholdCarbonFootprintSavingsTracker klasörünü seçin.

## Kaynakların SHA-256 değerleri

- .project — 4ce57d8a1e18aafda71f78cad827da754fd3b0857d8c5f1b24ae727ed3886910
- C0.buc — d4991680ccbe8539e49972a6d77ed5b43f8988eaec3dc3b53f756b906a1673c5
- C1.buc — a72ed34c1ec04afd0df52c57dd7f6efbdd2b7fa04df32f31c69a39816b426d9a
- C2.buc — e1988a24d77fd7c8b4dddffb0472049b697921a80789d12fb207e09500311db3
- C3.buc — 272e1db876678b83269bf4dc311aaaff5e9004dd2eb8d05669b3b390bd9894c1
- C4.buc — cd97f250eed480067655175612d09a810f0733b77c8bacda96d3d37e609c35b9
- C5.buc — f2b1382b573656002e308b7949d2d29a2601a49c6461d091e2da7b62bab76dbd
- M0.bum — 9974d5f6185cdfbdd841e23f42bab7ce5105299b161e7548d5cb49f8ca291e23
- M1.bum — f07eb62fe3eb8a2fc154b221a914ac714fa34aa82ab2dc977908eb694919c192
- M2.bum — 483ddb3b24534587761982b0cdab57695f7fbc10a8a53fd29f38cfc0babf111d
- M3.bum — c5be731b8e208e5620bd9b4b6504647074a9e88ce79c8aba6f9cb290003e23f8
- M4.bum — aab3ebfc2efc1ea83fd231dc8679a7a3b73a09abc917583cf29cb364281daacf
- M5.bum — bd23684d4a2dce2d98f9716a96af52e44006d38c15ea7f7c0246efb4669a4955