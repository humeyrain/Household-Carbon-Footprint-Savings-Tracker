-- Household Carbon Footprint & Savings Tracker
-- Migration 001: Initial database schema
-- Based on Database Design Document v1.1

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

-- ==================================================
-- 1. USERS
-- ==================================================

CREATE TABLE public.users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    email VARCHAR(254) NOT NULL UNIQUE,

    password_hash TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_users_email_normalized
        CHECK (
            email = LOWER(BTRIM(email))
            AND LENGTH(email) > 0
        ),

    CONSTRAINT chk_users_password_hash
        CHECK (LENGTH(password_hash) > 0)
);

-- ==================================================
-- 2. WEATHER LOCATIONS
-- ==================================================

CREATE TABLE public.weather_locations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    location_code VARCHAR(50) NOT NULL UNIQUE,
    city_name VARCHAR(100) NOT NULL,
    country_code CHAR(2) NOT NULL,

    latitude NUMERIC(8,5) NOT NULL,
    longitude NUMERIC(8,5) NOT NULL,

    timezone VARCHAR(100) NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_location_latitude
        CHECK (latitude BETWEEN -90 AND 90),

    CONSTRAINT chk_location_longitude
        CHECK (longitude BETWEEN -180 AND 180)
);

-- ==================================================
-- 3. HOUSEHOLDS
-- ==================================================

