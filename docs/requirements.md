> Requirements baseline; implementation and validation evidence is tracked in [final-verification.md](final-verification.md). The initial illustrative factor values below are not the current versioned seed values; see [emission-factors-2026.md](emission-factors-2026.md) and database/seeds/002_emission_factors.sql.

# Household Carbon Footprint & Savings Tracker

# Software Requirements Specification (SRS)

- Version: 1.1
- Status: Development baseline draft
- Project Type: Web Application
- Target Region: Erzurum, Türkiye
- Application Language: Turkish
- Architecture: Three-Tier Architecture
- Backend Architecture: Modular Monolith

---

## 1. Project Description

The Household Carbon Footprint & Savings Tracker is a
web-based application designed to help households in
Erzurum monitor electricity, natural gas and water
consumption, estimate their resource-related carbon
footprint, compare historical consumption, establish
monthly emission goals and receive personalized
resource-saving recommendations.

The system incorporates regional meteorological data
to provide weather-aware consumption assessments
and recommendations.

## 2. Project Objectives

- Track monthly household resource consumption.
- Estimate resource-related greenhouse gas emissions.
- Display household and per-person emission values.
- Compare historical consumption periods.
- Consider Erzurum's meteorological conditions.
- Provide personalized rule-based saving advice.
- Monitor monthly carbon footprint goals.
- Track observed resource consumption reductions.
- Improve environmental awareness.
- Protect user data and privacy.

## 3. Project Scope

### 3.1 Included Features

- User registration and authentication.
- Household profile management.
- Monthly household context management.
- Manual electricity consumption entry in kWh.
- Manual corrected natural gas entry in Sm³.
- Manual water consumption entry in m³.
- Consumption record creation, viewing, updating
  and deletion.
- Resource-specific emission estimation.
- Monthly total and per-person emission calculation.
- Missing data detection.
- Historical consumption and emission charts.
- Historical period comparisons.
- Erzurum-specific meteorological integration.
- Heating Degree Days (HDD) calculation.
- Weather-aware consumption assessment.
- Hybrid natural gas comparison.
- Personalized saving recommendations.
- Current and forecast-based preventive advice.
- Monthly emission goals.
- Observed consumption reduction tracking.
- Educational content and calculation explanations.
- Account and associated data deletion.
- Responsive Turkish-language user interface.

### 3.2 Excluded Features

- Native Android or iOS applications.
- Bill image recognition or OCR.
- Automatic utility bill integration.
- Smart meter integration.
- Automatic bill payment.
- Monetary savings calculations.
- Food and transportation emissions.
- Complete household life-cycle carbon footprint.
- Machine learning-based prediction.
- Large Language Model integration.
- Custom weather forecasting models.
- Collection of full residential addresses or GPS.
- Nationwide location support in the initial version.

## 4. System Actors

### 4.1 Guest User

- View public application information.
- Register an account.
- Log in.

### 4.2 Registered Household User

- Manage household information.
- Manage monthly consumption records.
- View carbon footprint estimates.
- View consumption history.
- Compare consumption periods.
- View meteorological information.
- Receive personalized saving recommendations.
- Manage monthly emission goals.
- View educational information.
- Log out.
- Delete the account and associated personal data.

### 4.3 External Weather Service

Open-Meteo provides historical meteorological data,
current weather information and weather forecasts.

The service does not directly access private
household consumption records.

## 5. Household Profile

The household profile contains:

- Reference location: Erzurum city centre.
- Number of household members.
- Natural gas connection status.
- Primary heating type.
- Whether individually recorded natural gas
  consumption includes space heating.
- Additional electric heater usage.
- Air conditioner usage.
- Garden or outdoor irrigation availability.

Supported heating types include:

- Individual natural gas heating.
- Central heating.
- Electric heating.
- Stove heating.
- Other heating methods.

The number of household members must be between
1 and 30.

Household information relevant to consumption
assessment must be stored separately for each
recorded month.

