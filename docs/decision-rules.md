# Household Carbon Footprint & Savings Tracker

# Decision Rules and Recommendation Algorithms

- Version: 1.1
- Rule Set Version: V1
- Status: Development baseline draft
- Target Region: Erzurum, Türkiye
- Decision Method: Deterministic Rule-Based System
- Recommendation Method: Context-Aware Rule Filtering
- Application Language: Turkish

## 1. Purpose

This document defines the calculation algorithms,
historical comparison methods, meteorological
indicators, decision rules and personalized
recommendation mechanisms of the system.

The system evaluates household electricity,
natural gas and water consumption using
historical consumption records, household
characteristics and regional meteorological data.

The system does not use machine learning
or Large Language Models.

All decisions must be deterministic,
explainable, reproducible and testable.

## 2. Main System Principles

1. Weather conditions do not modify emission factors.
2. Missing data is different from zero.
3. Household characteristics are period-specific.
4. Historical and forecast weather remain separate.
5. Consumption increases do not automatically
   indicate inefficient resource use.
6. Weather does not prove the cause of a
   consumption change.
7. Recommendations do not guarantee savings.
8. Inapplicable recommendations must be filtered.
9. A full year of consumption history is not required.
10. Every assessment must explain its reasoning.

## 3. Input Data

### 3.1 Household Characteristics

- Reference location identifier.
- Household member count.
- Natural gas connection status.
- Primary heating type.
- Whether recorded gas includes space heating.
- Additional electric heater usage.
- Air conditioner usage.
- Garden or outdoor irrigation availability.

Supported heating types:

- NATURAL_GAS
- CENTRAL
- ELECTRIC
- STOVE
- OTHER

Historical assessments shall use the household
characteristics of the selected historical month.

Forecast recommendations shall use the
current household profile.

### 3.2 Consumption Data

- Selected calendar month.
- Electricity consumption in kWh.
- Corrected natural gas consumption in Sm3.
- Water consumption in m3.
- Applicable emission factor identifiers.
- Historical consumption quantities.
- Monthly household context.
- Monthly emission goals, when available.

### 3.3 Historical Meteorological Data

- Daily mean temperature in degrees Celsius.
- Daily minimum temperature.
- Daily maximum temperature.
- Daily total precipitation in millimetres.
- Daily rainfall in millimetres.
- Daily snowfall in centimetres.
- Daily maximum wind speed in km/h.
- Daily daylight duration in seconds.

### 3.4 Forecast Data

- Current weather information.
- Forecast minimum temperature.
- Forecast maximum temperature.
- Forecast rainfall.
- Forecast snowfall.
- Forecast maximum wind speed.
- Forecast validity period.
- Data retrieval time.
- Cache expiration time.

### 3.5 Data Quality Information

- Missing consumption records.
- Available meteorological dates.
- Expected number of days.
- Variable-specific meteorological coverage.
- Period closure status.
- Household context comparability.
- Weather data availability.
- Weather data source.
- Forecast freshness.

## 4. Rule Configuration

All numerical decision thresholds shall be
maintained in a centralized configuration.

| Parameter                         | Initial Value |
| --------------------------------- | ------------: |
| HIGH_CONSUMPTION_INCREASE_PERCENT |            20 |
| HDD_HEATING_THRESHOLD_C           |            15 |
| HDD_BASE_TEMPERATURE_C            |            18 |
| HDD_SIMILARITY_TOLERANCE_PERCENT  |            10 |
| FROST_THRESHOLD_C                 |             0 |
| HOT_DAY_THRESHOLD_C               |            30 |
| DRY_DAY_PRECIPITATION_MM          |             1 |
| RAIN_DAY_THRESHOLD_MM             |             1 |
| SIGNIFICANT_SNOWFALL_CM           |             5 |
| WINDY_DAY_THRESHOLD_KMH           |            40 |
| DAYLIGHT_CHANGE_THRESHOLD_PERCENT |            10 |
| DRY_STREAK_DAYS                   |             3 |
| FORECAST_HORIZON_DAYS             |             3 |
| FORECAST_CACHE_DURATION_HOURS     |             3 |
| MAX_HOUSEHOLD_MEMBERS             |            30 |
| MAX_CONSUMPTION_DECIMAL_PLACES    |             3 |

The HDD method follows the Eurostat 15/18 method.

The 20% consumption trigger is retained from
the existing project requirements.

Other numerical recommendation thresholds
are project-defined initial parameters.

They are not universal scientific limits,
official weather warning thresholds or
proof of inefficient consumption.

Threshold changes shall be versioned
and covered by regression tests.

## 5. Consumption Validation Algorithm

Algorithm ID: ALG-01

Inputs:

- Authenticated user.
- Selected month.
- Resource type.
- Consumption quantity.
- Monthly household context.

Validation steps:

1. Verify the authenticated session.
2. Verify ownership of the household context.
3. Validate the selected calendar month.
4. Reject future consumption periods.
5. Validate the resource type.
6. Validate the consumption quantity.
7. Reject negative quantities.
8. Reject input exceeding three decimal places.
9. Verify applicable gas connection status.
10. Reject duplicate month-resource records.
11. Verify the applicable emission factor.
12. Save the validated record.

Explicit zero consumption is accepted.

Missing values shall not be converted to zero.

Invalid operations shall not modify
previously stored valid records.

## 6. Consumption Completeness Algorithm

Algorithm ID: ALG-02

Required records:

- Electricity.
- Water.
- Natural gas when has_gas is TRUE.

Rules:

IF electricity is missing:
Monthly report is incomplete.

IF water is missing:
Monthly report is incomplete.

IF has_gas is TRUE and gas is missing:
Monthly report is incomplete.

IF has_gas is FALSE:
Natural gas is not required.
Scoped natural gas emissions equal zero.

IF all required records are available:
Consumption data is complete.

Consumption completeness and month closure
are evaluated separately.

An open month may contain valid records
but remains provisional.

Weather data availability does not determine
consumption completeness.

## 7. Emission Calculation Algorithm

Algorithm ID: ALG-03

### 7.1 Resource Emissions

Resource Emissions =
Consumption Quantity x Applicable Emission Factor

Initial reference factors:

| Resource     |         Reference Factor |
| ------------ | -----------------------: |
| Electricity  |        0.469 kg CO2e/kWh |
| Natural Gas  | 1.9356417234 kg CO2e/Sm3 |
| Water Supply |         0.149 kg CO2e/m3 |

The initial reference factors are taken from
the existing project presentation.

The original sources and calculation assumptions
must be verified before production implementation.

The water supply factor is an international
proxy and is not a verified Erzurum-specific
or Türkiye-specific factor.

### 7.2 Monthly Total

Monthly Total =
Electricity Emissions

- Natural Gas Emissions
- Water Supply Emissions

The complete monthly total shall only be
calculated when all required records exist.

Available individual resource results may
be displayed for incomplete months.

### 7.3 Per-Person Emissions

Per-Person Emissions =
Monthly Total / Monthly Household Member Count

The historical monthly member count shall be used.

### 7.4 Precision

- Use Decimal.js or equivalent decimal arithmetic.
- Preserve intermediate calculation precision.
- Round displayed emission results to two decimals.
- Do not use rounded component values to
  calculate the final total.

### 7.5 Weather Independence

Weather indicators shall not alter
the underlying emission calculation formulas.

## 8. Per-Person Consumption Algorithm

Algorithm ID: ALG-04

