import Decimal from "decimal.js";
import type { ResourceType } from "../calculation/calculation.types";
import { localToday } from "../weather/weather-data";
import type { compareRows } from "../reports/comparison.service";

export const RULE_VERSION = "V1";
export const THRESHOLDS = {
  highIncrease: 20,
  hddTolerance: 10,
  daylightDecrease: 10,
  hot: 30,
  cold: 15,
  frost: 0,
  rain: 1,
  snow: 5,
  wind: 40,
  dryDays: 3,
} as const;
export type Context = {
  hasGas: boolean;
  heatingType: string;
  gasIncludesHeating: boolean;
  usesElectricHeater: boolean;
  usesAirConditioner: boolean;
  hasGarden: boolean;
};
export type Comparison = ReturnType<typeof compareRows>;
type Group = "GENERAL" | "HISTORICAL" | "FORECAST";
type Item = {
  recommendationId: string;
  category: string;
  title: string;
  description: string;
  priority: number;
  triggeringRuleIds: string[];
  recommendationGroup: Group;
  relevantPeriod: string;
  reason: string;
  sourceReference: string;
  ruleSetVersion: string;
  validFrom?: string;
  validUntil?: string;
};
const catalog: Record<string, [string, string, string, string]> = {
  "HEAT-001": [
    "HEATING",
    "Isı kayıplarını azaltın",
    "Pencere ve kapılardaki ısı kayıplarını kontrol edin; uygun yalıtımı değerlendirin.",
    "S-04",
  ],
  "HEAT-002": [
    "HEATING",
    "Güvenli ve verimli ısınma",
    "Radyatörlerin önünü kapatmayın; gerekli havalandırmayı ve güvenli iç ortam sıcaklığını koruyun.",
    "S-04",
  ],
  "GAS-001": [
    "GAS",
    "Kombi kullanım ayarlarını kontrol edin",
    "Kombinizi üretici talimatlarına uygun kullanın.",
    "S-04",
  ],
  "GAS-002": [
    "GAS",
    "Kombi bakımını değerlendirin",
    "Periyodik bakım için yetkili servise başvurun.",
    "S-04",
  ],
  "GAS-003": [
    "GAS",
    "Gaz kullanım alışkanlıklarını inceleyin",
    "Sıcak su ve yemek pişirme dahil doğal gaz kullanımınızı gözden geçirin.",
    "S-04",
  ],
  "GAS-004": [
    "GAS",
    "Gözlenen azalışı takip edin",
    "Güvenli ve verimli kullanım alışkanlıklarınızı sürdürün; farkın nedeni kesin değildir.",
    "S-04",
  ],
  "ELEC-001": [
    "ELECTRICITY",
    "Gereksiz elektrik kullanımını azaltın",
    "Kullanılmayan ve güvenle kapatılabilen cihazları açık bırakmayın.",
    "S-04",
  ],
  "ELEC-002": [
    "ELECTRICITY",
    "Aydınlatmayı verimli kullanın",
    "Aydınlatmayı ihtiyaca göre kullanın ve uygun yerlerde LED tercih edin.",
    "S-04",
  ],
  "ELEC-003": [
    "ELECTRICITY",
    "Verimli cihaz programları kullanın",
    "Çamaşır ve bulaşık makinelerini kullanım talimatlarına uygun verimli programlarda çalıştırın.",
    "S-04",
  ],
  "ELEC-004": [
    "ELECTRICITY",
    "Elektrikli ısıtıcıları verimli kullanın",
    "Üretici talimatlarına uygun ve güvenli kullanım sağlayın; ısı kayıplarını azaltmaya odaklanın.",
    "S-04",
  ],
  "ELEC-005": [
    "ELECTRICITY",
    "Klimayı ihtiyaca göre kullanın",
    "Güvenli ve konforlu iç ortam şartlarına uygun kullanım sağlayın.",
    "S-04",
  ],
  "ELEC-006": [
    "ELECTRICITY",
    "Elektrik azalışını takip edin",
    "Gözlenen farkı takip edin; verimli kullanım alışkanlıklarınızı sürdürün.",
    "S-04",
  ],
  "WATER-001": [
    "WATER",
    "Sulama zamanını planlayın",
    "Bitkilerin ihtiyacına göre sabah erken veya akşam sulamayı değerlendirin.",
    "S-06",
  ],
  "WATER-002": [
    "WATER",
    "Yağışa göre sulama yapın",
    "Yağışı ve toprak nemini dikkate alarak gereksiz bahçe sulamasını önleyin.",
    "S-06",
  ],
  "WATER-003": [
    "WATER",
    "Su kaçaklarını kontrol edin",
    "Musluk, rezervuar ve erişilebilir bağlantılarda su kaçağı olup olmadığını kontrol edin.",
    "S-05",
  ],
  "WATER-004": [
    "WATER",
    "Gereksiz su akışını azaltın",
    "Diş fırçalama gibi işlemlerde ihtiyaç dışı su akışını azaltın.",
    "S-05",
  ],
  "WATER-005": [
    "WATER",
    "Su kullanan cihazları verimli çalıştırın",
    "Uygun doluluk ve verimli programları tercih edin.",
    "S-05",
  ],
  "WATER-006": [
    "WATER",
    "Su tüketimindeki azalışı takip edin",
    "Gözlenen farkı izleyin ve verimli alışkanlıkları sürdürün.",
    "S-05",
  ],
  "WEATHER-001": [
    "WEATHER",
    "Don olasılığına hazırlanın",
    "Açıkta bulunan su borularının uygun yalıtımını kontrol edin.",
    "S-03",
  ],
  "WEATHER-002": [
    "WEATHER",
    "Tesisatınızı don koşullarına hazırlayın",
    "Üretici veya uzman talimatlarını ve resmî uyarıları izleyin.",
    "S-03",
  ],
  "WEATHER-003": [
    "WEATHER",
    "Kar yağışına hazırlanın",
    "Güvenli ısınma ve enerji kullanımı için hazırlıkları değerlendirin; resmî uyarıları izleyin.",
    "S-03",
  ],
  "WEATHER-004": [
    "WEATHER",
    "Rüzgârda ısı kayıplarını kontrol edin",
    "Pencere ve kapılardaki hava sızıntılarını kontrol edin; gerekli havalandırmayı engellemeyin.",
    "S-03",
  ],
};
function eligible(id: string, c: Context | null) {
  if (id.startsWith("GAS-") && !c?.hasGas) return false;
  if (
    ["GAS-001", "GAS-002"].includes(id) &&
    !(c?.heatingType === "NATURAL_GAS" && c.gasIncludesHeating)
  )
    return false;
  if (["WATER-001", "WATER-002"].includes(id) && !c?.hasGarden) return false;
  if (id === "ELEC-004" && !(c?.heatingType === "ELECTRIC" || c?.usesElectricHeater)) return false;
  if (id === "ELEC-005" && !c?.usesAirConditioner) return false;
  return true;
}
function collector(c: Context | null, period: string) {
  const map = new Map<string, Item>();
  return {
    add: (
      ids: string[],
      rule: string,
      priority: number,
      reason: string,
      group: Group,
      valid?: { validFrom: string; validUntil: string },
    ) => {
      for (const id of ids) {
        if (!eligible(id, c)) continue;
        const key = group + ":" + id,
          existing = map.get(key);
        if (existing) {
          existing.priority = Math.min(existing.priority, priority);
          if (!existing.triggeringRuleIds.includes(rule)) {
            existing.triggeringRuleIds.push(rule);
            existing.reason += " " + reason;
          }
          continue;
        }
        const [category, title, description, sourceReference] = catalog[id];
        map.set(key, {
          recommendationId: id,
          category,
          title,
          description,
          priority,
          triggeringRuleIds: [rule],
          recommendationGroup: group,
          relevantPeriod: period,
          reason,
          sourceReference,
          ruleSetVersion: RULE_VERSION,
          ...valid,
        });
      }
    },
    list: () =>
      [...map.values()].sort(
        (a, b) => a.priority - b.priority || a.recommendationId.localeCompare(b.recommendationId),
      ),
  };
}
const defaults: Record<ResourceType, string[]> = {
  NATURAL_GAS: ["GAS-003", "HEAT-002"],
  ELECTRICITY: ["ELEC-001", "ELEC-002", "ELEC-003"],
  WATER: ["WATER-003", "WATER-004", "WATER-005"],
};
const prefix = { NATURAL_GAS: "GAS", ELECTRICITY: "ELECTRICITY", WATER: "WATER" } as const;
export type HistoricalWeather = {
  hotProportionIncreased: boolean | null;
  daylightChangePercent: string | null;
  hotWithinDryStreak: boolean | null;
};
const unknownWeather: HistoricalWeather = {
  hotProportionIncreased: null,
  daylightChangePercent: null,
  hotWithinDryStreak: null,
};
function classifyHdd(p: NonNullable<Comparison["primaryComparison"]>) {
  if (p.currentHdd === null || p.referenceHdd === null) return "UNAVAILABLE";
  const a = new Decimal(p.currentHdd),
    b = new Decimal(p.referenceHdd);
  if (b.isZero()) return a.isZero() ? "BOTH_ZERO" : "HEATING_DEMAND_STARTED";
  const change = a.minus(b).div(b).times(100);
  return change.gt(THRESHOLDS.hddTolerance)
    ? "INCREASED"
    : change.lt(-THRESHOLDS.hddTolerance)
      ? "DECREASED"
      : "SIMILAR";
}
export function evaluateAdvice(
  month: string,
  c: Context | null,
  comparisons: Comparison[],
  weatherByResource: Partial<Record<ResourceType, HistoricalWeather>> = {},
) {
  const rec = collector(c, month);
  const decisions: Record<string, unknown>[] = [];
  for (const comparison of comparisons) {
    const resourceType = comparison.resourceType,
      p = comparison.primaryComparison,
      pre = prefix[resourceType],
      gas = resourceType === "NATURAL_GAS",
      electric = resourceType === "ELECTRICITY";
    const weather = weatherByResource[resourceType] ?? unknownWeather;
    const emit = (
      ruleId: string,
      decisionCode: string,
      explanation: string,
      ids: string[] = [],
      priority = 3,
      group: Group = "HISTORICAL",
    ) => {
      const evidence = p ?? comparison.additionalComparisons[0] ?? null;
      decisions.push({
        decisionCode,
        ruleId,
        resourceType,
        selectedMonth: month,
        baselineType: evidence?.baselineType ?? null,
        baselineMonths: evidence?.baselineMonths ?? [],
        currentValue: evidence?.currentValue ?? comparison.currentQuantity,
        referenceValue: evidence?.referenceValue ?? null,
        absoluteChange: evidence?.absoluteChange ?? null,
        percentageChange: evidence?.percentageChange ?? null,
        relevantWeatherIndicators: {
          currentMonthlyHdd: evidence?.currentMonthlyHdd ?? null,
          referenceMonthlyHdd: evidence?.referenceMonthlyHdd ?? null,
          hddChangePercent: evidence?.hddChangePercent ?? null,
          ...weather,
        },
        householdContextLimitations: evidence?.limitations ?? comparison.limitations,
        dataAvailability: comparison.status,
        explanation,
        ruleSetVersion: RULE_VERSION,
      });
      rec.add(ids, ruleId, priority, explanation, group);
    };
    if (!c || comparison.status === "MISSING_CONTEXT") {
      emit(
        "CMP-04",
        pre + "_CONTEXT_MISSING",
        "Aylık hane profili eksik.",
        gas ? [] : defaults[resourceType],
        3,
        "GENERAL",
      );
      continue;
    }
    if (gas && !c.hasGas) {
      emit("NG-10", "GAS_NOT_APPLICABLE", "Bu hanede doğal gaz uygulanamaz.");
      continue;
    }
    if (comparison.status === "MISSING_RESOURCE") {
      emit(
        gas ? "NG-11" : electric ? "EL-07" : "WT-06",
        pre + "_DATA_MISSING",
        "Tüketim kaydı eksik; değişim hesaplanamaz.",
      );
      continue;
    }
    if (comparison.status === "OPEN_PERIOD") {
      emit(
        "CMP-02",
        pre + "_OPEN_PERIOD",
        "Tamamlanmamış dönem tam kapalı ayla karşılaştırılmaz.",
        defaults[resourceType],
        3,
        "GENERAL",
      );
      continue;
    }
    if (gas && comparison.status === "NO_COMPARABLE_HISTORY") {
      emit(
        "NG-09",
        "GAS_CONTEXT_CHANGED",
        "Isınma koşulları değişmiş; doğrudan verimlilik sonucu çıkarılamaz.",
        defaults[resourceType],
        2,
        "GENERAL",
      );
      continue;
    }
    if (!p) {
      emit(
        gas ? "NG-07" : electric ? "EL-06" : "WT-04",
        gas
          ? "INSUFFICIENT_GAS_HISTORY"
          : electric
            ? "INSUFFICIENT_ELECTRICITY_HISTORY"
            : "INSUFFICIENT_WATER_HISTORY",
        "Geçerli geçmiş referans bulunamadı.",
        defaults[resourceType],
        3,
        "GENERAL",
      );
      continue;
    }
    const delta = new Decimal(p.absoluteChange),
      percent = p.percentageChange === null ? null : new Decimal(p.percentageChange);
    const high = percent?.gt(THRESHOLDS.highIncrease) ?? false,
      lower = delta.lt(0),
      hdd = classifyHdd(p);
    if (gas) {
      if (!c.gasIncludesHeating) {
        emit(
          "NG-06",
          "NON_HEATING_GAS_USAGE",
          "Gaz ısınma için kullanılmadığından HDD tüketimi açıklamak için kullanılmaz.",
          ["GAS-003"],
          high ? 2 : 3,
        );
        continue;
      }
      if (hdd === "UNAVAILABLE") {
        emit(
          "NG-08",
          "GAS_WEATHER_UNAVAILABLE",
          "Tüketim farkı ölçüldü ancak gerekli hava verileri eksik.",
          high ? ["GAS-003", "HEAT-001", "HEAT-002"] : defaults[resourceType],
          high ? 2 : 3,
        );
        continue;
      }
      if (hdd === "HEATING_DEMAND_STARTED" && delta.gt(0)) {
        emit(
          "NG-05",
          "HEATING_SEASON_TRANSITION",
          "Meteorolojik ısıtma ihtiyacı başlamış olabilir.",
          ["HEAT-001", "HEAT-002"],
          2,
        );
        continue;
      }
      if (high) {
        if (hdd === "INCREASED")
          emit(
            "NG-01",
            "GAS_INCREASE_COLDER_WEATHER",
            "Tüketim artışı daha yüksek ısıtma ihtiyacıyla ilişkili olabilir; tamamı havayla açıklanamaz.",
            ["HEAT-001", "HEAT-002", "GAS-002"],
            2,
          );
        else if (hdd === "SIMILAR")
          emit(
            "NG-02",
            "GAS_INCREASE_SIMILAR_WEATHER",
            "Tüketim benzer meteorolojik koşullarda artmış; kullanımı gözden geçirin.",
            ["HEAT-001", "HEAT-002", "GAS-001", "GAS-002"],
            2,
          );
        else if (hdd === "DECREASED")
          emit(
            "NG-03",
            "GAS_INCREASE_LOWER_HEATING_DEMAND",
            "Meteorolojik ısıtma ihtiyacı düşerken tüketim artmış; nedenleri araştırın.",
            ["HEAT-001", "GAS-001", "GAS-002", "GAS-003"],
            1,
          );
        else if (hdd === "BOTH_ZERO")
          emit(
            "NG-13",
            "GAS_INCREASE_WITHOUT_HDD_SIGNAL",
            "Her iki dönemde HDD sıfır; diğer gaz kullanımlarını inceleyin.",
            ["GAS-003"],
            2,
          );
        else
          emit(
            "NG-GENERAL",
            "GAS_INCREASE",
            "Gaz kullanımı artmış; neden kesinleşmemiştir.",
            defaults[resourceType],
            2,
          );
      } else if (lower && hdd === "INCREASED")
        emit(
          "NG-04",
          "GAS_REDUCTION_COLDER_WEATHER",
          "HDD artarken tüketim azalmış; bu bina verimliliğinin kanıtı değildir.",
          ["GAS-004", "HEAT-002"],
          3,
        );
      else if (percent === null)
        emit(
          "CMP-01",
          "GAS_ZERO_REFERENCE",
          "Referans sıfır; yüzde değişim hesaplanamaz.",
          defaults[resourceType],
          3,
          "GENERAL",
        );
      else
        emit(
          "NG-12",
          "GAS_HIGH_INCREASE_NOT_TRIGGERED",
          "Yüksek artış eşiği aşılmadı; verimlilik kanıtlanmış değildir.",
          defaults[resourceType],
          3,
        );
    } else if (electric) {
      const changed =
        p.limitations.includes("EQUIPMENT_OR_GARDEN_CHANGED") ||
        p.limitations.includes("HOUSEHOLD_CONTEXT_CHANGED");
      if (changed)
        emit(
          "EL-09",
          "ELECTRICITY_CONTEXT_CHANGED",
          "Hane ekipmanları değişmiş olabilir; tüketim farkı tek başına verimliliği göstermez.",
        );
      if (high) {
        emit(
          "EL-04",
          "ELECTRICITY_HIGH_INCREASE",
          "Kişi başı elektrik tüketimi yüzde 20'nin üzerinde artmış.",
          defaults[resourceType],
          2,
        );
        if (
          !changed &&
          (c.heatingType === "ELECTRIC" || c.usesElectricHeater) &&
          hdd === "INCREASED"
        )
          emit(
            "EL-01",
            "ELECTRICITY_INCREASE_HEATING_CONTEXT",
            "Elektrikli ısınma ve artan HDD ilişkili olabilir.",
            ["ELEC-001", "HEAT-001", "ELEC-004"],
            2,
          );
        if (!changed && c.usesAirConditioner && weather.hotProportionIncreased === true)
          emit(
            "EL-02",
            "ELECTRICITY_INCREASE_COOLING_CONTEXT",
            "Sıcak gün oranı artmış; soğutma ihtiyacı etkili olabilir.",
            ["ELEC-005", "ELEC-001"],
            2,
          );
        if (
          weather.daylightChangePercent !== null &&
          new Decimal(weather.daylightChangePercent).lt(-THRESHOLDS.daylightDecrease)
        )
          emit(
            "EL-03",
            "ELECTRICITY_INCREASE_DAYLIGHT_CONTEXT",
            "Gün ışığı süresi azalmış; aydınlatma ihtiyacı etkili olabilir.",
            ["ELEC-002"],
            2,
          );
      } else if (lower)
        emit("EL-05", "ELECTRICITY_REDUCTION", "Kişi başı elektrik tüketiminde gözlenen azalış.", [
          "ELEC-006",
        ]);
      else if (percent === null)
        emit(
          "CMP-01",
          "ELECTRICITY_ZERO_REFERENCE",
          "Referans sıfır; yüzde değişim hesaplanamaz.",
          defaults[resourceType],
          3,
          "GENERAL",
        );
      else
        emit(
          "EL-08",
          "ELECTRICITY_HIGH_INCREASE_NOT_TRIGGERED",
          "Yüksek artış eşiği aşılmadı.",
          defaults[resourceType],
        );
    } else {
      if (!c.hasGarden)
        emit(
          "WT-05",
          "IRRIGATION_ADVICE_NOT_APPLICABLE",
          "Bahçe bulunmadığı için sulama önerileri uygulanmaz.",
        );
      if (high) {
        emit(
          "WT-02",
          "WATER_HIGH_INCREASE",
          "Kişi başı su tüketimi yüzde 20'nin üzerinde artmış; kullanımı ve kaçakları gözden geçirin.",
          defaults[resourceType],
          2,
        );
        if (
          c.hasGarden &&
          !p.limitations.includes("EQUIPMENT_OR_GARDEN_CHANGED") &&
          !p.limitations.includes("HOUSEHOLD_CONTEXT_CHANGED") &&
          weather.hotWithinDryStreak === true
        )
          emit(
            "WT-01",
            "WATER_INCREASE_IRRIGATION_CONTEXT",
            "Sıcak ve kuru dönem sulama ihtiyacını artırmış olabilir.",
            ["WATER-001", "WATER-002"],
            2,
          );
      } else if (lower)
        emit("WT-03", "WATER_REDUCTION", "Kişi başı su tüketiminde gözlenen azalış.", [
          "WATER-006",
        ]);
      else if (percent === null)
        emit(
          "CMP-01",
          "WATER_ZERO_REFERENCE",
          "Referans sıfır; yüzde değişim hesaplanamaz.",
          defaults[resourceType],
          3,
          "GENERAL",
        );
      else
        emit(
          "WT-07",
          "WATER_HIGH_INCREASE_NOT_TRIGGERED",
          "Yüksek artış eşiği aşılmadı.",
          defaults[resourceType],
        );
    }
  }
  return { month, ruleSetVersion: RULE_VERSION, decisions, recommendations: rec.list() };
}
type ForecastDay = {
  date: string;
  temperatureMean: number | null;
  temperatureMin: number | null;
  temperatureMax: number | null;
  precipitationMm: number | null;
  rainfallMm: number | null;
  snowfallCm: number | null;
  windSpeedMaxKmh: number | null;
};
type ForecastHour = {
  time: string;
  temperature: number | null;
  rainfallMm: number | null;
  snowfallCm: number | null;
  windSpeedKmh: number | null;
};
export type ForecastInput = {
  availability: string;
  expiresAt: string | Date | null;
  days: ForecastDay[];
  hours: ForecastHour[];
};
export function evaluateForecast(c: Context | null, forecast: ForecastInput, now = new Date()) {
  const expiry = forecast.expiresAt ? new Date(forecast.expiresAt) : null,
    iso = now.toISOString();
  const today = localToday(now);
  const rec = collector(c, today),
    decisions: Record<string, unknown>[] = [];
  if (
    !expiry ||
    !Number.isFinite(expiry.getTime()) ||
    expiry <= now ||
    !["AVAILABLE", "PARTIAL"].includes(forecast.availability)
  )
    return {
      availability: expiry && expiry <= now ? "EXPIRED" : forecast.availability,
      ruleSetVersion: RULE_VERSION,
      decisions: [{ ruleId: "WX-08", decisionCode: "FORECAST_UNAVAILABLE" }],
      recommendations: [],
    };
  const validity = { validFrom: iso, validUntil: expiry.toISOString() };
  const trigger = (
    ruleId: string,
    decisionCode: string,
    reason: string,
    ids: string[],
    priority: number,
  ) => {
    decisions.push({
      ruleId,
      decisionCode,
      explanation: reason,
      ruleSetVersion: RULE_VERSION,
      ...validity,
    });
    rec.add(ids, ruleId, priority, reason, "FORECAST", validity);
  };
  const futureHours = forecast.hours.filter((h) => new Date(h.time + "+03:00") >= now);
  const fullFutureDays = forecast.days.filter((d) => d.date > today);
  const precipHours = futureHours.filter(
    (h) => new Date(h.time + "+03:00").getTime() - 3600000 >= now.getTime(),
  );
  const ge = (v: number | null, threshold: number) => v !== null && v >= threshold;
  const lt = (v: number | null, threshold: number) => v !== null && v < threshold;
  const precipToday = precipHours.filter((h) => h.time.startsWith(today + "T"));
  const remainingSnow =
    precipToday.length && precipToday.every((h) => h.snowfallCm !== null)
      ? precipToday.reduce((sum, h) => sum + h.snowfallCm!, 0)
      : null;
  const remainingRain =
    precipToday.length && precipToday.every((h) => h.rainfallMm !== null)
      ? precipToday.reduce((sum, h) => sum + h.rainfallMm!, 0)
      : null;
  if (
    futureHours.some((h) => lt(h.temperature, 0)) ||
    fullFutureDays.some((d) => lt(d.temperatureMin, 0))
  )
    trigger(
      "WX-01",
      "FORECAST_FROST",
      "İlerleyen saatlerde veya günlerde don olasılığı var.",
      ["WEATHER-001", "WEATHER-002"],
      1,
    );
  if (
    ge(remainingSnow, THRESHOLDS.snow) ||
    fullFutureDays.some((d) => ge(d.snowfallCm, THRESHOLDS.snow))
  )
    trigger(
      "WX-02",
      "FORECAST_SNOWFALL",
      "İleriye dönük kar miktarı proje eşiğine ulaşabilir.",
      ["WEATHER-003", "HEAT-002"],
      1,
    );
  const restToday = futureHours.filter((h) => h.time.startsWith(today + "T"));
  const restMean =
    restToday.length && restToday.every((h) => h.temperature !== null)
      ? restToday.reduce((s, h) => s + h.temperature!, 0) / restToday.length
      : null;
  if (
    (restMean !== null && restMean <= THRESHOLDS.cold) ||
    fullFutureDays.some((d) => d.temperatureMean !== null && d.temperatureMean <= THRESHOLDS.cold)
  )
    trigger(
      "WX-03",
      "FORECAST_HEATING_CONTEXT",
      "Kalan saatler veya sonraki günler soğuk olabilir.",
      ["HEAT-001", "HEAT-002"],
      2,
    );
  if (
    c?.hasGarden &&
    (ge(remainingRain, THRESHOLDS.rain) ||
      fullFutureDays.some((d) => ge(d.rainfallMm, THRESHOLDS.rain)))
  )
    trigger(
      "WX-04",
      "FORECAST_RAIN_IRRIGATION",
      "İlerleyen dönemde yağış bekleniyor.",
      ["WATER-002"],
      2,
    );
  if (
    c?.hasGarden &&
    forecast.days.length === 3 &&
    forecast.days.every((d) => d.date >= today && lt(d.precipitationMm, 1)) &&
    (futureHours.some((h) => ge(h.temperature, THRESHOLDS.hot)) ||
      fullFutureDays.some((d) => ge(d.temperatureMax, THRESHOLDS.hot)))
  )
    trigger(
      "WX-05",
      "FORECAST_HOT_DRY_IRRIGATION",
      "Üç günlük tahminde kuru ve ileri saatlerde sıcak koşullar görülüyor.",
      ["WATER-001"],
      2,
    );
  if (
    c?.usesAirConditioner &&
    (futureHours.some((h) => ge(h.temperature, THRESHOLDS.hot)) ||
      fullFutureDays.some((d) => ge(d.temperatureMax, THRESHOLDS.hot)))
  )
    trigger(
      "WX-06",
      "FORECAST_COOLING_CONTEXT",
      "İleri saatlerde sıcak koşullar olabilir.",
      ["ELEC-005"],
      2,
    );
  if (
    futureHours.some((h) => ge(h.windSpeedKmh, THRESHOLDS.wind)) ||
    fullFutureDays.some((d) => ge(d.windSpeedMaxKmh, THRESHOLDS.wind))
  )
    trigger(
      "WX-07",
      "FORECAST_WIND",
      "İleri saatlerde rüzgârlı koşullar bekleniyor.",
      ["WEATHER-004"],
      2,
    );
  return {
    availability: forecast.availability,
    ruleSetVersion: RULE_VERSION,
    decisions,
    recommendations: rec.list(),
  };
}