Updating the default household profile must not
automatically modify historical monthly contexts.

## 6. Functional Requirements

### FR-01: User Registration

The system shall allow users to register using
a unique email address and a valid password.

Registration shall create an associated household.

### FR-02: Authentication and Logout

The system shall allow registered users to log in
using valid credentials and securely terminate
their sessions when logging out.

### FR-03: Household Profile Management

The system shall allow users to create, view
and update their household information,
including heating and equipment characteristics.

### FR-04: Monthly Household Context

The system shall store month-specific household
information independently of the current profile.

Historical records shall not be silently changed
when default household information is updated.

### FR-05: Electricity Consumption Entry

The system shall allow users to record monthly
electricity consumption in kWh.

### FR-06: Natural Gas Consumption Entry

The system shall allow households with natural gas
connections to record monthly corrected gas
consumption in Sm³.

A recorded zero shall be accepted as valid.

### FR-07: Water Consumption Entry

The system shall allow users to record monthly
water consumption in m³.

### FR-08: Consumption Record Update

The system shall allow users to update their own
consumption records.

Related reports and assessments shall use the
updated data.

### FR-09: Consumption Record Deletion

The system shall allow users to delete their own
consumption records after confirmation.

Deleted records shall be excluded from calculations.

### FR-10: Resource Emission Calculation

The system shall estimate emissions separately
for electricity, natural gas and water supply
using documented emission factors.

### FR-11: Total and Per-Person Emissions

The system shall calculate the monthly total
estimated emissions and per-person emissions
when all required consumption records are available.

### FR-12: Missing Data Detection

The system shall distinguish missing consumption
records from explicitly recorded zero consumption.

Incomplete months shall not be presented as
complete emission totals.

### FR-13: Historical Reports and Charts

The system shall display consumption and emission
history for the previous 6 or 12 months.

Missing periods shall appear as gaps rather
than zero values.

### FR-14: Consumption Comparison

The system shall compare valid historical periods
and display absolute and percentage changes.

Electricity and water comparisons shall use the
previous three valid, completed monthly periods
when sufficient data is available.

Natural gas comparisons shall use a hybrid
approach involving previous monthly periods,
meteorological indicators and the same month
of the previous year when available.

The system shall identify the comparison baseline
and its limitations.

Percentage changes shall not be calculated
when the reference value is zero.

### FR-15: Personalized Saving Recommendations

The system shall generate rule-based recommendations
using consumption history, household characteristics,
meteorological conditions and relevant decision rules.

Recommendations shall explain why they are displayed.

The system shall not present estimated causes
as proven causes.

### FR-16: Monthly Goal Management

The system shall allow users to create and update
positive monthly emission targets for current
or future eligible months.

### FR-17: Goal Status Evaluation

The system shall evaluate monthly goals using
complete consumption records and estimated emissions.

Supported statuses shall include:

- Met
- Exceeded
- Pending

Open or incomplete months shall remain Pending.

### FR-18: Data Ownership Protection

The system shall ensure that authenticated users
can access and modify only their own private data.

### FR-19: Account Deletion

The system shall allow users to delete their
accounts and associated personal data after
password verification and explicit confirmation.

Associated sessions shall be invalidated.

### FR-20: Calculation and Result Explanation

The system shall display calculation methods,
emission factors, sources, units and limitations
in understandable language.

### FR-21: Meteorological Data Acquisition

The system shall retrieve meteorological data
for the configured Erzurum reference location
using Open-Meteo APIs.

Historical data and forecast data shall be
handled separately.

### FR-22: Meteorological Indicator Calculation

The system shall calculate daily and monthly
meteorological indicators from validated data.

Indicators shall include:

- Average temperature.
- Minimum and maximum temperature.
- Total precipitation.
- Rainfall.
- Snowfall.
- Frost days.
- Snowfall days.
- Daylight duration.
- Heating Degree Days.
- Relevant wind speed indicators.

