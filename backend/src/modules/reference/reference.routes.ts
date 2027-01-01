import { Router } from "express";
import { z } from "zod";
import { getPool } from "../../db/pool";
const querySchema = z
  .object({
    id: z
      .string()
      .regex(/^[1-9]\d{0,18}$/)
      .refine((v) => /^[1-9]\d{0,18}$/.test(v) && BigInt(v) <= 9223372036854775807n)
      .optional(),
    version: z.string().min(1).max(30).optional(),
  })
  .strict();
const router = Router();
router.get("/emission-factors", async (req, res, next) => {
  try {
    const { id, version } = querySchema.parse(req.query);
    const result = await getPool().query(
      `SELECT id, resource_type AS "resourceType",factor_value::text AS "factorValue",
       consumption_unit AS "consumptionUnit",emission_unit AS "emissionUnit",
       source_name AS "sourceName",source_url AS "sourceUrl",source_year AS "sourceYear",
       geographical_scope AS "geographicalScope",methodology,limitations,version,is_active AS "isActive"
       FROM public.emission_factors
       WHERE left(version,10)<>'TEST_ONLY_'
       AND ($1::bigint IS NULL OR id=$1::bigint)
       AND ($2::text IS NULL OR version=$2::text)
       AND (is_active OR $1::bigint IS NOT NULL OR $2::text IS NOT NULL)
       ORDER BY resource_type,version`,
      [id ?? null, version ?? null],
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
});
router.get("/methodology", (_req, res) => {
  res.json({
    success: true,
    data: {
      scope:
        "Elektrik, doğal gaz ve şebeke suyu tedarikine ilişkin tahmini operasyonel emisyonlar.",
      resourceEmission: "Tüketim miktarı × kayda atanmış emisyon katsayısı.",
      monthlyTotal:
        "Uygulanabilir tüm tüketim kayıtları mevcutsa yuvarlanmamış kaynak emisyonlarının toplamı.",
      perPerson: "Tam aylık toplam / seçilen ayın kayıtlı hane üye sayısı.",
      missingData:
        "Eksik kayıt sıfır değildir. Eksik ayın toplamı ve kişi başına değeri null döner.",
      naturalGas:
        "Doğal gaz uygulanamazsa tüketim null, emisyon 0; yapay tüketim kaydı oluşturulmaz.",
      precision:
        "Ara hesaplamalar Decimal.js ile yapılır, ekran değerleri iki ondalığa yuvarlanır.",
      comparisons:
        "Tamamlanmış aylar karşılaştırılır; doğal gaz için uygun önceki yıl aynı ayı mevsimsel referanstır.",
      hdd: "Isıtma derece günleri hava koşullarının değerlendirilmesi içindir; emisyon katsayısını değiştirmez.",
      weatherLimitations: "Hava verisi tüketimin kesin sebebini ispatlamaz.",
      recommendations:
        "Öneriler tahmin niteliğindedir; tasarrufun kesin sebebi olarak gösterilmez.",
      sources: "/api/reference/emission-factors",
      factorLimitations:
        "Elektrik ulusal ortalamadır; doğal gaz yaklaşık doğrudan yanma değeridir; su Birleşik Krallık tedarik vekil katsayısıdır ve atık su arıtımını kapsamaz.",
    },
  });
});
export default router;