Per-Person Consumption =
Monthly Resource Quantity / Monthly Member Count

The system shall display household and
per-person consumption values.

The applicable historical member count
shall be used for each month.

Per-person natural gas values are descriptive.

Space heating consumption shall not be
assumed to change proportionally with
household member count.

## 9. Daily-Normalized Consumption Algorithm

Algorithm ID: ALG-05

Daily Household Consumption =
Monthly Quantity / Number of Calendar Days

Daily Per-Person Consumption =
Monthly Quantity /
(Number of Calendar Days x Member Count)

This indicator reduces the effect of
different calendar-month lengths.

Only completed and comparable calendar months
shall be used for full-month comparisons.

Leap-year February shall contain 29 days.

Open months shall not be compared directly
with completed full-month quantities.

## 10. Percentage Change Algorithm

Algorithm ID: ALG-06

Absolute Change =
Current Value - Reference Value

Percentage Change =
(Current Value - Reference Value)
/ Reference Value x 100

Rules:

IF reference value is missing:
Percentage change is unavailable.

IF reference value equals zero:
Percentage change is unavailable.
Display the absolute difference.

IF current value is missing:
Comparison is unavailable.

IF reference value is positive:
Calculate percentage change.

A positive result indicates an increase.

A negative result indicates a reduction.

A zero result indicates no measured change.

The algorithm shall not divide by zero.

## 11. High-Increase Detection

Algorithm ID: ALG-07

IF valid percentage change > 20:
High-increase rule is triggered.

IF valid percentage change <= 20:
High-increase rule is not triggered.

Exactly 20% shall not trigger
the high-increase rule.

This rule is a project-defined trigger.

It does not establish that a household
is wasting resources.

General recommendations may still be
displayed when the rule is not triggered.

Decisions shall use unrounded values.

Displayed percentages may be rounded
after rule evaluation.

## 12. Historical Baseline Selection

Algorithm ID: ALG-08

A valid completed reference month shall:

- Be earlier than the selected month.
- Be a closed calendar month.
- Have the required resource record.
- Have a valid monthly household context.
- Have a valid consumption quantity.
- Represent the same resource.
- Satisfy relevant comparability conditions.

A resource-specific comparison may be available
even when another resource record is missing.

An incomplete overall month must not be
represented as a complete emission total.

The baseline selection shall identify:

- Reference month or months.
- Number of available reference periods.
- Comparison method.
- Relevant limitations.

## 13. Electricity Comparison Algorithm

Algorithm ID: ALG-09

Primary baseline:

The arithmetic mean of the previous three
valid completed per-person electricity values.

Baseline =
(Value1 + Value2 + Value3) / 3

The selected month shall not be included
in its own baseline.

IF three valid reference months exist:
Use the three-month baseline.

IF only one or two valid months exist:
Display a limited historical comparison.

IF no valid historical month exists:
Provide general electricity-saving advice.

Daily-normalized consumption shall be
available as a supporting indicator.

If monthly and daily-normalized changes
differ substantially, the assessment shall
explain the period-length limitation.

Relevant supporting weather indicators:

- HDD.
- Daily maximum temperature.
- Hot-day count.
- Average daylight duration.

Electric heating and cooling assessments
require applicable household characteristics.

## 14. Water Comparison Algorithm

Algorithm ID: ALG-10

Primary baseline:

The arithmetic mean of the previous three
valid completed per-person water values.

IF three valid reference months exist:
Use the three-month baseline.

IF only one or two valid months exist:
Display a limited historical comparison.

IF no valid historical month exists:
Provide general water-saving advice.

Relevant supporting indicators:

- Temperature.
- Rainfall.
- Total precipitation.
- Dry-day count.
- Garden availability.
- Outdoor irrigation availability.

Weather-based irrigation assessments
shall only be applied to relevant households.

Rainfall alone shall not be used to
classify water consumption as normal
or inefficient.

## 15. Natural Gas Hybrid Comparison Algorithm

Algorithm ID: ALG-11

The natural gas comparison shall not
require a full year of historical records.

### 15.1 First Recorded Month

IF no valid gas baseline exists:

- Display current gas consumption.
- Display relevant emissions.
- Display available meteorological indicators.
- Provide applicable general advice.
- Do not calculate historical percentage change.

### 15.2 Previous-Month Comparison

IF the immediately preceding calendar month
contains valid comparable gas data:

- Compare total gas consumption.
- Compare daily-normalized gas consumption.
- Compare available HDD values.
- Consider historical household characteristics.
- Display the comparison period.

If the immediately preceding month is missing,
it shall not silently be replaced by
an older month.

An older available month may be displayed
as a separately identified comparison.

### 15.3 Historical Trend

IF previous valid completed gas records exist:

- Display gas consumption history.
- Display corresponding HDD history.
- Display household context changes.
- Identify missing periods.

A raw three-month gas average shall not
be treated as a weather-independent
efficiency standard.

### 15.4 Previous-Year Same-Month Comparison

IF the same calendar month of the
previous year contains valid gas data:

- Compare historical gas consumption.
- Compare daily-normalized consumption.
- Compare meteorological HDD values.
- Identify changes in household characteristics.

When both monthly and annual comparisons exist,
display both with clearly identified baselines.

### 15.5 Primary Assessment Baseline

For deterministic recommendation generation:

1. Prefer a comparable same-month previous-year
   baseline when available.
2. Otherwise use the immediately preceding
   comparable completed month.
3. Otherwise use a separately identified
   recent comparable completed month.
4. Otherwise provide general advice.

Other available comparisons remain visible
as supporting information.

The main recommendation shall identify
the selected primary baseline.

### 15.6 Household Comparability

Heating-related comparisons shall consider:

- Primary heating type.
- Whether recorded gas includes space heating.
- Changes in gas connection status.
- Household member count changes.
- Reference location consistency.
- Comparable period duration.

IF relevant heating characteristics differ:

- Display the measured consumption difference.
- Explain that household conditions changed.
- Avoid direct heating-efficiency conclusions.

### 15.7 Weather Unavailable

IF meteorological data is unavailable:

- Continue ordinary consumption comparisons.
- Display the missing weather limitation.
- Do not invent HDD values.
- Do not claim weather-adjusted conclusions.

## 16. Daily Heating Degree Days

Algorithm ID: ALG-12

Method: Eurostat 15/18 HDD.

IF daily mean temperature is missing:
HDD = NULL

ELSE IF daily mean temperature <= 15:
HDD = 18 - Daily Mean Temperature

ELSE:
HDD = 0

Unit: degree-days.

Example:

| Mean Temperature | Daily HDD |
| ---------------: | --------: |
|            -10 C |        28 |
|             -5 C |        23 |
|              0 C |        18 |
|              5 C |        13 |
|             15 C |         3 |
|           15.1 C |         0 |
|             20 C |         0 |

HDD is a meteorological heating-demand
indicator, not an actual measurement of
household heating energy use.

The base temperature is a calculation
parameter, not a recommended thermostat setting.

## 17. Monthly HDD Algorithm

Algorithm ID: ALG-13

Monthly HDD =
Sum of Daily HDD Values

Complete monthly HDD requires a valid
daily mean temperature for every calendar day.

IF any daily mean temperature is missing:

- Identify the missing coverage.
- Mark the monthly HDD as incomplete.
- Do not use the partial value as a
  complete monthly HDD baseline.

Daily-Normalized HDD =
Monthly HDD / Number of Calendar Days

