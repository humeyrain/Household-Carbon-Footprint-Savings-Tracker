-- Migration 003: Runtime database permissions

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

GRANT USAGE ON SCHEMA public TO carbon_app;

REVOKE CREATE ON SCHEMA public FROM carbon_app;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE
    public.users,
    public.households,
    public.household_months,
    public.consumption_records,
    public.goals,
    public.sessions
TO carbon_app;

GRANT SELECT
ON TABLE
    public.emission_factors,
    public.weather_locations
TO carbon_app;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE
    public.weather_daily,
    public.weather_monthly,
    public.weather_forecast_cache
TO carbon_app;

GRANT USAGE, SELECT
ON ALL SEQUENCES IN SCHEMA public
TO carbon_app;

COMMIT;