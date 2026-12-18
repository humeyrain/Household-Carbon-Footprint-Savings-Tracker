-- Household Carbon Footprint & Savings Tracker
-- Initial database integrity tests
-- Run only against carbon_tracker_test

BEGIN;

DO $$
DECLARE
    v_user_id BIGINT;
    v_household_id BIGINT;
    v_month_id BIGINT;
    v_location_id BIGINT;
    v_factor_id BIGINT;
    v_email TEXT;
    v_count INTEGER;

BEGIN

    IF current_database() <> 'carbon_tracker_test' THEN
        RAISE EXCEPTION 'Tests require carbon_tracker_test';
    END IF;

    SELECT COUNT(*)
    INTO v_count
    FROM information_schema.tables
    WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
        AND table_name IN (
            'users',
            'households',
            'household_months',
            'consumption_records',
            'emission_factors',
            'weather_locations',
            'weather_daily',
            'weather_monthly',
            'weather_forecast_cache',
            'goals',
            'sessions'
        );

    IF v_count <> 11 THEN
        RAISE EXCEPTION 'Expected all 11 project tables';
    END IF;

    RAISE NOTICE 'PASS: All 11 tables exist';

    SELECT id INTO STRICT v_location_id
    FROM public.weather_locations
    WHERE location_code = 'ERZURUM_CENTER';

    RAISE NOTICE 'PASS: Erzurum location exists';

    v_email :=
        'test-' || txid_current() || '@example.invalid';

    INSERT INTO public.users (
        email,
        password_hash
    )
    VALUES (
        v_email,
        'SYNTHETIC_TEST_HASH_NOT_FOR_AUTHENTICATION'
    )
    RETURNING id INTO v_user_id;

    BEGIN
        INSERT INTO public.users (
            email,
            password_hash
        )
        VALUES (
            v_email,
            'TEST_HASH'
        );

        RAISE EXCEPTION 'Duplicate email accepted';

    EXCEPTION
        WHEN unique_violation THEN
            RAISE NOTICE 'PASS: Duplicate email rejected';
    END;

    INSERT INTO public.households (
        user_id,
        location_id
    )
    VALUES (
        v_user_id,
        v_location_id
    )
    RETURNING id INTO v_household_id;

    BEGIN
        UPDATE public.households
        SET default_members = 0
        WHERE id = v_household_id;

        RAISE EXCEPTION 'Invalid member count accepted';

    EXCEPTION
        WHEN check_violation THEN
            RAISE NOTICE 'PASS: Invalid member count rejected';
    END;

    INSERT INTO public.household_months (
        household_id,
        location_id,
        month,
        members,
        has_gas,
        heating_type,
        gas_includes_heating,
        uses_electric_heater,
        uses_air_conditioner,
        has_garden
    )
    VALUES (
        v_household_id,
        v_location_id,
        '2026-11-01',
        4,
        FALSE,
        'CENTRAL',
        FALSE,
        FALSE,
        FALSE,
        FALSE
    )
    RETURNING id INTO v_month_id;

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
    VALUES (
        'ELECTRICITY',
        0.5,
        'kWh',
        'kg CO2e',
        'Synthetic test fixture',
        'https://example.invalid',
        2026,
        'Test only',
        'Synthetic value',
        'Not a real emission factor',
        'TEST-' || txid_current(),
        FALSE
    )
    RETURNING id INTO v_factor_id;

    INSERT INTO public.consumption_records (
        household_month_id,
        resource_type,
        quantity,
        emission_factor_id
    )
    VALUES (
        v_month_id,
        'ELECTRICITY',
        0,
        v_factor_id
    );

    RAISE NOTICE 'PASS: Explicit zero consumption accepted';

    BEGIN
        UPDATE public.consumption_records
        SET quantity = -1
        WHERE household_month_id = v_month_id;

        RAISE EXCEPTION 'Negative consumption accepted';

    EXCEPTION
        WHEN check_violation THEN
            RAISE NOTICE 'PASS: Negative consumption rejected';
    END;

    BEGIN
        INSERT INTO public.consumption_records (
            household_month_id,
            resource_type,
            quantity,
            emission_factor_id
        )
        VALUES (
            v_month_id,
            'ELECTRICITY',
            100,
            v_factor_id
        );

        RAISE EXCEPTION 'Duplicate consumption accepted';

    EXCEPTION
        WHEN unique_violation THEN
            RAISE NOTICE 'PASS: Duplicate consumption rejected';
    END;

    BEGIN
        INSERT INTO public.consumption_records (
            household_month_id,
            resource_type,
            quantity,
            emission_factor_id
        )
        VALUES (
            v_month_id,
            'WATER',
            10,
            v_factor_id
        );

        RAISE EXCEPTION 'Incorrect factor association accepted';

    EXCEPTION
        WHEN foreign_key_violation THEN
            RAISE NOTICE 'PASS: Incorrect factor rejected';
    END;

    INSERT INTO public.goals (
        household_month_id,
        target_kg_co2e
    )
    VALUES (
        v_month_id,
        200
    );

    RAISE NOTICE 'PASS: Valid goal accepted';

    BEGIN
        UPDATE public.goals
        SET target_kg_co2e = 0
        WHERE household_month_id = v_month_id;

        RAISE EXCEPTION 'Invalid goal accepted';

    EXCEPTION
        WHEN check_violation THEN
            RAISE NOTICE 'PASS: Invalid goal rejected';
    END;

    INSERT INTO public.sessions (
        sid,
        sess,
        expire
    )
    VALUES (
        'TEST-SESSION-' || txid_current(),
        JSON_BUILD_OBJECT(
            'userId',
            v_user_id::TEXT
        ),
        CURRENT_TIMESTAMP + INTERVAL '1 hour'
    );

    DELETE FROM public.users
    WHERE id = v_user_id;

    IF EXISTS (
        SELECT 1 FROM public.households
        WHERE id = v_household_id
    ) OR EXISTS (
        SELECT 1 FROM public.household_months
        WHERE id = v_month_id
    ) OR EXISTS (
        SELECT 1 FROM public.consumption_records
        WHERE household_month_id = v_month_id
    ) OR EXISTS (
        SELECT 1 FROM public.goals
        WHERE household_month_id = v_month_id
    ) OR EXISTS (
        SELECT 1 FROM public.sessions
        WHERE user_id = v_user_id
    ) THEN
        RAISE EXCEPTION 'Account cascade failed';
    END IF;

    RAISE NOTICE 'PASS: Private data cascade deletion';

    IF NOT EXISTS (
        SELECT 1 FROM public.weather_locations
        WHERE id = v_location_id
    ) OR NOT EXISTS (
        SELECT 1 FROM public.emission_factors
        WHERE id = v_factor_id
    ) THEN
        RAISE EXCEPTION 'Shared data was removed';
    END IF;

    RAISE NOTICE 'PASS: Shared reference data preserved';

    RAISE NOTICE 'ALL INITIAL SCHEMA TESTS PASSED';

END;
$$;

ROLLBACK;