# Emission factor revision — 17 December 2026

The values below supersede the original proposal examples in requirements.md, decision-rules.md, database-design.md and api-design.md. Older illustrative test vectors remain historical/synthetic fixtures, not the active reference factors. The application reads the versioned factor stored against each consumption record.

| Resource | factor | unit | version |
|---|---:|---|---|
| Electricity | 0.462 | kg CO2e/kWh | TR_ELECTRICITY_2024_V1 |
| Natural gas | 1.93653691 | kg CO2e/Sm3 | TR_NATURAL_GAS_2024_V1 |
| Mains water supply | 0.19130 | kg CO2e/m3 | UK_WATER_2026_PROXY_V1 |

## Sources and limitations
- Electricity: Turkish Ministry of Energy and Natural Resources, 2024 distribution-connected consumption factor, updated 10 December 2026. National average, not Erzurum-specific. https://duyuru.enerji.gov.tr/evced-cevre-ve-iklim-elektrik-uretim-tuketim-emisyon-faktorleri
- Natural gas: Türkiye 2026 National Inventory Document, 2024 CO2 factor 55.9 t/TJ (Table 3.7), NCV 34.54 TJ per million cubic metres (annex). https://unfccc.int/sites/default/files/resource/TUR_NID_2026.pdf
- IPCC 2006 residential stationary combustion, Table 2.5, CH4 5 kg/TJ and N2O 0.1 kg/TJ. https://www.ipcc-nggip.iges.or.jp/public/2006gl/pdf/2_Volume2/V2_2_Ch2_Stationary_Combustion.pdf
- IPCC AR5 GWP100, CH4 28, N2O 265. https://www.ipcc.ch/site/assets/uploads/2018/05/021120141253-Doc.-21-Synthesis-Report-Adopted-Longer-report.pdf
- Calculation: (55900+5*28+0.1*265)*34.54/1000000=1.93653691 kg CO2e per estimated standard cubic metre; assumes national average NCV per Sm3. Direct combustion only; excludes upstream emissions.
- Water: UK DESNZ 2026 full conversion factors, Water supply worksheet; 2023 UK water company data. https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026 . A proxy, not a Türkiye/Erzurum measurement. Excludes wastewater treatment. Methodology: https://assets.publishing.service.gov.uk/media/6a2940543b15d05a7ce3202e/2026-GHG-conversion-factors-methodology-report.pdf

Synthetic test-only factors are confined to carbon_tracker_test and excluded from public reference output. No factors are changed by this reporting package.