Daily-normalized HDD may be used when
comparing months with different lengths.

## 18. HDD Change Classification

Algorithm ID: ALG-14

HDD Change Percent =
(Current Daily-Normalized HDD

- Reference Daily-Normalized HDD)
  / Reference Daily-Normalized HDD x 100

IF either HDD value is unavailable:
HDD status = UNAVAILABLE

ELSE IF both HDD values equal zero:
HDD status = BOTH_ZERO
Percentage is unavailable.

ELSE IF reference HDD equals zero
and current HDD is positive:
HDD status = HEATING_DEMAND_STARTED
Percentage is unavailable.

ELSE IF HDD change percent > 10:
HDD status = INCREASED

ELSE IF HDD change percent < -10:
HDD status = DECREASED

ELSE:
HDD status = SIMILAR

The similarity tolerance of 10% is a
project-defined initial parameter.

HDD comparisons do not establish
actual household heating efficiency.

## 19. Additional Meteorological Algorithms

Algorithm ID: ALG-15

### 19.1 Monthly Average Temperature

Monthly Average Temperature =
Sum of Valid Daily Mean Temperatures
/ Number of Valid Daily Mean Temperatures

A complete monthly average requires
valid daily coverage for the full month.

### 19.2 Monthly Minimum Temperature

Minimum of valid daily minimum temperatures.

### 19.3 Monthly Maximum Temperature

Maximum of valid daily maximum temperatures.

### 19.4 Frost Day

IF daily minimum temperature < 0:
Frost Day = TRUE

IF minimum temperature is missing:
Frost Day = UNKNOWN

Otherwise:
Frost Day = FALSE

### 19.5 Snowfall Day

IF daily snowfall > 0 cm:
Snowfall Day = TRUE

IF snowfall data is missing:
Snowfall Day = UNKNOWN

Otherwise:
Snowfall Day = FALSE

### 19.6 Significant Snowfall

IF daily snowfall >= 5 cm:
Significant Snowfall Trigger = TRUE

This is a project recommendation trigger,
not an official snow warning threshold.

### 19.7 Rainy Day

IF daily rainfall >= 1 mm:
Rainy Day = TRUE

Missing rainfall remains UNKNOWN.

### 19.8 Dry Day

IF daily total precipitation < 1 mm:
Dry Day = TRUE

Missing precipitation remains UNKNOWN.

### 19.9 Dry Streak

A dry streak requires at least three
consecutive days satisfying the dry-day rule.

Unknown precipitation shall interrupt
the confirmed dry streak.

### 19.10 Hot Day

IF daily maximum temperature >= 30 C:
Hot Day = TRUE

Missing maximum temperature remains UNKNOWN.

### 19.11 Windy Day

IF daily maximum wind speed >= 40 km/h:
Windy Day = TRUE

Missing wind speed remains UNKNOWN.

### 19.12 Daylight Duration

Average Daily Daylight =
Sum of Valid Daylight Seconds /
Number of Valid Days

Daylight Hours =
Daylight Seconds / 3600

Daylight duration shall not be confused
with actual sunshine duration.

### 19.13 Monthly Precipitation

Monthly Total Precipitation =
Sum of Daily Precipitation Values

### 19.14 Monthly Rainfall

Monthly Total Rainfall =
Sum of Daily Rainfall Values

### 19.15 Monthly Snowfall

Monthly Total Snowfall =
Sum of Daily Snowfall Values

Snowfall in centimetres shall not be
directly added to rainfall millimetres.

### 19.16 Data Coverage

Each meteorological indicator shall have
its own validity and coverage information.

Missing weather values shall not be
counted as zero-event days.

An incomplete indicator shall not be
presented as a complete monthly total.

Derived indicators not stored in the
monthly weather table may be calculated
from validated daily weather records.

## 20. Weather Data Validation

Algorithm ID: ALG-16

The weather module shall verify:

- HTTP response status.
- JSON response structure.
- Expected weather variables.
- Expected measurement units.
- Requested calendar period.
- Reference location.
- Timezone.
- Date uniqueness.
- Array length consistency.
- Missing or non-finite values.
- Non-negative precipitation quantities.
- Consistent temperature boundaries.
- Meteorological data coverage.

The system shall use:

- Latitude: 39.90
- Longitude: 41.27
- Timezone: Europe/Istanbul

The configured location represents
Erzurum city centre in the initial version.

The API may use a nearby model grid cell.

The system shall not claim precise
household-level meteorological measurements.

## 21. Historical Weather Matching

Algorithm ID: ALG-17

For every selected consumption month:

1. Retrieve the historical household context.
2. Identify the reference location.
3. Identify the calendar month.
4. Retrieve the corresponding weather records.
5. Verify the weather coverage.
6. Calculate relevant indicators.
7. Match the indicators to the consumption period.

Historical assessments shall use the
corresponding historical weather period.

Current weather shall not be used
to explain a different historical month.

Forecast data shall not be represented
as finalized historical weather data.

## 22. Natural Gas Decision Rules

### NG-01: Increase With Higher HDD

Conditions:

- Valid comparable gas baseline.
- Recorded natural gas includes space heating.
- Relevant household heating context is comparable.
- Gas consumption change > 20%.
- HDD status is INCREASED.

Decision:

GAS_INCREASE_COLDER_WEATHER

Assessment:

Higher gas consumption may be associated
with greater meteorological heating demand.

The system shall display both measured changes.

The entire increase shall not automatically
be justified by colder weather.

Recommendations:

- HEAT-001
- HEAT-002
- GAS-002 when individual gas heating applies.

Priority: 2

### NG-02: Increase With Similar HDD

Conditions:

- Valid comparable gas baseline.
- Recorded gas includes space heating.
- Relevant household context is comparable.
- Gas consumption change > 20%.
- HDD status is SIMILAR.

Decision:

GAS_INCREASE_SIMILAR_WEATHER

Assessment:

Consumption increased under broadly similar
meteorological heating conditions.

Recommendations:

- HEAT-001
- HEAT-002
- GAS-001 when applicable.
- GAS-002 when applicable.

Priority: 2

### NG-03: Increase With Lower HDD

Conditions:

- Valid comparable gas baseline.
- Recorded gas includes space heating.
- Relevant household context is comparable.
- Gas consumption change > 20%.
- HDD status is DECREASED.

Decision:

GAS_INCREASE_LOWER_HEATING_DEMAND

Assessment:

Gas consumption increased while the
meteorological heating indicator decreased.

Further investigation is recommended.

Recommendations:

- HEAT-001
- GAS-001 when applicable.
- GAS-002 when applicable.
- GAS-003

Priority: 1

### NG-04: Consumption Decrease With Higher HDD

Conditions:

- Valid comparable gas baseline.
- Recorded gas includes space heating.
- Relevant household context is comparable.
- Gas consumption change < 0%.
- HDD status is INCREASED.

Decision:

GAS_REDUCTION_COLDER_WEATHER

Assessment:

Measured gas consumption decreased while
the meteorological heating indicator increased.

This is an observed positive consumption change.

It does not prove improved building efficiency.

Recommendations:

- GAS-004
- HEAT-002

Priority: 3

### NG-05: Heating Demand Started

Conditions:

- Recorded gas includes space heating.
- Comparable heating context.
- Reference HDD equals zero.
- Current HDD is positive.
- Gas consumption increased.

Decision:

HEATING_SEASON_TRANSITION

Assessment:

Meteorological heating demand appeared
during the current comparison period.

