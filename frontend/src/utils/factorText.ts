const translations = new Map([
  [
    "Republic of Turkiye Ministry of Energy and Natural Resources",
    "T.C. Enerji ve Tabii Kaynaklar Bakanlığı",
  ],
  ["Turkiye", "Türkiye"],
  [
    "National average, not an Erzurum-specific grid factor",
    "Türkiye ortalamasıdır. Erzurum’a özgü bir şebeke katsayısı değildir.",
  ],
  [
    "Turkiye National Inventory Document 2026 and IPCC Guidelines",
    "Türkiye Ulusal Envanter Belgesi 2026 ve IPCC Kılavuzları",
  ],
  [
    "Approximate direct combustion estimate; national average calorific value assumed per Sm3; excludes upstream emissions",
    "Doğrudan yanma için yaklaşık değerdir. Sm³ başına ulusal ortalama ısıl değer kullanılmıştır. Yakıtın üretim ve iletim aşamaları kapsam dışındadır.",
  ],
  [
    "UK DESNZ GHG Conversion Factors 2026",
    "Birleşik Krallık DESNZ Sera Gazı Dönüşüm Katsayıları 2026",
  ],
  ["United Kingdom proxy", "Birleşik Krallık verisine dayalı tahmin"],
  [
    "International proxy; not locally calibrated for Erzurum; excludes wastewater treatment",
    "Bu katsayı Erzurum koşullarına göre uyarlanmamıştır. Atık su arıtımı kapsam dışındadır.",
  ],
  ["Synthetic integration test", "Entegrasyon testi için örnek veri"],
  ["TEST ONLY", "Yalnızca test amaçlı"],
  ["Synthetic fixture", "Örnek test verisi"],
  ["Not valid for real-world calculation", "Gerçek emisyon hesabında kullanılamaz."],
]);
export const factorText = (value: string) => translations.get(value) ?? value;
