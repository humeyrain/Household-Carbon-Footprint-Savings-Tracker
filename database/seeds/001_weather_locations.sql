-- Seed 001: Erzurum reference weather location

BEGIN;

DO $$
BEGIN
    IF current_database() NOT IN (
        'carbon_tracker',
        'carbon_tracker_test'
    ) THEN
        RAISE EXCEPTION 'Incorrect database selected';
    END IF;
END;
$$;

INSERT INTO public.weather_locations (
    location_code,
    city_name,
    country_code,
    latitude,
    longitude,
    timezone,
    is_active
)
VALUES (
    'ERZURUM_CENTER',
    'Erzurum',
    'TR',
    39.90000,
    41.27000,
    'Europe/Istanbul',
    TRUE
)
ON CONFLICT (location_code) DO NOTHING;

COMMIT;