HDD percentage change is unavailable.

Recommendations:

- HEAT-001
- HEAT-002

Priority: 2

### NG-06: Gas Is Not Used for Space Heating

Conditions:

- Household has a natural gas connection.
- Recorded gas does not include space heating.

Decision:

NON_HEATING_GAS_USAGE

Assessment:

HDD shall not be used to explain
the recorded gas consumption.

IF gas consumption change > 20%:

Recommendations:

- GAS-003

Otherwise:

Applicable general gas-saving advice.

Priority: 2

### NG-07: Missing Historical Baseline

Conditions:

- Valid current gas record.
- No valid historical gas baseline.

Decision:

INSUFFICIENT_GAS_HISTORY

Recommendations:

- Applicable general gas advice.
- HEAT-002 when relevant.

Priority: 3

### NG-08: Missing Meteorological Data

Conditions:

- Valid gas comparison.
- Required meteorological data is unavailable.

Decision:

GAS_WEATHER_UNAVAILABLE

Assessment:

Display the measured consumption difference
without weather-related conclusions.

IF gas consumption change > 20%:

Recommendations:

- GAS-003
- Applicable heating advice when relevant.

Priority: 2

### NG-09: Household Heating Context Changed

Conditions:

- Relevant heating characteristics differ
  between the selected and reference periods.

Decision:

GAS_CONTEXT_CHANGED

Assessment:

Display measured consumption changes.

Explain that heating conditions are not
directly comparable.

Do not claim a heating-efficiency improvement
or deterioration.

Priority: 2

### NG-10: No Gas Connection

Conditions:

- Monthly has_gas is FALSE.

Decision:

GAS_NOT_APPLICABLE

No gas-specific consumption recommendations.

### NG-11: Missing Gas Record

Conditions:

- Monthly has_gas is TRUE.
- Required gas record is missing.

Decision:

GAS_DATA_MISSING

Assessment:

Request completion of the missing record.

Do not classify gas consumption changes.

### NG-12: No High-Increase Trigger

Conditions:

- Valid comparable gas baseline.
- No higher-priority specialized rule applies.
- Gas consumption change <= 20%.

Decision:

GAS_HIGH_INCREASE_NOT_TRIGGERED

Provide applicable general advice.

This status does not certify efficient consumption.

Priority: 3

### NG-13: Higher Consumption With Both HDD Values Zero

Conditions:

- Valid comparable gas baseline.
- Both monthly HDD values equal zero.
- Gas consumption change > 20%.

Decision:

GAS_INCREASE_WITHOUT_HDD_SIGNAL

Assessment:

The selected meteorological indicator
does not identify space-heating demand
in either period.

Investigate other relevant gas usage
without assuming a specific cause.

Recommendations:

- GAS-003

Priority: 2

## 23. Electricity Decision Rules

### EL-01: Electric Heating and Colder Weather

Conditions:

- Valid electricity comparison.
- Electricity consumption change > 20%.
- Primary heating is ELECTRIC or additional
  electric heater usage is TRUE.
- Comparable equipment context.
- HDD increased.

Decision:

ELECTRICITY_INCREASE_HEATING_CONTEXT

Recommendations:

- ELEC-001
- HEAT-001
- ELEC-004

Priority: 2

### EL-02: Air Conditioning and Hotter Conditions

Conditions:

- Valid electricity comparison.
- Electricity consumption change > 20%.
- Air conditioner usage is TRUE.
- Comparable equipment context.
- Current hot-day proportion is greater
  than the reference hot-day proportion.
- Required temperature coverage is complete.

Decision:

ELECTRICITY_INCREASE_COOLING_CONTEXT

Recommendations:

- ELEC-005
- ELEC-001

Priority: 2

### EL-03: Reduced Daylight Duration

Conditions:

- Valid electricity comparison.
- Electricity consumption change > 20%.
- Average daylight duration decreased
  by more than 10%.
- Required daylight coverage is complete.

Decision:

ELECTRICITY_INCREASE_DAYLIGHT_CONTEXT

Assessment:

Reduced daylight may be associated
with increased artificial lighting use.

Recommendations:

- ELEC-002

Priority: 2

### EL-04: High Electricity Consumption Increase

Conditions:

- Valid electricity comparison.
- Electricity consumption change > 20%.

Decision:

ELECTRICITY_HIGH_INCREASE

Assessment:

Review electricity usage patterns.

Do not claim a specific appliance is
responsible for the increase.

Recommendations:

- ELEC-001
- ELEC-002
- ELEC-003

Priority: 2

### EL-05: Observed Electricity Reduction

Conditions:

- Valid electricity comparison.
- Electricity consumption change < 0%.

Decision:

ELECTRICITY_REDUCTION

Recommendations:

- ELEC-006

Priority: 3

### EL-06: Missing Historical Data

Conditions:

- Valid electricity record.
- No valid historical reference.

Decision:

INSUFFICIENT_ELECTRICITY_HISTORY

Recommendations:

- ELEC-001
- ELEC-002
- ELEC-003

Priority: 3

### EL-07: Missing Electricity Record

Conditions:

- Electricity record is missing.

Decision:

ELECTRICITY_DATA_MISSING

Assessment:

Request the missing consumption record.

Do not classify electricity changes.

### EL-08: No High-Increase Trigger

Conditions:

- Valid electricity comparison.
- Consumption change is between 0% and 20%
  inclusive.

Decision:

ELECTRICITY_HIGH_INCREASE_NOT_TRIGGERED

Provide applicable general electricity advice.

Priority: 3

### EL-09: Equipment Context Changed

Conditions:

- Relevant heating or cooling equipment
  characteristics differ between periods.

Decision:

ELECTRICITY_CONTEXT_CHANGED

Explain the context change.

Do not attribute the entire difference
to weather or equipment efficiency.

Priority: 2

## 24. Water Decision Rules

### WT-01: Hot and Dry Conditions With Irrigation

Conditions:

- Valid water consumption comparison.
- Water consumption change > 20%.
- Garden availability is TRUE.
- Comparable household context.
- Selected historical month contains
  at least one hot day within a confirmed
  dry streak of three or more days.

Decision:

WATER_INCREASE_IRRIGATION_CONTEXT

Assessment:

Outdoor irrigation may have contributed
to the measured consumption change.

Recommendations:

- WATER-001
- WATER-002

Priority: 2

### WT-02: High Water Consumption Increase

Conditions:

- Valid water comparison.
- Water consumption change > 20%.

Decision:

WATER_HIGH_INCREASE

Assessment:

Review water usage and possible leaks.

Recommendations:

- WATER-003
- WATER-004
- WATER-005

Priority: 2

### WT-03: Observed Water Reduction

Conditions:

- Valid water comparison.
- Water consumption change < 0%.

Decision:

WATER_REDUCTION

Recommendations:

- WATER-006

Priority: 3

### WT-04: Missing Historical Data

Conditions:

- Valid current water record.
- No valid historical baseline.

Decision:

INSUFFICIENT_WATER_HISTORY

Recommendations:

- WATER-003
- WATER-004
- WATER-005

Priority: 3

### WT-05: No Garden

Conditions:

- Garden availability is FALSE.

Decision:

IRRIGATION_ADVICE_NOT_APPLICABLE

Exclude garden and outdoor
irrigation recommendations.

### WT-06: Missing Water Record

Conditions:

- Required water record is missing.

Decision:

WATER_DATA_MISSING

Assessment:

Request completion of the missing record.