### FR-23: Weather-Aware Consumption Assessment

The system shall evaluate consumption changes
using meteorological data from the corresponding
consumption period.

Heating-related assessments shall consider HDD,
heating type and household context.

Meteorological information shall not modify
the underlying emission calculation formulas.

### FR-24: Forecast-Based Recommendations

The system shall provide preventive saving advice
based on relevant current and forecast weather
conditions.

Forecast-based recommendations shall be separate
from historical consumption assessments.

### FR-25: Meteorological Data Transparency

The system shall display the meteorological data
source, reference location, data period,
availability and relevant update information.

Unavailable or incomplete meteorological data
shall not be represented as valid zero values.

## 7. Non-Functional Requirements

### NFR-01: Performance

At least 95% of 12-month report requests shall
complete in less than two seconds in a defined
seeded test environment.

External weather requests shall not unnecessarily
block ordinary report generation.

### NFR-02: Password Security

Passwords shall be stored using BCrypt hashes
and shall never be stored as plain text.

### NFR-03: Access Protection

The system shall prevent unauthorized access
and cross-user access to private household data.

### NFR-04: Data Integrity

Backend validation and database constraints
shall prevent invalid dates, negative quantities,
duplicate records and invalid relationships.

### NFR-05: Calculation Accuracy

The system shall use decimal arithmetic for
emission calculations.

Final displayed emission values shall be rounded
to two decimal places.

### NFR-06: Usability

The application shall provide understandable
Turkish-language screens and clear error messages.

### NFR-07: Responsive Design

Core screens shall support 360px mobile,
768px tablet and desktop viewport widths
without horizontal page overflow.

### NFR-08: Maintainability

The backend shall use a modular monolith structure
with clearly separated responsibilities.

### NFR-09: Reliability

Failed database transactions shall not leave
partial or inconsistent records.

### NFR-10: Privacy and Data Minimization

The system shall avoid unnecessary personal
information and shall not collect full residential
addresses or bill photographs.

### NFR-11: External Service Resilience

Weather service failures shall not prevent
consumption recording or emission calculations.

The system shall use valid cached weather data
when appropriate and shall clearly indicate
unavailable weather assessments.

### NFR-12: Secure Communication

Production communication shall use HTTPS.

Session cookies, request validation, CSRF
protection and authentication rate limiting
shall be configured appropriately.

## 8. Emission Calculation

### 8.1 Formula

Estimated Emissions = Consumption x Emission Factor

Monthly Total = Electricity Emissions + Natural Gas Emissions + Water Supply Emissions

Per-Person Emissions = Monthly Total
/ Household Member Count

### 8.2 Initial Reference Factors

| Resource     |         Reference Factor |
| ------------ | -----------------------: |
| Electricity  |        0.469 kg CO2e/kWh |
| Natural Gas  | 1.9356417234 kg CO2e/Sm³ |
| Water Supply |         0.149 kg CO2e/m³ |

The initial factor values are taken from the
existing project presentation.

Electricity uses the stated Türkiye 2023
distribution-connected consumption reference.

Natural gas uses the documented calculated
reference estimate.

Water supply uses an international proxy and
must not be described as a verified Turkish
or Erzurum-specific emission factor.

Original sources, calculation assumptions,
units and factor versions must be verified
before final implementation.

Weather conditions do not change these factors.

## 9. Consumption Data Rules

- Consumption quantities must be non-negative.
- A maximum of three decimal places is accepted.
- Future consumption periods are not permitted.
- One record per household, month and resource
  is permitted.
- A recorded zero is different from missing data.
- Natural gas consumption is not required for
  households without a natural gas connection.
- Gas emissions are treated as zero when the
  household has no natural gas connection.
- Missing required consumption data prevents
  a complete monthly emission result.
- Current open months may be recorded but
  shall not be treated as completed months.
- Historical comparisons must use comparable
  consumption periods.

The initial version uses calendar-month records.

