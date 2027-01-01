-- Synthetic fixtures, NOT environmental reference data.
-- Never execute in the development database.
BEGIN;
DO $$
BEGIN
 IF current_database() <> 'carbon_tracker_test' THEN
   RAISE EXCEPTION 'Only carbon_tracker_test is allowed';
 END IF;
END $$;
INSERT INTO public.emission_factors (
 resource_type,factor_value,consumption_unit,emission_unit,source_name,
 source_url,source_year,geographical_scope,methodology,limitations,version,is_active
)
SELECT v.resource_type,v.factor_value,v.unit,'kg CO2e','Synthetic integration test',
 'https://example.invalid/test-fixture',2026,'TEST ONLY',
 'Synthetic fixture','Not valid for real-world calculation','TEST_ONLY_001',TRUE
FROM (VALUES ('ELECTRICITY',0.5::numeric,'kWh'),('NATURAL_GAS',2::numeric,'Sm3'),('WATER',0.1::numeric,'m3')) v(resource_type,factor_value,unit)
WHERE NOT EXISTS (SELECT 1 FROM public.emission_factors f WHERE f.resource_type=v.resource_type AND f.is_active)
ON CONFLICT DO NOTHING;
COMMIT;
SELECT resource_type, factor_value, version FROM public.emission_factors WHERE is_active ORDER BY resource_type;