Do not classify water consumption changes.

### WT-07: No High-Increase Trigger

Conditions:

- Valid water comparison.
- Consumption change is between 0% and 20%
  inclusive.

Decision:

WATER_HIGH_INCREASE_NOT_TRIGGERED

Provide applicable general water advice.

Priority: 3

## 25. Forecast-Based Decision Rules

Forecast recommendations shall use only
valid current or future meteorological data.

The initial horizon includes the current
local calendar day and the next two days.

Elapsed hourly forecast events shall not
be presented as upcoming events.

Expired forecast data shall not trigger
new preventive recommendations.

### WX-01: Frost Conditions

Conditions:

- Valid forecast.
- Forecast minimum temperature < 0 C.

Decision:

FORECAST_FROST

Recommendations:

- WEATHER-001
- WEATHER-002

Priority: 1

### WX-02: Significant Snowfall

Conditions:

- Valid forecast.
- Forecast daily snowfall >= 5 cm.

Decision:

FORECAST_SNOWFALL

Recommendations:

- WEATHER-003
- HEAT-002

Priority: 1

### WX-03: Cold Weather

Conditions:

- Valid forecast.
- Forecast daily mean temperature <= 15 C.

Decision:

FORECAST_HEATING_CONTEXT

Recommendations:

- HEAT-001
- HEAT-002

Priority: 2

### WX-04: Rain With Garden

Conditions:

- Valid forecast.
- Garden availability is TRUE.
- Forecast daily rainfall >= 1 mm.

Decision:

FORECAST_RAIN_IRRIGATION

Recommendations:

- WATER-002

Priority: 2

### WX-05: Hot and Dry Weather With Garden

Conditions:

- Valid forecast.
- Garden availability is TRUE.
- Confirmed three-day forecast dry streak.
- At least one day in that streak has
  forecast maximum temperature >= 30 C.

Decision:

FORECAST_HOT_DRY_IRRIGATION

Recommendations:

- WATER-001

Priority: 2

### WX-06: Hot Weather With Air Conditioning

Conditions:

- Valid forecast.
- Air conditioner usage is TRUE.
- Forecast maximum temperature >= 30 C.

Decision:

FORECAST_COOLING_CONTEXT

Recommendations:

- ELEC-005

Priority: 2

### WX-07: Windy Weather

Conditions:

- Valid forecast.
- Forecast maximum wind speed >= 40 km/h.

Decision:

FORECAST_WIND

Recommendations:

- WEATHER-004

Priority: 2

### WX-08: Forecast Unavailable

Conditions:

- Forecast is unavailable or expired.

Decision:

FORECAST_UNAVAILABLE

Assessment:

Do not generate weather-specific
preventive recommendations.

Ordinary consumption recommendations
remain available.

## 26. Special Comparison Rules

### CMP-01: Zero Reference

IF historical reference consumption equals zero:

- Display absolute change.
- Do not calculate a percentage.
- Do not trigger percentage-dependent rules.
- Provide applicable general advice.

### CMP-02: Open Month

IF the selected month is not closed:

- Display available values as provisional.
- Do not compare partial monthly quantities
  against complete historical monthly totals.
- Provide applicable general advice.
- Evaluate forecast advice separately.

### CMP-03: Changed Household Member Count

IF household member count changed:

- Display total consumption changes.
- Display per-person consumption changes.
- Explain the household size difference.
- Avoid interpreting heating demand as
  directly proportional to member count.

### CMP-04: Incomplete Resource Data

IF a required resource is missing:

- Display the missing-record message.
- Continue valid resource-specific calculations.
- Do not display a complete emission total.
- Do not calculate a complete monthly
  emission reduction.

### CMP-05: Insufficient Weather Coverage

IF a required meteorological indicator
has incomplete coverage:

- Exclude the affected weather-dependent rule.
- Continue applicable consumption-only rules.
- Display the relevant limitation.

## 27. Recommendation Catalogue

All recommendations shall have:

- A unique recommendation identifier.
- Resource category.
- Turkish title.
- Turkish description.
- Eligibility conditions.
- Default priority.
- Applicable decision identifiers.
- Reference source or rationale.
- Rule set version.

### 27.1 General Heating Recommendations

| ID       | Turkish Recommendation                                                                                            |
| -------- | ----------------------------------------------------------------------------------------------------------------- |
| HEAT-001 | Pencere ve kapılardaki ısı kayıplarını kontrol edin. Gerekirse uygun yalıtım ve bakım yöntemlerini değerlendirin. |
| HEAT-002 | Isıtıcıların veya radyatörlerin önünü kapatmayın. Gerekli havalandırmayı ve güvenli iç ortam sıcaklığını koruyun. |

Heating recommendations shall not instruct
users to disable necessary heating,
ventilation or safety equipment.

### 27.2 Natural Gas Recommendations

| ID      | Turkish Recommendation                                                                                        |
| ------- | ------------------------------------------------------------------------------------------------------------- |
| GAS-001 | Kombinizin kullanım ayarlarını üretici talimatlarına uygun şekilde kontrol edin.                              |
| GAS-002 | Kombinizin periyodik bakımını yetkili servise yaptırmayı değerlendirin.                                       |
| GAS-003 | Sıcak su ve yemek pişirme dahil doğal gaz kullanım alışkanlıklarınızı gözden geçirin.                         |
| GAS-004 | Gözlenen doğal gaz tüketimindeki azalışı takip edin ve güvenli, verimli kullanım alışkanlıklarınızı sürdürün. |

GAS-001 and GAS-002 require individual
natural gas heating equipment.

Gas recommendations shall not instruct
users to modify gas connections,
combustion equipment or safety mechanisms.

### 27.3 Electricity Recommendations

| ID       | Turkish Recommendation                                                                                               |
| -------- | -------------------------------------------------------------------------------------------------------------------- |
| ELEC-001 | Kullanılmayan ve güvenle kapatılabilen elektrikli cihazları açık bırakmamaya dikkat edin.                            |
| ELEC-002 | Aydınlatmayı ihtiyaca göre kullanın ve uygun yerlerde LED ampulleri tercih edin.                                     |
| ELEC-003 | Çamaşır ve bulaşık makinelerini kullanım talimatlarına uygun, verimli programlarla çalıştırın.                       |
| ELEC-004 | Elektrikli ısıtıcıları üretici talimatlarına uygun ve güvenli şekilde kullanın. Isı kayıplarını azaltmaya odaklanın. |
| ELEC-005 | Klimanızı gereksiz soğutmayı önleyecek şekilde, güvenli ve konforlu iç ortam koşullarına uygun kullanın.             |
| ELEC-006 | Elektrik tüketiminizde gözlenen azalışı takip edin ve verimli kullanım alışkanlıklarınızı sürdürün.                  |

ELEC-004 requires electric heating equipment.

ELEC-005 requires air conditioner usage.

### 27.4 Water Recommendations

| ID        | Turkish Recommendation                                                                                |
| --------- | ----------------------------------------------------------------------------------------------------- |
| WATER-001 | Bahçe sulamasını bitkilerin ihtiyacına göre sabah erken veya akşam saatlerinde yapmayı değerlendirin. |
| WATER-002 | Yağış ve toprak nemini dikkate alarak gereksiz bahçe sulamasını önleyin.                              |
| WATER-003 | Muslukları, rezervuarları ve erişilebilir tesisat bağlantılarını su kaçağı açısından kontrol edin.    |
| WATER-004 | Diş fırçalama ve benzeri işlemlerde ihtiyaç dışı su akışını azaltın.                                  |
| WATER-005 | Su kullanan ev aletlerini uygun dolulukta ve verimli programlarda çalıştırın.                         |
| WATER-006 | Su tüketiminizde gözlenen azalışı takip edin ve verimli kullanım alışkanlıklarınızı sürdürün.         |

