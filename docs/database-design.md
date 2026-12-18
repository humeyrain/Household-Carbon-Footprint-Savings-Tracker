# Household Carbon Footprint & Savings Tracker

# Database Design Document

- Version: 1.1
- Status: Development baseline draft
- Database Management System: PostgreSQL
- Database Type: Relational Database
- Database Name: carbon_tracker
- Target Region: Erzurum, Türkiye
- Architecture: Three-Tier Architecture
- Backend Architecture: Modular Monolith

## 1. Database Design Objectives

The database is designed to provide reliable,
consistent and secure storage for household
consumption tracking, emission calculations,
meteorological assessments and personalized
saving recommendations.

The main objectives are:

- Maintain relational data integrity.
- Prevent duplicate consumption records.
- Protect private household information.
- Preserve historical household characteristics.
- Maintain versioned emission factors.
- Store shared regional meteorological data.
- Separate historical and forecast weather data.
- Support historical consumption comparisons.
- Support monthly emission goals.
- Support secure session management.
- Minimize unnecessary data duplication.
- Support efficient reporting and calculations.

## 2. Database Technology

The system uses PostgreSQL as its relational
database management system.

The backend communicates with PostgreSQL through
the pg library using parameterized SQL queries
and connection pooling.

The frontend shall never communicate directly
with the database.

Database schema changes shall be maintained
through version-controlled SQL migration files.

## 3. Database Tables

The initial database design contains 11 tables:

1. users
2. households
3. household_months
4. consumption_records
5. emission_factors
6. weather_locations
7. weather_daily
8. weather_monthly
9. weather_forecast_cache
10. goals
11. sessions

Calculated emissions and generated recommendations
shall not require separate persistent tables
in the initial version.

## 4. Naming and Data Type Conventions

- Table names use lowercase snake_case.
- Column names use lowercase snake_case.
- Primary keys use the name id where applicable.
- Foreign keys use descriptive names ending in \_id.
- Entity identifiers use BIGINT identity columns.
- Calendar dates use DATE.
- Timestamps use TIMESTAMPTZ.
- Consumption and emission values use NUMERIC.
- Boolean household characteristics use BOOLEAN.
- Structured forecast and session data may use JSONB
  or JSON as required by their storage contracts.
- Missing optional data is represented by NULL.

All application calendar operations shall use
the Europe/Istanbul timezone.

Timestamps represent absolute instants, while
consumption months represent local calendar months.

