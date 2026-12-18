-- Migration 002: Database indexes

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

CREATE INDEX idx_households_location
ON public.households(location_id);

CREATE INDEX idx_household_months_location
ON public.household_months(location_id);

CREATE INDEX idx_consumption_factor
ON public.consumption_records(
    emission_factor_id,
    resource_type
);

CREATE UNIQUE INDEX uq_active_emission_factor
ON public.emission_factors(resource_type)
WHERE is_active = TRUE;

CREATE INDEX idx_sessions_expire
ON public.sessions(expire);

CREATE INDEX idx_sessions_user_id
ON public.sessions(user_id);

COMMIT;