WATER-001 and WATER-002 require
garden or outdoor irrigation availability.

### 27.5 Weather Recommendations

| ID          | Turkish Recommendation                                                                                   |
| ----------- | -------------------------------------------------------------------------------------------------------- |
| WEATHER-001 | Açıkta bulunan su borularının dona karşı uygun şekilde yalıtıldığını kontrol edin.                       |
| WEATHER-002 | Don koşullarında tesisatınızı korumak için üretici veya uzman talimatlarını izleyin.                     |
| WEATHER-003 | Kar yağışı beklenen günlerde güvenli ısınma ve enerji kullanımı için gerekli hazırlıkları değerlendirin. |
| WEATHER-004 | Rüzgârlı koşullarda pencere ve kapıların hava sızıntısı oluşturup oluşturmadığını kontrol edin.          |

Weather recommendations are preventive advice.

They are not official meteorological
emergency warnings.

Official safety instructions shall always
take priority over application recommendations.

## 28. Recommendation Eligibility Filtering

Algorithm ID: ALG-18

A recommendation is eligible only when
all applicable requirements are satisfied.

Filtering rules:

- Gas-specific recommendations require
  applicable natural gas usage.
- Individual gas heating recommendations
  require individual gas heating equipment.
- Electric heater recommendations require
  electric heating equipment.
- Air conditioner recommendations require
  air conditioner usage.
- Garden recommendations require
  garden availability.
- Historical recommendations require the
  appropriate historical household context.
- Forecast recommendations require the
  current household context.
- Weather-dependent recommendations require
  valid corresponding weather information.

Unknown required characteristics shall not
be treated as confirmed equipment ownership.

## 29. Recommendation Deduplication

Algorithm ID: ALG-19

Multiple rules may select the same recommendation.

Steps:

1. Collect all eligible recommendations.
2. Group recommendations by unique identifier.
3. Retain one instance of each identifier.
4. Preserve all relevant triggering rule IDs.
5. Preserve the strongest applicable priority.
6. Preserve the relevant explanation context.

Historical and forecast recommendation
groups shall remain separate.

The same recommendation shall not be
repeated within the same group.

## 30. Recommendation Prioritization

Algorithm ID: ALG-20

Priority levels:

| Priority | Meaning                               |
| -------- | ------------------------------------- |
| 1        | Preventive or higher-attention advice |
| 2        | Relevant personalized saving advice   |
| 3        | General or maintenance advice         |

Smaller priority numbers indicate
higher display priority.

Sort recommendations using:

1. Priority ascending.
2. Recommendation identifier ascending.

All eligible recommendations shall remain
accessible to the user.

The dashboard may initially display
the first three recommendations.

The full advice screen shall display
the complete applicable recommendation list.

The system shall not represent display
priority as a scientific danger score.

## 31. Rule Conflict Resolution

Algorithm ID: ALG-21

The following order shall be used:

1. Validate input data.
2. Check resource applicability.
3. Check consumption completeness.
4. Check selected period closure.
5. Select a valid baseline.
6. Validate household comparability.
7. Validate weather coverage.
8. Calculate numerical indicators.
9. Evaluate applicable decision rules.
10. Resolve incompatible decision states.
11. Generate recommendation candidates.
12. Filter by eligibility.
13. Remove duplicates.
14. Apply display priority.
15. Return explainable results.

Mutually exclusive gas heating classifications
shall not be returned as simultaneous
primary gas decisions.

A general consumption increase assessment
may coexist with a relevant weather context.

Missing-data messages shall not be hidden
by general recommendation results.

When applicable weather indicators disagree,
the system shall explain the different
indicators rather than force a single
unsupported cause.

For gas assessment:

- Inapplicable gas usage takes precedence.
- Missing gas data takes precedence.
- Open period restrictions take precedence.
- Missing baseline restrictions take precedence.
- Changed heating context blocks direct
  heating-related comparisons.
- Non-heating gas usage blocks HDD conclusions.
- Missing HDD blocks HDD-dependent rules.
- Specialized valid HDD rules take precedence
  over generic gas assessment rules.

## 32. General Recommendation Fallback

Algorithm ID: ALG-22

General recommendations may be displayed when:

- The user has just registered.
- Historical consumption is unavailable.
- Weather data is unavailable.
- Consumption data is incomplete.
- The selected month is open.
- A percentage change cannot be calculated.
- No high-increase rule is triggered.

General advice shall:

- Respect known household characteristics.
- Avoid unsupported diagnoses.
- Avoid guaranteed savings claims.
- Clearly identify limited personalization.

## 33. Monthly Goal Evaluation Algorithm

Algorithm ID: ALG-23

Inputs:

- Selected month.
- Saved target.
- Month closure status.
- Consumption completeness.
- Complete estimated emission total.

IF no goal exists:
Status = NO_GOAL

ELSE IF selected month is not closed:
Status = PENDING

ELSE IF consumption data is incomplete:
Status = PENDING

ELSE IF complete emission total <= target:
Status = MET

ELSE:
Status = EXCEEDED

The comparison shall use the unrounded
emission total.

Weather conditions shall not modify
the goal threshold or emission total.

Goal status shall be derived dynamically.

## 34. Resource Savings Tracking

Algorithm ID: ALG-24

Observed Resource Reduction =
Reference Consumption - Current Consumption

IF reduction is positive:
Display observed consumption reduction.

IF reduction equals zero:
Display no measured change.

IF reduction is negative:
Display consumption increase.

Applicable physical units:

- Electricity: kWh.
- Natural gas: Sm3.
- Water: m3.

Observed total consumption reductions shall
use comparable household-total quantities.

Per-person reductions shall be clearly
identified as per-person values.

Daily-normalized reductions shall be
clearly identified as daily values.

Estimated Emission Reduction =
Reference Emissions - Current Emissions

Emission comparisons shall:

- Use complete values for complete totals.
- Identify the comparison baseline.
- Consider applicable emission factor versions.
- Disclose relevant comparison limitations.
- Avoid attributing reductions to
  application recommendations.

Monetary savings calculations are
outside the initial project scope.

## 35. Weather Service Failure Handling

Algorithm ID: ALG-25

Historical data handling:

IF complete valid historical data exists:
Use stored historical data.

ELSE:
Attempt retrieval according to
the configured refresh policy.

IF retrieval succeeds:
Validate and store returned data.
Recalculate applicable summaries.

IF retrieval fails:
Use any appropriate existing valid indicators.
Mark unavailable indicators explicitly.
Continue non-weather functionality.

Forecast data handling:

IF a valid unexpired cache exists:
Use the cached forecast.

ELSE:
Attempt to refresh the forecast.

IF refresh fails:
Disable forecast-based recommendations
when valid forecast information
is unavailable.

Historical weather requests shall not
unnecessarily block consumption recording
or ordinary emission report generation.

## 36. Decision Result Contract

Each decision result should contain:

- decisionCode
- ruleId
- resourceType
- selectedMonth
- baselineType
- baselineMonths
- currentValue
- referenceValue
- absoluteChange
- percentageChange
- relevantWeatherIndicators
- householdContextLimitations
- dataAvailability
- explanation
- ruleSetVersion