## 5. Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--|| HOUSEHOLDS : owns
    USERS o|--o{ SESSIONS : authenticates

    WEATHER_LOCATIONS ||--o{ HOUSEHOLDS : locates
    WEATHER_LOCATIONS ||--o{ HOUSEHOLD_MONTHS : contextualizes

    HOUSEHOLDS ||--o{ HOUSEHOLD_MONTHS : contains

    HOUSEHOLD_MONTHS ||--o{ CONSUMPTION_RECORDS : records
    HOUSEHOLD_MONTHS ||--o| GOALS : defines

    EMISSION_FACTORS ||--o{ CONSUMPTION_RECORDS : applies

    WEATHER_LOCATIONS ||--o{ WEATHER_DAILY : contains
    WEATHER_LOCATIONS ||--o{ WEATHER_MONTHLY : summarizes
    WEATHER_LOCATIONS ||--o| WEATHER_FORECAST_CACHE : caches
```

Historical household months and monthly weather
summaries are matched using the reference location
and calendar month.

A historical weather summary is not required
for a consumption record to exist.

Daily weather records are used to derive monthly
weather summaries.

## 6. Table Definitions

### 6.1 users

Purpose:

Store registered user accounts.

| Column        | Data Type    | Constraints                         |
| ------------- | ------------ | ----------------------------------- |
| id            | BIGINT       | PRIMARY KEY, IDENTITY               |
| email         | VARCHAR(254) | NOT NULL, UNIQUE                    |
| password_hash | TEXT         | NOT NULL                            |
| created_at    | TIMESTAMPTZ  | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| updated_at    | TIMESTAMPTZ  | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

Business rules:

- Email addresses shall be normalized before storage.
- Email uniqueness shall be case-insensitive.
- The backend shall validate email format.
- Passwords shall never be stored in plain text.
- BCrypt password hashing shall be used.
- Account registration and associated household
  creation shall occur within one transaction.
- Password hashes shall never be returned to clients.

The application shall define and validate a password
policy compatible with BCrypt's input length limits.

### 6.2 weather_locations

Purpose:

Store regional meteorological reference locations.

The initial version uses one Erzurum city centre
reference location.

| Column        | Data Type    | Constraints                         |
| ------------- | ------------ | ----------------------------------- |
| id            | BIGINT       | PRIMARY KEY, IDENTITY               |
| location_code | VARCHAR(50)  | NOT NULL, UNIQUE                    |
| city_name     | VARCHAR(100) | NOT NULL                            |
| country_code  | CHAR(2)      | NOT NULL                            |
| latitude      | NUMERIC(8,5) | NOT NULL                            |
| longitude     | NUMERIC(8,5) | NOT NULL                            |
| timezone      | VARCHAR(100) | NOT NULL                            |
| is_active     | BOOLEAN      | NOT NULL, DEFAULT TRUE              |
| created_at    | TIMESTAMPTZ  | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

Coordinate constraints:

- Latitude must be between -90 and 90.
- Longitude must be between -180 and 180.

Initial reference location:

| Field         | Value           |
| ------------- | --------------- |
| location_code | ERZURUM_CENTER  |
| city_name     | Erzurum         |
| country_code  | TR              |
| latitude      | 39.90           |
| longitude     | 41.27           |
| timezone      | Europe/Istanbul |

The reference coordinates do not represent
the precise location of an individual household.

Reference coordinates shall not be silently changed
for an existing historical location.

A materially different reference location should
receive a separate location identifier.

### 6.3 households

Purpose:

Store the current default household profile.

| Column                       | Data Type   | Constraints                         |
| ---------------------------- | ----------- | ----------------------------------- |
| id                           | BIGINT      | PRIMARY KEY, IDENTITY               |
| user_id                      | BIGINT      | NOT NULL, UNIQUE, FOREIGN KEY       |
| location_id                  | BIGINT      | NOT NULL, FOREIGN KEY               |
| default_members              | SMALLINT    | Nullable until profile completion   |
| default_has_gas              | BOOLEAN     | Nullable until profile completion   |
| default_heating_type         | VARCHAR(30) | Nullable until profile completion   |
| default_gas_includes_heating | BOOLEAN     | Nullable until profile completion   |
| default_uses_electric_heater | BOOLEAN     | Nullable until profile completion   |
| default_uses_air_conditioner | BOOLEAN     | Nullable until profile completion   |
| default_has_garden           | BOOLEAN     | Nullable until profile completion   |
| profile_completed            | BOOLEAN     | NOT NULL, DEFAULT FALSE             |
| created_at                   | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| updated_at                   | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

Foreign keys:

- user_id references users(id).
- location_id references weather_locations(id).

Supported heating types:

- NATURAL_GAS
- CENTRAL
- ELECTRIC
- STOVE
- OTHER

Business rules:

- One user shall own exactly one household
  after successful registration.
- The household profile may initially be incomplete.
- Required profile fields must be completed before
  consumption management is enabled.
- Household member count must be between 1 and 30.
- The heating type must belong to the supported list.
- A household without a gas connection cannot
  report individually recorded gas heating.
- Individual natural gas heating requires an
  applicable household gas connection.
- Central heating may exist without an individually
  recorded household natural gas connection.
- Profile changes shall not automatically update
  previously recorded monthly contexts.

Deletion rule:

Deleting a user shall delete the associated
household through ON DELETE CASCADE.

### 6.4 household_months

Purpose:

Store month-specific household characteristics.

This table preserves historical household context
independently of the current default profile.

| Column               | Data Type   | Constraints                         |
| -------------------- | ----------- | ----------------------------------- |
| id                   | BIGINT      | PRIMARY KEY, IDENTITY               |
| household_id         | BIGINT      | NOT NULL, FOREIGN KEY               |
| location_id          | BIGINT      | NOT NULL, FOREIGN KEY               |
| month                | DATE        | NOT NULL                            |
| members              | SMALLINT    | NOT NULL                            |
| has_gas              | BOOLEAN     | NOT NULL                            |
| heating_type         | VARCHAR(30) | NOT NULL                            |
| gas_includes_heating | BOOLEAN     | NOT NULL                            |
| uses_electric_heater | BOOLEAN     | NOT NULL                            |
| uses_air_conditioner | BOOLEAN     | NOT NULL                            |
| has_garden           | BOOLEAN     | NOT NULL                            |
| created_at           | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| updated_at           | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

Foreign keys:

- household_id references households(id).
- location_id references weather_locations(id).

Unique constraint:

- UNIQUE(household_id, month)

Check constraints:

- members must be between 1 and 30.
- month must represent the first day of a month.
- heating_type must belong to the supported list.
- gas_includes_heating cannot be TRUE when
  has_gas is FALSE.

Month storage example:

November 2026 is stored as 2026-11-01.

The user interface may display this value as
November 2026 or Kasım 2026.

Business rules:

- The current household profile provides default
  values when creating a monthly context.
- Users must be allowed to confirm or correct
  household characteristics for a selected month.
- Existing historical contexts shall not be
  overwritten when the default profile changes.
- Future monthly contexts may be created for goals.
- Future consumption records are not permitted.
- Future goal-only contexts must be confirmed or
  updated before the first consumption entry.
- Changes to gas connection status must remain
  consistent with existing gas consumption records.
- A conflicting gas status update shall be rejected
  until the existing gas record is resolved.

Deletion rule:

Deleting a household shall delete its monthly
contexts through ON DELETE CASCADE.

### 6.5 emission_factors

Purpose:

Store documented and versioned emission factors.

| Column             | Data Type      | Constraints                         |
| ------------------ | -------------- | ----------------------------------- |
| id                 | BIGINT         | PRIMARY KEY, IDENTITY               |
| resource_type      | VARCHAR(20)    | NOT NULL                            |
| factor_value       | NUMERIC(24,12) | NOT NULL, positive                  |
| consumption_unit   | VARCHAR(20)    | NOT NULL                            |
| emission_unit      | VARCHAR(20)    | NOT NULL                            |
| source_name        | TEXT           | NOT NULL                            |
| source_url         | TEXT           | NOT NULL                            |
| source_year        | SMALLINT       | NOT NULL                            |
| geographical_scope | TEXT           | NOT NULL                            |
| methodology        | TEXT           | NOT NULL                            |
| limitations        | TEXT           | NOT NULL                            |
| version            | VARCHAR(30)    | NOT NULL                            |
| is_active          | BOOLEAN        | NOT NULL, DEFAULT TRUE              |
| created_at         | TIMESTAMPTZ    | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

Supported resource types:

- ELECTRICITY
- NATURAL_GAS
- WATER

Unique constraints:

- UNIQUE(resource_type, version)
- UNIQUE(id, resource_type)

A partial unique index shall allow at most one
active factor per resource type.

Initial reference values:

| Resource    | Factor Value | Consumption Unit |
| ----------- | -----------: | ---------------- |
| ELECTRICITY |        0.469 | kWh              |
| NATURAL_GAS | 1.9356417234 | Sm3              |
| WATER       |        0.149 | m3               |

Emission unit:

kg CO2e

Source considerations:

- Electricity uses the stated Türkiye 2023
  distribution-connected consumption reference.
- Natural gas uses the documented calculated
  reference estimate.
- Water supply uses an international proxy.

The original sources, exact URLs, years,
conversion assumptions and methodology shall be
verified before activating the initial factor set.

The water factor must not be represented as
a verified Türkiye or Erzurum-specific factor.

Business rules:

- Existing factor values shall remain immutable
  after being used by consumption records.
- New factor values shall receive new versions.
- Historical records shall retain their applicable
  factor identifiers.
- Existing records shall not silently switch
  to newly activated factors.
- Factors referenced by consumption records
  shall not be deleted.
- Weather conditions shall not change
  emission factor values.

### 6.6 consumption_records

Purpose:

Store monthly electricity, natural gas and
water consumption.

| Column             | Data Type     | Constraints                         |
| ------------------ | ------------- | ----------------------------------- |
| id                 | BIGINT        | PRIMARY KEY, IDENTITY               |
| household_month_id | BIGINT        | NOT NULL, FOREIGN KEY               |
| resource_type      | VARCHAR(20)   | NOT NULL                            |
| quantity           | NUMERIC(18,3) | NOT NULL, non-negative              |
| emission_factor_id | BIGINT        | NOT NULL                            |
| created_at         | TIMESTAMPTZ   | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| updated_at         | TIMESTAMPTZ   | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

Foreign keys:

- household_month_id references household_months(id).
- The combination of emission_factor_id and
  resource_type references emission_factors
  using its id and resource_type unique key.

Unique constraint:

- UNIQUE(household_month_id, resource_type)

Supported resources and units:

| Resource    | Unit |
| ----------- | ---- |
| ELECTRICITY | kWh  |
| NATURAL_GAS | Sm3  |
| WATER       | m3   |

Business rules:

- Negative quantities are prohibited.
- Explicit zero consumption is valid.
- Missing consumption is represented by an
  absent record rather than a fabricated zero.
- At most one record per household, month
  and resource is permitted.
- Input with more than three decimal places
  must be rejected before database conversion.
- Future consumption months are prohibited.
- Natural gas records are accepted only for
  applicable monthly household contexts.
- Resource type and emission factor type
  must match.
- Updating an existing consumption quantity
  shall preserve its assigned emission factor.
- All records within a report shall use their
  documented applicable factors.

The initial version uses a fixed verified
factor set.

Changing factor versions in a future release
requires an explicit factor assignment policy.

PostgreSQL NUMERIC columns may round excessive
decimal places during conversion. Therefore,
strict precision validation shall occur in
the backend before insertion.

Deletion rule:

Deleting a monthly household context shall
delete its consumption records.

Deletion of referenced emission factors
shall be restricted.

### 6.7 weather_daily

Purpose:

Store validated daily historical meteorological
data for shared regional reference locations.

| Column             | Data Type     | Constraints           |
| ------------------ | ------------- | --------------------- |
| id                 | BIGINT        | PRIMARY KEY, IDENTITY |
| location_id        | BIGINT        | NOT NULL, FOREIGN KEY |
| weather_date       | DATE          | NOT NULL              |
| temperature_mean   | NUMERIC(6,2)  | NULL allowed          |
| temperature_min    | NUMERIC(6,2)  | NULL allowed          |
| temperature_max    | NUMERIC(6,2)  | NULL allowed          |
| precipitation_mm   | NUMERIC(12,3) | NULL allowed          |
| rainfall_mm        | NUMERIC(12,3) | NULL allowed          |
| snowfall_cm        | NUMERIC(12,3) | NULL allowed          |
| wind_speed_max_kmh | NUMERIC(10,2) | NULL allowed          |
| daylight_seconds   | NUMERIC(10,2) | NULL allowed          |
| hdd                | NUMERIC(10,2) | NULL allowed          |
| source             | VARCHAR(100)  | NOT NULL              |
| source_dataset     | TEXT          | NOT NULL              |
| hdd_method         | VARCHAR(30)   | NOT NULL              |
| fetched_at         | TIMESTAMPTZ   | NOT NULL              |

Foreign key:

- location_id references weather_locations(id).

Unique constraint:

- UNIQUE(location_id, weather_date)

Meteorological units:

- Temperature: degrees Celsius.
- Precipitation: millimetres.
- Rainfall: millimetres.
- Snowfall: centimetres.
- Wind speed: kilometres per hour.
- Daylight duration: seconds.
- HDD: degree-days.

Check constraints:

- Precipitation cannot be negative.
- Rainfall cannot be negative.
- Snowfall cannot be negative.
- Wind speed cannot be negative.
- Daylight duration must be between 0 and 86400.
- HDD cannot be negative.
- Minimum temperature cannot exceed maximum temperature.
- Mean temperature must be within the available
  minimum and maximum temperature boundaries.

Business rules:

- Missing meteorological values remain NULL.
- Missing temperature shall produce NULL HDD.
- Forecast data shall not be inserted into
  the historical daily weather table.
- API dates, units and response structure shall
  be validated before insertion.
- Duplicate dates shall be prevented.
- Historical data may be refreshed when the
  source provides revised or previously missing data.
- Source and retrieval information shall be preserved.

Rainfall, total precipitation and snowfall
represent different measurements.

Snowfall depth shall not be directly added
to rainfall millimetres.

### 6.8 weather_monthly

Purpose:

Store monthly meteorological summaries derived
from validated daily historical records.

| Column                     | Data Type     | Constraints             |
| -------------------------- | ------------- | ----------------------- |
| id                         | BIGINT        | PRIMARY KEY, IDENTITY   |
| location_id                | BIGINT        | NOT NULL, FOREIGN KEY   |
| month                      | DATE          | NOT NULL                |
| average_temperature        | NUMERIC(8,2)  | NULL allowed            |
| minimum_temperature        | NUMERIC(6,2)  | NULL allowed            |
| maximum_temperature        | NUMERIC(6,2)  | NULL allowed            |
| total_precipitation_mm     | NUMERIC(14,3) | NULL allowed            |
| total_rainfall_mm          | NUMERIC(14,3) | NULL allowed            |
| total_snowfall_cm          | NUMERIC(14,3) | NULL allowed            |
| snowfall_days              | SMALLINT      | NULL allowed            |
| frost_days                 | SMALLINT      | NULL allowed            |
| average_daylight_seconds   | NUMERIC(10,2) | NULL allowed            |
| average_daily_max_wind_kmh | NUMERIC(10,2) | NULL allowed            |
| total_hdd                  | NUMERIC(12,2) | NULL allowed            |
| expected_days              | SMALLINT      | NOT NULL                |
| available_days             | SMALLINT      | NOT NULL                |
| metric_coverage            | JSONB         | NOT NULL                |
| is_complete                | BOOLEAN       | NOT NULL, DEFAULT FALSE |
| hdd_method                 | VARCHAR(30)   | NOT NULL                |
| source                     | VARCHAR(100)  | NOT NULL                |
| calculated_at              | TIMESTAMPTZ   | NOT NULL                |

Foreign key:

- location_id references weather_locations(id).

Unique constraint:

- UNIQUE(location_id, month)

Check constraints:

- month must represent the first day of a month.
- expected_days must be between 28 and 31.
- available_days cannot be negative.
- available_days cannot exceed expected_days.
- Snowfall days and frost days cannot exceed
  expected_days.
- Accumulated precipitation, snowfall and HDD
  cannot be negative.
- Day counts cannot be negative.

Business rules:

- expected_days shall be calculated from the
  selected calendar month, including leap years.
- available_days shall count distinct stored
  dates within the month.
- metric_coverage shall store the number of
  valid daily values for each required indicator.
- Complete date coverage does not automatically
  mean complete meteorological variable coverage.
- Each indicator shall be evaluated according
  to its own data availability.
- An incomplete monthly indicator shall not
  be presented as a complete monthly total.
- A complete HDD comparison requires valid mean
  temperatures for every day in the compared periods.
- is_complete shall be TRUE only for a closed
  month with all required meteorological data.
- Monthly summaries shall be recalculated when
  associated historical daily data changes.

Example metric_coverage:

```json
{
  "temperature_mean_days": 30,
  "temperature_min_days": 30,
  "temperature_max_days": 30,
  "precipitation_days": 30,
  "rainfall_days": 30,
  "snowfall_days": 30,
  "daylight_days": 30,
  "wind_days": 30,
  "hdd_days": 30
}
```

The example represents a complete 30-day month.

This JSON structure shall be validated by
the backend.

### 6.9 weather_forecast_cache

Purpose:

Temporarily store current and forecast
meteorological information.

| Column         | Data Type    | Constraints              |
| -------------- | ------------ | ------------------------ |
| location_id    | BIGINT       | PRIMARY KEY, FOREIGN KEY |
| payload        | JSONB        | NOT NULL                 |
| source         | VARCHAR(100) | NOT NULL                 |
| fetched_at     | TIMESTAMPTZ  | NOT NULL                 |
| expires_at     | TIMESTAMPTZ  | NOT NULL                 |
| forecast_start | TIMESTAMPTZ  | NOT NULL                 |
| forecast_end   | TIMESTAMPTZ  | NOT NULL                 |

Foreign key:

- location_id references weather_locations(id).

Check constraints:

- expires_at must be later than fetched_at.
- forecast_end must be later than forecast_start.
- payload must contain a valid normalized
  forecast object.

Business rules:

- Forecast data shall be stored separately
  from historical meteorological data.
- Only one current forecast cache entry
  is required per reference location.
- New validated forecast responses may replace
  previous cache entries.
- An initial cache duration of three hours
  is proposed.
- Expired forecast data shall not trigger
  current preventive recommendations.
- The user interface shall display forecast
  validity and update information.
- Cached forecast values must not be treated
  as verified historical weather records.
- API failures shall not affect consumption
  recording or emission calculations.

### 6.10 goals

Purpose:

Store household monthly emission targets.

| Column             | Data Type     | Constraints                         |
| ------------------ | ------------- | ----------------------------------- |
| id                 | BIGINT        | PRIMARY KEY, IDENTITY               |
| household_month_id | BIGINT        | NOT NULL, UNIQUE, FOREIGN KEY       |
| target_kg_co2e     | NUMERIC(20,3) | NOT NULL, positive                  |
| created_at         | TIMESTAMPTZ   | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| updated_at         | TIMESTAMPTZ   | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

Foreign key:

- household_month_id references household_months(id).

Business rules:

- One emission goal per household month
  is permitted.
- Goal values must be positive.
- Goals may be created or updated for current
  or future eligible months.
- Creating a future goal may create the associated
  monthly household context within one transaction.
- Historical goals shall not be silently modified.
- Goal status shall be derived from consumption
  completeness, month status and estimated emissions.

Supported derived statuses:

- MET
- EXCEEDED
- PENDING
- NO_GOAL

Status calculation:

- Closed and complete month with emissions at
  or below the target: MET.
- Closed and complete month with emissions
  above the target: EXCEEDED.
- Open or incomplete month with a goal: PENDING.
- No saved goal: NO_GOAL.

Goal status is not stored as a redundant
database column.

Deletion rule:

Deleting a monthly household context shall
delete its associated goal.

### 6.11 sessions

Purpose:

Store server-side authentication sessions.

The session schema shall remain compatible with
the selected PostgreSQL session store.

Planned base structure:

| Column  | Data Type    | Constraints               |
| ------- | ------------ | ------------------------- |
| sid     | VARCHAR      | PRIMARY KEY               |
| sess    | JSON         | NOT NULL                  |
| expire  | TIMESTAMP(6) | NOT NULL                  |
| user_id | BIGINT       | Nullable user association |

The sid, sess and expire columns follow the
planned connect-pg-simple session storage contract.

The user_id association may be implemented as
a generated column derived from the authenticated
userId stored inside the session JSON.

The final SQL migration shall verify this
integration against the selected package version.

Business rules:

- The application shall use server-side sessions.
- Guest sessions may have no user association.
- Authenticated sessions shall identify the user.
- User passwords shall not be stored in session data.
- Session expiration shall be enforced.
- Expired sessions shall be periodically removed.
- Session identifiers shall be regenerated
  after successful login.
- Logout shall invalidate the current session.
- Account deletion shall invalidate all sessions
  associated with the deleted user.
- Session identifiers shall not appear in logs.
- Session storage shall be inaccessible to
  ordinary application users.

Session security:

- The browser shall receive a signed session cookie.
- The cookie shall use HttpOnly.
- Secure shall be enabled in HTTPS production.
- SameSite and CSRF protection shall be configured.
- Session signing secrets shall remain outside Git.

The existing presentation mentions hashed
session identifiers.

If this requirement is retained, an additional
compatible session-store adapter must be implemented
and tested because the default session store
does not itself guarantee hashed database keys.

The final security design shall document the
selected session identifier storage policy.

## 7. Database Relationships

### User and Household

Relationship: One-to-One.

One registered user owns one household.

The unique user_id constraint prevents multiple
households from being assigned to the same user.

### Household and Monthly Context

Relationship: One-to-Many.

One household may have multiple monthly contexts.

Each context belongs to exactly one household.

### Monthly Context and Consumption Records

Relationship: One-to-Many.

A monthly context may contain up to three
different resource consumption records.

Each record belongs to one monthly context.

### Emission Factor and Consumption Record

Relationship: One-to-Many.

One documented emission factor may be referenced
by multiple consumption records.

Each consumption record references one applicable
factor of the matching resource type.

### Monthly Context and Goal

Relationship: One-to-Zero-or-One.

A monthly context may have no goal or one goal.

### Weather Location and Household

Relationship: One-to-Many.

Multiple households may share one regional
meteorological reference location.

### Weather Location and Monthly Context

Relationship: One-to-Many.

Historical monthly contexts preserve their
applicable regional location.

### Weather Location and Daily Weather

Relationship: One-to-Many.

One location may contain many historical daily
meteorological records.

### Weather Location and Monthly Weather

Relationship: One-to-Many.

One location may contain many monthly summaries.

### Weather Location and Forecast Cache

Relationship: One-to-Zero-or-One.

Each location may have one current forecast
cache entry.

### User and Sessions

Relationship: One-to-Many.

One user may have multiple authenticated sessions.

Guest sessions may exist without a user association.

## 8. Primary Keys and Foreign Keys

Every entity table shall have a primary key.

The forecast cache uses location_id as its
primary key.

The session table uses sid as its primary key.

Foreign keys shall enforce valid relationships
between associated database records.

Foreign keys referencing private household data
shall support controlled cascading deletion.

Shared weather and emission reference data
shall use restricted deletion where appropriate.

## 9. Database Normalization

The database design aims to satisfy Third
Normal Form where practical.

Design principles:

- Each table represents a defined entity
  or responsibility.
- Repeating resource values are stored as
  separate consumption records.
- Household properties are separated from
  account authentication information.
- Emission factors are stored independently
  of consumption values.
- Regional weather data is shared across
  households.
- Goals are separated from consumption records.

Intentional derived or historical storage:

- Monthly household contexts preserve historical
  snapshots of household characteristics.
- Monthly weather summaries store derived
  aggregates for reporting efficiency.
- Forecast payloads use JSONB for normalized
  external response caching.
- Session JSON follows the session-store contract.

These design choices shall be documented and
maintained consistently.

## 10. Data Integrity Rules

### 10.1 Entity Integrity

Primary keys shall be unique and non-null.

### 10.2 Referential Integrity

Foreign keys shall prevent invalid relationships.

### 10.3 Domain Integrity

Check constraints and backend validation shall
prevent invalid resource types, member counts,
negative values and unsupported heating types.

### 10.4 Uniqueness

The database shall prevent:

- Duplicate normalized email addresses.
- Multiple households for one user.
- Duplicate household monthly contexts.
- Duplicate resource records for the same month.
- Duplicate daily weather dates for one location.
- Duplicate monthly weather summaries.
- Multiple goals for the same household month.

### 10.5 Cross-Table Business Rules

Some rules require more than a simple SQL
CHECK constraint.

Examples:

- Preventing future consumption periods.
- Checking gas connection status before
  inserting gas consumption.
- Preventing conflicting gas status changes.
- Confirming historical household context.
- Enforcing consumption period eligibility.
- Validating factor assignment policies.

These rules shall be enforced in backend services
using appropriate database transactions and
database triggers when necessary.

Database migrations shall document which rules
are enforced by constraints, triggers or services.

## 11. Consumption Completeness

A monthly household report is complete when:

- Electricity consumption exists.
- Water consumption exists.
- Natural gas consumption exists if has_gas
  is TRUE for the monthly context.

When has_gas is FALSE:

- Natural gas consumption is not required.
- Natural gas emissions are treated as zero
  for the scoped monthly report.

When a required consumption record is missing:

- Available resource emissions may be displayed.
- The monthly total is marked incomplete.
- Complete per-person emissions are unavailable.
- Goal status remains pending.

An explicit consumption quantity of zero is valid.

Weather data availability does not determine
emission calculation completeness.

Consumption completeness and calendar-month closure
are separate conditions.

## 12. Emission Calculation Strategy

Emission values shall be calculated from
stored consumption and applicable factors.

Formula:

Estimated Emissions =
Consumption Quantity x Emission Factor

Monthly Total =
Electricity Emissions

- Natural Gas Emissions
- Water Supply Emissions

Per-Person Emissions =
Monthly Total / Monthly Household Members

Calculations shall use decimal arithmetic.

Final displayed values shall be rounded
to two decimal places.

Intermediate calculation values shall retain
sufficient precision.

Estimated emissions shall not be stored in
a redundant emissions table.

Historical reports shall use the emission factor
identifier associated with each consumption record.

When comparing emission reductions across
different factor versions, the system shall
disclose the factor difference or use a
consistent documented factor basis.

## 13. Meteorological Calculation Strategy

### 13.1 Daily HDD

The system uses the Eurostat 15/18 method.

If daily mean temperature is at or below 15°C:

Daily HDD = 18 - Mean Temperature

If daily mean temperature is above 15°C:

Daily HDD = 0

If mean temperature is missing:

Daily HDD = NULL

### 13.2 Monthly HDD

Monthly HDD is the sum of daily HDD values
within the corresponding calendar month.

A complete monthly HDD value requires valid
temperature coverage for every day of the month.

Partial HDD data must not be used as a
complete monthly comparison baseline.

### 13.3 Monthly Temperature

Monthly average temperature is calculated
from daily mean temperature values.

Monthly minimum temperature is derived from
available daily minimum temperatures.

Monthly maximum temperature is derived from
available daily maximum temperatures.

Coverage and completeness information must
accompany incomplete indicators.

### 13.4 Snowfall Days

A snowfall day is a day with a valid
snowfall amount greater than zero.

Missing snowfall data shall not be counted
as a day without snowfall.

### 13.5 Frost Days

A frost day is a day with a valid daily
minimum temperature below 0°C.

Missing minimum temperatures shall not be
counted as frost-free days.

### 13.6 Precipitation and Rainfall

Monthly precipitation and rainfall are calculated
by summing their respective daily values.

Snowfall shall be aggregated separately
using its documented measurement unit.

### 13.7 Meteorological Matching

Historical meteorological data shall be matched
to consumption using:

- Reference location identifier.
- Calendar year and month.
- Europe/Istanbul timezone.
- Appropriate data coverage.

Forecast data shall never be used as
completed historical meteorological data.

## 14. Historical Comparison Support

The database shall support:

- Previous-month comparisons.
- Previous three valid completed months.
- Previous-year same-month comparisons.
- Six-month historical reports.
- Twelve-month historical reports.
- Household and per-person comparisons.
- Daily-normalized consumption indicators.
- Monthly consumption and HDD trends.

Natural gas comparisons shall not require
a complete year of user records.

Heating-related gas comparisons shall consider
historical heating type and whether recorded
gas consumption includes space heating.

Historical comparisons shall use closed and
comparable consumption periods.

Open monthly consumption records shall be
displayed as provisional data.

## 15. Indexing Strategy

Primary keys and unique constraints automatically
provide indexes for their associated keys.

Additional indexes shall be considered for
frequently accessed foreign keys and queries.

Planned indexes:

| Table               | Columns or Purpose                |
| ------------------- | --------------------------------- |
| users               | Normalized email uniqueness       |
| households          | user_id uniqueness                |
| households          | location_id                       |
| household_months    | household_id, month               |
| household_months    | location_id                       |
| consumption_records | household_month_id, resource_type |
| consumption_records | emission_factor_id, resource_type |
| emission_factors    | resource_type, version            |
| emission_factors    | Active factor uniqueness          |
| weather_daily       | location_id, weather_date         |
| weather_monthly     | location_id, month                |
| goals               | household_month_id uniqueness     |
| sessions            | expire                            |
| sessions            | user_id                           |

Indexes already provided by primary keys
or unique constraints shall not be unnecessarily
duplicated.

Actual index requirements shall be evaluated
using query execution plans and performance tests.

## 16. Transaction Management

Transactions shall be used for operations
that require multiple consistent changes.

Examples:

- Creating a user and household.
- Creating a monthly context and consumption records.
- Updating conflicting household and gas information.
- Creating a future goal and monthly context.
- Activating a new emission factor version.
- Updating daily weather and recalculating
  the affected monthly summary.
- Deleting an account and associated data.

Transaction behavior:

1. Begin transaction.
2. Validate related records and business rules.
3. Execute required database operations.
4. Commit if all operations succeed.
5. Roll back if an operation fails.

External weather requests shall not be performed
inside long-running database transactions.

Concurrent requests shall be controlled using
appropriate constraints, atomic upsert operations
and row locking where necessary.

## 17. Account Deletion and Cascading Rules

Account deletion requires:

- An authenticated session.
- Password verification.
- Explicit user confirmation.

Private data deletion order shall be consistent
with the defined foreign key relationships.

Deleting a user shall remove:

- Associated authenticated sessions.
- Household profile.
- Historical household contexts.
- Electricity consumption records.
- Natural gas consumption records.
- Water consumption records.
- Monthly goals.

Shared reference data shall remain:

- Weather locations.
- Historical daily weather.
- Monthly weather summaries.
- Forecast cache.
- Emission factors.

Shared regional weather records are not
individual household records.

Account deletion shall be transactional.

The implementation shall prevent authenticated
sessions from being recreated for a deleted account.

## 18. Database Security

The application shall use a dedicated database
account instead of the PostgreSQL administrator
account for ordinary runtime operations.

Security measures:

- Parameterized SQL queries.
- Least-privilege database access.
- Separate migration and runtime privileges
  where practical.
- Backend ownership verification.
- Secure password hashing.
- Protected session storage.
- Environment-based connection configuration.
- Transaction management.
- Database connection pooling.
- Secure error handling.
- Restricted production database access.

Database passwords shall not be hardcoded
in frontend or backend source files.

Real database credentials shall be stored
in local environment configuration or
production secret management.

Credentials shall not be committed to GitHub.

The application shall never return raw
database errors or password hashes to users.

## 19. Database Environment Configuration

Planned environments:

### Development

Database name: carbon_tracker

Used for local application development.

### Testing

Database name: carbon_tracker_test

Used for automated integration tests.

Testing shall not modify development or
production user data.

### Production

A separate production database shall be
configured if the application is deployed.

Production credentials shall differ from
development and testing credentials.

## 20. Database Directory Structure

```text
database/
├── migrations/
│   ├── 001_initial_schema.sql
│   └── 002_indexes.sql
├── seeds/
│   ├── 001_weather_locations.sql
│   ├── 002_emission_factors.sql
│   └── demo_data.sql
└── README.md
```

Additional migration files shall be created
when the database schema changes.

Seed files shall be separated from schema
migration files.

Demo data shall not be automatically inserted
into a production database.

The emission factor seed file shall contain
verified and documented reference values.

## 21. Initial Seed Data

The initial database requires:

- Erzurum reference location.
- Verified electricity emission factor.
- Verified natural gas emission factor.
- Documented water supply proxy factor.

Initial meteorological data shall be retrieved
from the configured Open-Meteo historical API.

Demo consumption records may be generated
for testing and presentation.

Demo records shall be clearly identified as
synthetic and shall not contain real personal data.

## 22. Backup and Recovery

The application database shall support
PostgreSQL backup and restoration procedures.

Planned measures:

- Backup before destructive schema migrations.
- Maintain version-controlled SQL migrations.
- Protect backup files from unauthorized access.
- Exclude backup files from GitHub.
- Test restoration procedures before production use.
- Define backup retention for deployed environments.

Backup and recovery tests shall use appropriate
isolated environments.

## 23. Database Testing

Database tests shall include:

- Primary key uniqueness.
- Foreign key integrity.
- Duplicate email rejection.
- Duplicate household rejection.
- Duplicate monthly context rejection.
- Duplicate consumption record rejection.
- Negative consumption rejection.
- Excessive decimal precision validation.
- Invalid member count rejection.
- Invalid resource type rejection.
- Invalid heating type rejection.
- Invalid factor association rejection.
- Future consumption rejection.
- Valid zero consumption acceptance.
- Missing consumption handling.
- Gas connection consistency.
- Historical household context preservation.
- Emission factor version preservation.
- Daily weather uniqueness.
- Monthly weather uniqueness.
- Missing meteorological value handling.
- Meteorological coverage validation.
- HDD calculation accuracy.
- Forecast and historical data separation.
- Goal uniqueness.
- Positive goal validation.
- Transaction rollback.
- Unauthorized data access rejection.
- Account deletion cascading behavior.
- Session invalidation.
- Concurrent duplicate request handling.
- Report query performance.

## 24. Requirements Traceability

| Requirement    | Related Tables                                                                 |
| -------------- | ------------------------------------------------------------------------------ |
| FR-01, FR-02   | users, households, sessions                                                    |
| FR-03, FR-04   | households, household_months                                                   |
| FR-05 to FR-09 | household_months, consumption_records                                          |
| FR-10 to FR-12 | consumption_records, emission_factors, household_months                        |
| FR-13, FR-14   | consumption_records, household_months, weather_monthly                         |
| FR-15          | consumption_records, household_months, weather_monthly, weather_forecast_cache |
| FR-16, FR-17   | goals, household_months, consumption_records                                   |
| FR-18, FR-19   | users, sessions, households and dependent private tables                       |
| FR-20          | emission_factors                                                               |
| FR-21, FR-22   | weather_locations, weather_daily, weather_monthly                              |
| FR-23          | consumption_records, household_months, weather_monthly                         |
| FR-24          | households, weather_forecast_cache                                             |
| FR-25          | weather_daily, weather_monthly, weather_forecast_cache                         |

## 25. Database Design Limitations

- Consumption data is manually entered.
- Calendar-month consumption records are used.
- Regional weather data does not represent
  individual building conditions.
- HDD does not directly measure actual
  household heating energy use.
- Weather data may contain missing or revised values.
- Water emissions use a documented proxy factor.
- Historical comparisons depend on available
  and comparable consumption records.
- Generated recommendations do not establish
  causal relationships or guarantee savings.

## 26. Related Project Documents

- requirements.md
- architecture.md
- decision-rules.md
- api-design.md
- test-plan.md
- group-responsibilities.md

This document defines the planned logical and
physical database design.

The final SQL schema, session-store integration,
cross-table constraints, migrations and test
results shall be verified during implementation.