CREATE TABLE public.households (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id BIGINT NOT NULL UNIQUE,
    location_id BIGINT NOT NULL,

    default_members SMALLINT,
    default_has_gas BOOLEAN,

    default_heating_type VARCHAR(30),

    default_gas_includes_heating BOOLEAN,

    default_uses_electric_heater BOOLEAN,
    default_uses_air_conditioner BOOLEAN,
    default_has_garden BOOLEAN,

    profile_completed BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_household_user
        FOREIGN KEY (user_id)
        REFERENCES public.users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_household_location
        FOREIGN KEY (location_id)
        REFERENCES public.weather_locations(id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_household_members
        CHECK (default_members BETWEEN 1 AND 30),

    CONSTRAINT chk_household_heating_type
        CHECK (
            default_heating_type IN (
                'NATURAL_GAS',
                'CENTRAL',
                'ELECTRIC',
                'STOVE',
                'OTHER'
            )
        ),

    CONSTRAINT chk_household_gas_heating
        CHECK (
            default_gas_includes_heating IS NOT TRUE
            OR default_has_gas IS TRUE
        ),

    CONSTRAINT chk_household_natural_gas
        CHECK (
            default_heating_type IS DISTINCT FROM 'NATURAL_GAS'
            OR (
                default_has_gas IS TRUE
                AND default_gas_includes_heating IS TRUE
            )
        ),

    CONSTRAINT chk_household_profile_complete
        CHECK (
            NOT profile_completed
            OR (
                default_members IS NOT NULL
                AND default_has_gas IS NOT NULL
                AND default_heating_type IS NOT NULL
                AND default_gas_includes_heating IS NOT NULL
                AND default_uses_electric_heater IS NOT NULL
                AND default_uses_air_conditioner IS NOT NULL
                AND default_has_garden IS NOT NULL
            )
        )
);

-- ==================================================
-- 4. HOUSEHOLD MONTHS
-- ==================================================

CREATE TABLE public.household_months (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    household_id BIGINT NOT NULL,
    location_id BIGINT NOT NULL,

    month DATE NOT NULL,

    members SMALLINT NOT NULL,
    has_gas BOOLEAN NOT NULL,
    heating_type VARCHAR(30) NOT NULL,

    gas_includes_heating BOOLEAN NOT NULL,
    uses_electric_heater BOOLEAN NOT NULL,
    uses_air_conditioner BOOLEAN NOT NULL,
    has_garden BOOLEAN NOT NULL,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_month_household
        FOREIGN KEY (household_id)
        REFERENCES public.households(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_month_location
        FOREIGN KEY (location_id)
        REFERENCES public.weather_locations(id)
        ON DELETE RESTRICT,

    CONSTRAINT uq_household_month
        UNIQUE (household_id, month),

    CONSTRAINT chk_month_first_day
        CHECK (EXTRACT(DAY FROM month) = 1),

    CONSTRAINT chk_month_members
        CHECK (members BETWEEN 1 AND 30),

    CONSTRAINT chk_month_heating_type
        CHECK (
            heating_type IN (
                'NATURAL_GAS',
                'CENTRAL',
                'ELECTRIC',
                'STOVE',
                'OTHER'
            )
        ),

    CONSTRAINT chk_month_gas_heating
        CHECK (
            NOT gas_includes_heating OR has_gas
        ),

    CONSTRAINT chk_month_natural_gas
        CHECK (
            heating_type <> 'NATURAL_GAS'
            OR (has_gas AND gas_includes_heating)
        )
);

-- ==================================================
-- 5. EMISSION FACTORS
-- ==================================================

CREATE TABLE public.emission_factors (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    resource_type VARCHAR(20) NOT NULL,

    factor_value NUMERIC(24,12) NOT NULL,

    consumption_unit VARCHAR(20) NOT NULL,
    emission_unit VARCHAR(20) NOT NULL,

    source_name TEXT NOT NULL,
    source_url TEXT NOT NULL,
    source_year SMALLINT NOT NULL,

    geographical_scope TEXT NOT NULL,
    methodology TEXT NOT NULL,
    limitations TEXT NOT NULL,

    version VARCHAR(30) NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_factor_version
        UNIQUE (resource_type, version),

    CONSTRAINT uq_factor_resource
        UNIQUE (id, resource_type),

    CONSTRAINT chk_factor_resource
        CHECK (
            resource_type IN (
                'ELECTRICITY',
                'NATURAL_GAS',
                'WATER'
            )
        ),

    CONSTRAINT chk_factor_positive
        CHECK (
            factor_value > 0
            AND factor_value <> 'NaN'::NUMERIC
        ),

    CONSTRAINT chk_factor_unit
        CHECK (
            (resource_type = 'ELECTRICITY'
                AND consumption_unit = 'kWh')
            OR
            (resource_type = 'NATURAL_GAS'
                AND consumption_unit = 'Sm3')
            OR
            (resource_type = 'WATER'
                AND consumption_unit = 'm3')
        ),

    CONSTRAINT chk_factor_emission_unit
        CHECK (emission_unit = 'kg CO2e'),

    CONSTRAINT chk_factor_source_year
        CHECK (source_year BETWEEN 1900 AND 2200)
);

-- ==================================================
-- 6. CONSUMPTION RECORDS
-- ==================================================

CREATE TABLE public.consumption_records (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    household_month_id BIGINT NOT NULL,

    resource_type VARCHAR(20) NOT NULL,

    quantity NUMERIC(18,3) NOT NULL,

    emission_factor_id BIGINT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_consumption_month
        FOREIGN KEY (household_month_id)
        REFERENCES public.household_months(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_consumption_factor
        FOREIGN KEY (
            emission_factor_id,
            resource_type
        )
        REFERENCES public.emission_factors(
            id,
            resource_type
        )
        ON DELETE RESTRICT,

    CONSTRAINT uq_consumption_resource
        UNIQUE (household_month_id, resource_type),

    CONSTRAINT chk_consumption_resource
        CHECK (
            resource_type IN (
                'ELECTRICITY',
                'NATURAL_GAS',
                'WATER'
            )
        ),

    CONSTRAINT chk_consumption_quantity
        CHECK (
            quantity >= 0
            AND quantity <> 'NaN'::NUMERIC
        )
);

-- ==================================================
-- 7. WEATHER DAILY
-- ==================================================

CREATE TABLE public.weather_daily (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    location_id BIGINT NOT NULL,
    weather_date DATE NOT NULL,

    temperature_mean NUMERIC(6,2),
    temperature_min NUMERIC(6,2),
    temperature_max NUMERIC(6,2),

    precipitation_mm NUMERIC(12,3),
    rainfall_mm NUMERIC(12,3),
    snowfall_cm NUMERIC(12,3),

    wind_speed_max_kmh NUMERIC(10,2),
    daylight_seconds NUMERIC(10,2),

    hdd NUMERIC(10,2),

    source VARCHAR(100) NOT NULL,
    source_dataset TEXT NOT NULL,
    hdd_method VARCHAR(30) NOT NULL,

    fetched_at TIMESTAMPTZ NOT NULL,

    CONSTRAINT fk_weather_daily_location
        FOREIGN KEY (location_id)
        REFERENCES public.weather_locations(id)
        ON DELETE RESTRICT,

    CONSTRAINT uq_weather_daily
        UNIQUE (location_id, weather_date),

    CONSTRAINT chk_daily_precipitation
        CHECK (precipitation_mm >= 0),

    CONSTRAINT chk_daily_rainfall
        CHECK (rainfall_mm >= 0),

    CONSTRAINT chk_daily_snowfall
        CHECK (snowfall_cm >= 0),

    CONSTRAINT chk_daily_wind
        CHECK (wind_speed_max_kmh >= 0),

    CONSTRAINT chk_daily_daylight
        CHECK (daylight_seconds BETWEEN 0 AND 86400),

    CONSTRAINT chk_daily_hdd
        CHECK (hdd >= 0),

    CONSTRAINT chk_daily_temperature_range
        CHECK (temperature_min <= temperature_max),

    CONSTRAINT chk_daily_mean_min
        CHECK (temperature_mean >= temperature_min),

    CONSTRAINT chk_daily_mean_max
        CHECK (temperature_mean <= temperature_max),

    CONSTRAINT chk_daily_hdd_availability
        CHECK (
            (temperature_mean IS NULL AND hdd IS NULL)
            OR
            (temperature_mean IS NOT NULL AND hdd IS NOT NULL)
        )
);

-- ==================================================
-- 8. WEATHER MONTHLY
-- ==================================================

CREATE TABLE public.weather_monthly (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    location_id BIGINT NOT NULL,
    month DATE NOT NULL,

    average_temperature NUMERIC(8,2),
    minimum_temperature NUMERIC(6,2),
    maximum_temperature NUMERIC(6,2),

    total_precipitation_mm NUMERIC(14,3),
    total_rainfall_mm NUMERIC(14,3),
    total_snowfall_cm NUMERIC(14,3),

    snowfall_days SMALLINT,
    frost_days SMALLINT,

    average_daylight_seconds NUMERIC(10,2),
    average_daily_max_wind_kmh NUMERIC(10,2),

    total_hdd NUMERIC(12,2),

    expected_days SMALLINT NOT NULL,
    available_days SMALLINT NOT NULL,

    metric_coverage JSONB NOT NULL,

    is_complete BOOLEAN NOT NULL DEFAULT FALSE,

    hdd_method VARCHAR(30) NOT NULL,
    source VARCHAR(100) NOT NULL,

    calculated_at TIMESTAMPTZ NOT NULL,

    CONSTRAINT fk_weather_monthly_location
        FOREIGN KEY (location_id)
        REFERENCES public.weather_locations(id)
        ON DELETE RESTRICT,

    CONSTRAINT uq_weather_monthly
        UNIQUE (location_id, month),

    CONSTRAINT chk_weather_month_first_day
        CHECK (EXTRACT(DAY FROM month) = 1),

    CONSTRAINT chk_weather_expected_days
        CHECK (
            expected_days BETWEEN 28 AND 31
            AND expected_days =
                (month + INTERVAL '1 month')::DATE - month
        ),

    CONSTRAINT chk_weather_available_days
        CHECK (available_days BETWEEN 0 AND expected_days),

    CONSTRAINT chk_weather_snow_days
        CHECK (snowfall_days BETWEEN 0 AND available_days),

    CONSTRAINT chk_weather_frost_days
        CHECK (frost_days BETWEEN 0 AND available_days),

    CONSTRAINT chk_weather_precipitation
        CHECK (total_precipitation_mm >= 0),

    CONSTRAINT chk_weather_rainfall
        CHECK (total_rainfall_mm >= 0),

    CONSTRAINT chk_weather_snowfall
        CHECK (total_snowfall_cm >= 0),

    CONSTRAINT chk_weather_hdd
        CHECK (total_hdd >= 0),

    CONSTRAINT chk_weather_daylight
        CHECK (
            average_daylight_seconds BETWEEN 0 AND 86400
        ),

    CONSTRAINT chk_weather_wind
        CHECK (average_daily_max_wind_kmh >= 0),

    CONSTRAINT chk_weather_temperature_range
        CHECK (
            minimum_temperature <= maximum_temperature
        ),

    CONSTRAINT chk_weather_coverage_json
        CHECK (JSONB_TYPEOF(metric_coverage) = 'object'),

    CONSTRAINT chk_weather_complete
        CHECK (
            NOT is_complete
            OR available_days = expected_days
        )
);

-- ==================================================
-- 9. WEATHER FORECAST CACHE
-- ==================================================

CREATE TABLE public.weather_forecast_cache (
    location_id BIGINT PRIMARY KEY,

    payload JSONB NOT NULL,
    source VARCHAR(100) NOT NULL,

    fetched_at TIMESTAMPTZ NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,

    forecast_start TIMESTAMPTZ NOT NULL,
    forecast_end TIMESTAMPTZ NOT NULL,

    CONSTRAINT fk_forecast_location
        FOREIGN KEY (location_id)
        REFERENCES public.weather_locations(id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_forecast_expiry
        CHECK (expires_at > fetched_at),

    CONSTRAINT chk_forecast_period
        CHECK (forecast_end > forecast_start),

    CONSTRAINT chk_forecast_payload
        CHECK (JSONB_TYPEOF(payload) = 'object')
);

-- ==================================================
-- 10. GOALS
-- ==================================================

CREATE TABLE public.goals (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    household_month_id BIGINT NOT NULL UNIQUE,

    target_kg_co2e NUMERIC(20,3) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_goal_month
        FOREIGN KEY (household_month_id)
        REFERENCES public.household_months(id)
        ON DELETE CASCADE,

    CONSTRAINT chk_goal_positive
        CHECK (
            target_kg_co2e > 0
            AND target_kg_co2e <> 'NaN'::NUMERIC
        )
);

-- ==================================================
-- 11. SESSIONS
-- ==================================================

CREATE TABLE public.sessions (
    sid VARCHAR PRIMARY KEY,

    sess JSON NOT NULL,

    expire TIMESTAMP(6) NOT NULL,

    user_id BIGINT GENERATED ALWAYS AS (
        (sess ->> 'userId')::BIGINT
    ) STORED,

    CONSTRAINT fk_session_user
        FOREIGN KEY (user_id)
        REFERENCES public.users(id)
        ON DELETE CASCADE,

    CONSTRAINT chk_session_json
        CHECK (JSON_TYPEOF(sess) = 'object')
);

-- ==================================================
-- AUTOMATIC UPDATED_AT
-- ==================================================

CREATE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON public.users
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_households_updated_at
BEFORE UPDATE ON public.households
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_household_months_updated_at
BEFORE UPDATE ON public.household_months
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_consumption_updated_at
BEFORE UPDATE ON public.consumption_records
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_goals_updated_at
BEFORE UPDATE ON public.goals
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

COMMIT;