Unavailable numerical values shall use NULL.

The frontend shall display user-friendly
Turkish explanations.

Example:

```json
{
  "decisionCode": "GAS_INCREASE_COLDER_WEATHER",
  "ruleId": "NG-01",
  "resourceType": "NATURAL_GAS",
  "selectedMonth": "2026-11",
  "baselineType": "PREVIOUS_YEAR_SAME_MONTH",
  "baselineMonths": ["2025-11"],
  "currentValue": "260",
  "referenceValue": "200",
  "absoluteChange": "60",
  "percentageChange": "30",
  "relevantWeatherIndicators": {
    "currentMonthlyHdd": "660",
    "referenceMonthlyHdd": "450",
    "hddChangePercent": "46.6666666667"
  },
  "dataAvailability": "AVAILABLE",
  "householdContextLimitations": [],
  "explanation": "Dogal gaz tuketimindeki artis daha soguk hava kosullariyla iliskili olabilir.",
  "ruleSetVersion": "V1"
}
```

The example contains synthetic values.

It is not an actual Erzurum weather report.

The final HTTP response structure shall
be defined in api-design.md.

## 37. Recommendation Result Contract

Each generated recommendation should contain:

- recommendationId
- category
- title
- description
- priority
- triggeringRuleIds
- recommendationGroup
- relevantPeriod
- reason
- sourceReference
- ruleSetVersion

Supported recommendation groups:

- HISTORICAL
- FORECAST
- GENERAL

Forecast recommendations shall include
relevant validity information.

## 38. Complete Decision Algorithm

Algorithm ID: ALG-26

```text
START

Retrieve authenticated household context.

IF user is unauthorized:
    Reject operation.

Retrieve selected consumption month.

Validate consumption records.

Calculate available resource emissions.

IF all required consumption records exist:
    Calculate complete monthly total.
    Calculate per-person emissions.
ELSE:
    Mark complete total unavailable.

IF selected month is closed:
    Select valid historical baselines.

    Calculate available consumption changes.

    Retrieve corresponding historical weather.

    Validate meteorological coverage.

    Calculate applicable HDD and weather indicators.

    Evaluate household comparability.

    Evaluate electricity decision rules.

    Evaluate natural gas decision rules.

    Evaluate water decision rules.

    Generate historical recommendation candidates.

ELSE:
    Mark selected period provisional.
    Generate applicable general advice.

Retrieve current household profile.

Retrieve valid current forecast.

IF valid forecast exists:
    Evaluate forecast recommendation rules.
ELSE:
    Mark forecast recommendations unavailable.

Filter recommendations by eligibility.

Remove duplicates within each recommendation group.

Prioritize recommendations.

Evaluate monthly goal status.

Calculate available observed consumption reductions.

Return calculations, decisions,
recommendations and limitations.

END
```

## 39. Example Decision Scenarios

All examples contain synthetic test data.

### Example 1: Colder Weather and Higher Gas Use

Previous-year November:

- Natural gas: 200 Sm3.
- Monthly HDD: 450.

Current November:

- Natural gas: 260 Sm3.
- Monthly HDD: 660.

Assume comparable household conditions.

Gas consumption change:

(260 - 200) / 200 x 100 = 30%

HDD change:

(660 - 450) / 450 x 100 = 46.6667%

Expected decision:

GAS_INCREASE_COLDER_WEATHER

Triggered rule:

NG-01

Expected interpretation:

Colder weather may be associated with
higher gas consumption.

### Example 2: Higher Gas Use and Lower HDD

Previous reference:

- Natural gas: 200 Sm3.
- Monthly HDD: 500.

Current comparable period:

- Natural gas: 280 Sm3.
- Monthly HDD: 400.

Assume equal-length periods and
comparable household conditions.

Gas change = 40%.

HDD change = -20%.

Expected decision:

GAS_INCREASE_LOWER_HEATING_DEMAND

Triggered rule:

NG-03

### Example 3: Electricity Increase

Reference per-person electricity:

100 kWh.

Current per-person electricity:

125 kWh.

Percentage change:

25%.

Expected decision:

ELECTRICITY_HIGH_INCREASE

Triggered rule:

EL-04

Relevant weather context may additionally
be displayed when applicable.

### Example 4: Exact Consumption Threshold

Reference consumption: 100.

Current consumption: 120.

Percentage change: 20%.

Expected result:

High-increase trigger is FALSE.

### Example 5: Zero Baseline

Reference consumption: 0.

Current consumption: 50.

Expected result:

Absolute increase = 50.

Percentage change = unavailable.

### Example 6: No Garden

Current household has_garden is FALSE.

Rain is forecast.

Expected result:

No outdoor irrigation recommendation.

### Example 7: Frost Forecast

Forecast minimum temperature: -5 C.

Expected decision:

FORECAST_FROST

Expected recommendations:

WEATHER-001 and WEATHER-002.

### Example 8: Weather Service Failure

Valid electricity, gas and water records exist.

Historical weather is unavailable.

Expected result:

- Emission calculations remain available.
- Ordinary consumption comparisons remain available.
- Weather-related assessments are unavailable.
- General recommendations remain available.

### Example 9: Incomplete Month

Electricity and natural gas exist.

Required water consumption is missing.

Expected result:

- Available resource emissions are displayed.
- Complete total is unavailable.
- Complete per-person emissions are unavailable.
- Saved monthly goal remains PENDING.

### Example 10: First Recorded Month

User has valid monthly consumption data.

No historical consumption is available.

Expected result:

- Emissions are calculated.
- Historical percentages are unavailable.
- Relevant weather indicators are displayed
  when available.
- Applicable general recommendations are shown.

### Example 11: Heating Season Starts

Reference HDD equals zero.

Current HDD is positive.

Gas consumption increased.

Expected result:

HEATING_SEASON_TRANSITION

HDD percentage change is unavailable.

### Example 12: Household Member Count Changes

Previous month:

- Electricity: 200 kWh.
- Members: 2.

Current month:

- Electricity: 300 kWh.
- Members: 4.

Total electricity change = +50%.

Per-person values:

Previous = 100 kWh.

Current = 75 kWh.

Per-person change = -25%.

Expected result:

Display both changes and explain
the household size difference.

Do not describe the household-total
increase as a per-person increase.

## 40. Boundary and Acceptance Tests