Consumption from billing intervals that do not
correspond to a calendar month must not be
silently treated as an exact calendar-month total.

## 10. Meteorological Integration

### 10.1 Reference Location

- City: Erzurum
- Latitude: 39.90
- Longitude: 41.27
- Timezone: Europe/Istanbul
- Coverage: Erzurum city centre reference area

These coordinates represent the initial regional
reference point and do not represent every district
or individual household.

### 10.2 External APIs

- Open-Meteo Historical Weather API
- Open-Meteo Forecast API

Historical meteorological data shall be retrieved
for the corresponding consumption period.

Current and forecast weather data shall be used
for preventive recommendations.

### 10.3 Data Storage and Validation

The system shall:

- Validate response structure and units.
- Validate dates and data coverage.
- Store historical daily meteorological records.
- Calculate monthly meteorological summaries.
- Cache forecast data separately.
- Reuse shared regional weather records.
- Prevent duplicate meteorological records.
- Handle missing values and service errors.
- Record the source and retrieval time.

Historical weather assessments shall not use
future forecast values as observed historical data.

## 11. Heating Degree Days

The system shall use the Eurostat 15/18 HDD method.

When daily mean temperature is at or below 15°C:

Daily HDD = 18 - Daily Mean Temperature

When daily mean temperature is above 15°C:

Daily HDD = 0

Monthly HDD is calculated by summing valid
daily HDD values for the corresponding month.

Incomplete meteorological periods shall be
identified and shall not be presented as
complete monthly HDD calculations.

HDD is an indicator of meteorological heating
demand, not a direct measurement of a household's
actual heating energy requirement.

## 12. Historical Comparison Rules

### 12.1 Percentage Change

Percentage Change =
(Current Value - Reference Value)
/ Reference Value x 100

When the reference value is zero, the system
shall display the absolute difference without
calculating a percentage.

### 12.2 Electricity and Water

- Use per-person consumption for personalization.
- Use the previous three valid completed months
  as the main baseline when available.
- Use limited historical comparisons when fewer
  records are available and label them clearly.
- Consider month length and household changes.
- Consider relevant meteorological conditions.

### 12.3 Natural Gas Hybrid Comparison

The system shall support:

- General advice for the first recorded month.
- Previous-month comparison when available.
- Historical consumption and HDD trends.
- Same-month previous-year comparison when available.
- Raw consumption comparison when weather
  data is unavailable.

A full year of user data shall not be required
before providing useful recommendations.

Natural gas heating assessments shall consider:

- Total gas consumption.
- Household member count.
- Primary heating type.
- Whether recorded gas includes space heating.
- Meteorological HDD values.
- Comparable period lengths.
- Changes in household characteristics.

Natural gas used for cooking and hot water
shall not automatically be attributed to
space heating.

## 13. Decision and Recommendation Mechanism

The system shall use a deterministic,
rule-based decision mechanism.

No machine learning model is required.

The decision mechanism shall consider:

- Consumption changes.
- Historical reference periods.
- Household characteristics.
- Meteorological indicators.
- Data completeness.
- Rule applicability.

A consumption increase strictly greater than
20% shall trigger the relevant high-increase
recommendation rule when comparison conditions
are valid.

Exactly 20% shall not trigger this specific rule.

The 20% threshold is a project-defined trigger,
not a scientifically established waste boundary.

### 13.1 Natural Gas Assessment

- Rising consumption with rising HDD may be
  associated with colder weather.
- Rising consumption under similar or lower HDD
  conditions may require further investigation.
- Increased HDD shall not automatically justify
  the entire consumption increase.
- Heating-specific rules shall only be applied
  to relevant households.
- Missing weather data shall not prevent
  ordinary consumption comparisons.

### 13.2 Electricity Assessment

- Consider electric heating when applicable.
- Consider cooling equipment when applicable.
- Consider daylight duration.
- Provide appliance-related recommendations
  when appropriate.
- Do not assume equipment ownership.

### 13.3 Water Assessment

