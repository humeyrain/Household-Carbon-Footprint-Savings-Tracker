-- Source-based application emission factors.
-- Water and natural gas include documented estimation assumptions.
-- Test fixtures must not be used here.

BEGIN;

DO $$
BEGIN
    IF current_database() <> 'carbon_tracker' THEN
        RAISE EXCEPTION
            'Development database carbon_tracker required';
    END IF;
END $$;

INSERT INTO public.emission_factors (
    resource_type,
    factor_value,
    consumption_unit,
    emission_unit,
    source_name,
    source_url,
    source_year,
    geographical_scope,
    methodology,
    limitations,
    version,
    is_active
)
VALUES
(
    'ELECTRICITY',
    0.462,
    'kWh',
    'kg CO2e',
    'Republic of Turkiye Ministry of Energy and Natural Resources',
    'https://duyuru.enerji.gov.tr/evced-cevre-ve-iklim-elektrik-uretim-tuketim-emisyon-faktorleri',
    2024,
    'Turkiye',
    'Distribution-connected electricity consumption factor',
    'National average, not an Erzurum-specific grid factor',
    'TR_ELECTRICITY_2024_V1',
    TRUE
),
(
    'NATURAL_GAS',
    1.93653691,
    'Sm3',
    'kg CO2e',
    'Turkiye National Inventory Document 2026 and IPCC Guidelines',
    'https://unfccc.int/sites/default/files/resource/TUR_NID_2026.pdf',
    2024,
    'Turkiye',
    'NCV 34.54 MJ/m3; CO2 55.9 t/TJ; IPCC 2006 Table 2.5 CH4 5 kg/TJ and N2O 0.1 kg/TJ; AR5 GWP100 values 28 and 265',
    'Approximate direct combustion estimate; national average calorific value assumed per Sm3; excludes upstream emissions',
    'TR_NATURAL_GAS_2024_V1',
    TRUE
),
(
    'WATER',
    0.19130,
    'm3',
    'kg CO2e',
    'UK DESNZ GHG Conversion Factors 2026',
    'https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026',
    2026,
    'United Kingdom proxy',
    'Water supply factor based on 2023 UK water company data',
    'International proxy; not locally calibrated for Erzurum; excludes wastewater treatment',
    'UK_WATER_2026_PROXY_V1',
    TRUE
)
ON CONFLICT (resource_type, version)
DO NOTHING;

COMMIT;

SELECT
    resource_type,
    factor_value,
    consumption_unit,
    version,
    is_active
FROM public.emission_factors
WHERE is_active = TRUE
ORDER BY resource_type;