| Test ID | Input                                    | Expected Result                                    |
| ------- | ---------------------------------------- | -------------------------------------------------- |
| DR-T01  | Consumption increase 19.99%              | No high-increase trigger                           |
| DR-T02  | Consumption increase 20%                 | No high-increase trigger                           |
| DR-T03  | Consumption increase 20.01%              | High-increase trigger                              |
| DR-T04  | Reference consumption 0                  | No percentage division                             |
| DR-T05  | Mean temperature 15 C                    | Daily HDD 3                                        |
| DR-T06  | Mean temperature 15.01 C                 | Daily HDD 0                                        |
| DR-T07  | Mean temperature -10 C                   | Daily HDD 28                                       |
| DR-T08  | Missing mean temperature                 | HDD unavailable                                    |
| DR-T09  | HDD change +10%                          | SIMILAR                                            |
| DR-T10  | HDD change +10.01%                       | INCREASED                                          |
| DR-T11  | HDD change -10%                          | SIMILAR                                            |
| DR-T12  | HDD change -10.01%                       | DECREASED                                          |
| DR-T13  | Minimum temperature 0 C                  | No frost-day trigger                               |
| DR-T14  | Minimum temperature -0.01 C              | Frost-day trigger                                  |
| DR-T15  | Snowfall 0 cm                            | No snowfall-day trigger                            |
| DR-T16  | Snowfall 5 cm                            | Significant snowfall trigger                       |
| DR-T17  | Rainfall 0.99 mm                         | No rain-day trigger                                |
| DR-T18  | Rainfall 1 mm                            | Rain-day trigger                                   |
| DR-T19  | Total precipitation 0.99 mm              | Dry-day trigger                                    |
| DR-T20  | Total precipitation 1 mm                 | No dry-day trigger                                 |
| DR-T21  | Maximum temperature 30 C                 | Hot-day trigger                                    |
| DR-T22  | Maximum wind speed 40 km/h               | Windy-day trigger                                  |
| DR-T23  | No gas connection                        | No gas advice                                      |
| DR-T24  | No garden                                | No irrigation advice                               |
| DR-T25  | No air conditioner                       | No cooling equipment advice                        |
| DR-T26  | No electric heating equipment            | No electric heater advice                          |
| DR-T27  | Missing historical baseline              | General recommendations                            |
| DR-T28  | One missing daily HDD value              | Complete monthly HDD unavailable                   |
| DR-T29  | Expired forecast                         | No forecast advice                                 |
| DR-T30  | API unavailable                          | Core calculations remain available                 |
| DR-T31  | Duplicate recommendation IDs             | One item per recommendation group                  |
| DR-T32  | Open month                               | Provisional report                                 |
| DR-T33  | Open month with saved goal               | PENDING                                            |
| DR-T34  | Closed complete month equal to target    | MET                                                |
| DR-T35  | Closed complete month above target       | EXCEEDED                                           |
| DR-T36  | Missing required consumption             | Complete total unavailable                         |
| DR-T37  | Explicit zero consumption                | Valid record                                       |
| DR-T38  | Changed heating type                     | Heating comparison limitation                      |
| DR-T39  | Reference HDD 0 and current HDD positive | Heating demand started                             |
| DR-T40  | Forecast data used for past month        | Reject historical usage                            |
| DR-T41  | Missing precipitation                    | Dry-day status unknown                             |
| DR-T42  | Missing day within dry streak            | Confirmed streak interrupted                       |
| DR-T43  | Both HDD values zero                     | BOTH_ZERO                                          |
| DR-T44  | Gas does not include space heating       | No HDD-based gas attribution                       |
| DR-T45  | Different calendar-month lengths         | Display normalized indicators                      |
| DR-T46  | Same-month annual baseline unavailable   | Use valid monthly alternative                      |
| DR-T47  | Electricity valid but water missing      | Resource-specific electricity comparison available |
| DR-T48  | Future consumption period                | Reject entry                                       |
| DR-T49  | Historical household profile changed     | Use stored monthly context                         |
| DR-T50  | Duplicate rules select same advice       | Preserve reasons without duplicate display         |

Additional integration and end-to-end tests
shall be defined in test-plan.md.

## 41. Source References

### S-01: Heating Degree Days Method

Eurostat.

Cooling and heating days metadata.

https://ec.europa.eu/eurostat/cache/metadata/EN/nrg_chdd_esms.htm

Used for the 15/18 HDD methodology.

### S-02: Historical Meteorological Data

Open-Meteo.

Historical Weather API documentation.

https://open-meteo.com/en/docs/historical-weather-api

Used for historical weather variables,
measurement units and data acquisition.

### S-03: Forecast Meteorological Data

Open-Meteo.

Weather Forecast API documentation.

https://open-meteo.com/en/docs

Used for current weather, forecasts
and associated meteorological variables.

### S-04: Home Energy Efficiency

U.S. Department of Energy.

Home Energy Checklist.

https://www.energy.gov/cmei/femp/home-energy-checklist

Used as general support for household
energy efficiency recommendations.

### S-05: Household Water Efficiency

U.S. Environmental Protection Agency.

WaterSense: Start Saving.

https://www.epa.gov/watersense/start-saving

Used as general support for water-saving
and leak-checking recommendations.

### S-06: Outdoor Water Efficiency

U.S. Environmental Protection Agency.

WaterSense: Watering Tips.

https://www.epa.gov/watersense/watering-tips

Used as general support for
weather-aware outdoor irrigation advice.

### Source Limitations

International energy and water-saving guidance
shall be adapted to the application context.

Foreign monetary savings figures,
equipment regulations and certification
claims shall not automatically be applied
to Türkiye.

The final Turkish recommendation catalogue
shall receive a source and safety review.

Emission factor sources shall be verified
separately before activating the factor set.

Project-defined thresholds shall not be
presented as externally validated scientific
efficiency or official weather warning limits.

## 42. Implementation Structure

Planned backend files:

```text
backend/src/modules/
├── calculation/
│   ├── emission.service.ts
│   └── calculation.types.ts
├── weather/
│   ├── weather.service.ts
│   ├── weather.repository.ts
│   ├── weather.validation.ts
│   ├── weather-aggregation.ts
│   └── hdd.ts
├── reports/
│   ├── comparison.service.ts
│   └── reports.service.ts
├── advice/
│   ├── decision.engine.ts
│   ├── recommendation.engine.ts
│   ├── rule-config.ts
│   ├── gas.rules.ts
│   ├── electricity.rules.ts
│   ├── water.rules.ts
│   ├── forecast.rules.ts
│   ├── recommendation.catalogue.ts
│   └── advice.types.ts
└── goals/
    └── goals.service.ts
```

Pure calculation and decision functions
shall remain independent of HTTP controllers
where practical.

Database queries and external API requests
shall be separated from deterministic
rule evaluation.

## 43. Requirements Traceability

| Algorithm or Rule Group     | Related Requirements |
| --------------------------- | -------------------- |
| Consumption validation      | FR-04 to FR-09       |
| Completeness detection      | FR-12                |
| Emission calculation        | FR-10, FR-11, FR-20  |
| Historical comparisons      | FR-13, FR-14         |
| HDD and weather aggregation | FR-21, FR-22         |
| Electricity decision rules  | FR-15, FR-23         |
| Natural gas decision rules  | FR-15, FR-23         |
| Water decision rules        | FR-15, FR-23         |
| Forecast rules              | FR-24                |
| Weather transparency        | FR-25                |
| Recommendation filtering    | FR-15                |
| Goal evaluation             | FR-16, FR-17         |
| Service failure handling    | NFR-11               |
| Calculation precision       | NFR-05               |

## 44. Limitations

- Meteorological indicators are regional.
- Household consumption is manually entered.
- Building insulation and floor area are
  not collected in the initial version.
- HDD cannot independently measure
  heating system efficiency.
- Gas may include cooking and hot water usage.
- Weather correlations do not establish causality.
- Household behavior is not directly measured.
- Rule thresholds require empirical evaluation.
- Forecast conditions may change.
- Advice does not guarantee resource savings.
- Weather triggers are not official warnings.
- Observed consumption reductions do not
  establish intervention effectiveness.

## 45. Related Documents

- requirements.md
- architecture.md
- database-design.md
- api-design.md
- test-plan.md
- group-responsibilities.md

This document defines the initial deterministic
decision and recommendation design.

All rule implementations, numerical boundaries,
API integrations, recommendation eligibility
conditions and acceptance tests must be verified
before the system is declared complete.