- Consider outdoor irrigation availability.
- Consider temperature and rainfall where relevant.
- Provide frost-related preventive advice.
- Provide water-saving and leak-checking advice
  when applicable.
- Do not infer excessive water consumption
  solely from precipitation conditions.

### 13.4 Recommendation Filtering

The recommendation mechanism shall:

1. Receive the decision results.
2. Identify applicable recommendation categories.
3. Filter recommendations by household context.
4. Filter recommendations by relevant weather.
5. Remove duplicate recommendations.
6. Prioritize applicable recommendations.
7. Explain why recommendations are displayed.

The final numerical weather thresholds,
rule priorities and boundary conditions shall
be documented in decision-rules.md.

## 14. Goal Evaluation

- Goals must be positive emission targets.
- A complete closed month at or below its
  target shall be marked Met.
- A complete closed month above its
  target shall be marked Exceeded.
- An incomplete or open month shall be
  marked Pending.
- A month without a goal shall be
  identified as having no defined target.

Weather conditions shall not modify the
actual estimated emission total or goal threshold.

## 15. Resource Savings Tracking

The system shall display observed consumption
reductions using relevant physical units:

- Electricity: kWh.
- Natural gas: Sm³.
- Water: m³.

Estimated emission reductions may be calculated
using comparable consumption data and documented
emission factors.

Observed reductions shall not be presented as
proven effects of application recommendations.

Monetary savings are excluded from the initial
version.

## 16. System Architecture

### Presentation Layer

- React
- TypeScript
- Vite
- HTML and CSS
- Chart.js

### Application Layer

- Node.js
- Express
- TypeScript
- REST API
- Modular Monolith

Backend modules:

- Authentication
- Household
- Consumption
- Calculation
- Weather
- Reports
- Decision and Advice
- Goals

### Data Layer

- PostgreSQL
- Parameterized SQL queries
- Database constraints
- Transactions

### External Service

- Open-Meteo APIs

The external weather service is not an
additional architectural layer.

The frontend shall not directly access
the PostgreSQL database.

## 17. Security Requirements

- BCrypt password hashing.
- Server-side session management.
- Authentication and ownership checks.
- Parameterized SQL queries.
- Backend input validation.
- CSRF protection.
- Authentication rate limiting.
- Secure cookie configuration.
- HTTPS in production.
- Environment variable management.
- Secure account deletion.
- Centralized error handling.
- Protection of credentials and private data.

Secrets shall not be committed to GitHub.

## 18. Verification and Testing

Testing shall include:

- Unit testing.
- Integration testing.
- API testing.
- Database integrity testing.
- Authentication testing.
- Authorization testing.
- Calculation accuracy testing.
- Missing and zero data testing.
- Historical comparison testing.
- Meteorological data validation.
- HDD boundary testing.
- Recommendation rule testing.
- Weather service failure testing.
- Goal evaluation testing.
- Responsive user interface testing.
- End-to-end testing.
- Performance testing.

Planned testing tools:

- Vitest
- Supertest
- React Testing Library
- Playwright

All functional and non-functional requirements
shall be mapped to acceptance tests.

Test results must be recorded before declaring
the corresponding requirements implemented.

## 19. Project Limitations

- Emissions are estimates.
- Emission factors have specific geographic,
  temporal and methodological limitations.
- Regional weather data does not describe
  every individual household.
- HDD does not directly measure building
  heating energy consumption.
- Weather does not explain all consumption changes.
- Recommendations do not guarantee savings.
- Manual consumption entry may contain errors.
- Historical comparison quality depends on
  available and comparable data.
- External weather services may be unavailable.
- The system does not calculate a complete
  household carbon footprint.

## 20. Supporting Project Documents

- architecture.md
- database-design.md
- decision-rules.md
- api-design.md
- test-plan.md
- group-responsibilities.md

Detailed design decisions, implementation
contracts and acceptance criteria shall be
maintained in the corresponding documents.
