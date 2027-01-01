> Historical planning baseline. For executed evidence and current requirements coverage, see [final-verification.md](final-verification.md). API-03 and SEC-07–10 must be interpreted according to the [implemented API](implemented-api.md): no token endpoint; test missing/invalid custom header, foreign Origin, valid request and old session rejection.

# Household Carbon Footprint & Savings Tracker

# Software Test Plan

- Version: 1.1
- Status: Planned - Tests Not Yet Executed
- Application Type: Responsive Web Application
- Target Region: Erzurum, Türkiye
- Architecture: Three-Tier Architecture
- Backend Architecture: Modular Monolith
- Database: PostgreSQL

## 1. Purpose

This document defines the testing strategy,
test scenarios, acceptance criteria and
verification procedures for the system.

Testing shall verify functional correctness,
calculation accuracy, security, reliability,
usability, performance and meteorological
integration.

All test results shall be recorded before
the corresponding requirements are declared
successfully implemented.

## 2. Testing Objectives

- Verify all 25 functional requirements.
- Verify all 12 non-functional requirements.
- Verify database integrity.
- Verify REST API contracts.
- Verify emission calculation accuracy.
- Verify historical comparison algorithms.
- Verify meteorological data acquisition.
- Verify Heating Degree Days calculations.
- Verify decision and recommendation rules.
- Verify monthly goal evaluation.
- Verify observed consumption reduction tracking.
- Prevent unauthorized data access.
- Verify external service failure handling.
- Verify responsive user interface behavior.
- Verify application performance.

## 3. Testing Tools

| Tool                  | Purpose                                    |
| --------------------- | ------------------------------------------ |
| Vitest                | Unit and integration testing               |
| Supertest             | Backend REST API testing                   |
| React Testing Library | Frontend component testing                 |
| Playwright            | End-to-end and responsive testing          |
| PostgreSQL            | Database integration and integrity testing |
| Thunder Client        | Manual API verification                    |
| GitHub Actions        | Automated continuous integration           |
| k6                    | Proposed API performance testing tool      |

Thunder Client is optional for manual verification.

k6 installation is not required until
performance testing begins.

## 4. Test Environment

Development environment:

- Windows
- Visual Studio Code
- Node.js
- npm
- PostgreSQL
- pgAdmin 4
- React and TypeScript
- Express

Local service addresses:

| Service    | Address        |
| ---------- | -------------- |
| Frontend   | localhost:5173 |
| Backend    | localhost:3000 |
| PostgreSQL | localhost:5432 |

Database environments:

- Development: carbon_tracker
- Testing: carbon_tracker_test
- Production: Separate deployed database

Automated tests must never modify
development or production user data.

The exact software versions shall be
recorded when tests are executed.

## 5. Test Data Strategy

Testing shall use synthetic data.

Test datasets shall include:

- Multiple independent user accounts.
- Households with different member counts.
- Households with and without natural gas.
- Different heating types.
- Households with electric heaters.
- Households with air conditioners.
- Households with and without gardens.
- Complete monthly consumption records.
- Incomplete monthly consumption records.
- Explicit zero consumption records.
- Historical household profile changes.
- At least thirteen months of sample data.
- Comparable previous-year consumption data.
- Synthetic historical meteorological records.
- Synthetic weather forecast responses.
- Missing and invalid meteorological values.
- Monthly emission goals.

At least thirteen calendar months are needed
to demonstrate same-month previous-year
comparisons for the selected month.

Real personal information shall not be used
in automated test datasets.

## 6. Testing Strategy

### 6.1 Unit Testing

Pure functions and isolated business logic
shall be tested independently.

Coverage:

- Emission calculations.
- Per-person calculations.
- Daily-normalized consumption.
- Percentage changes.
- Baseline selection.
- HDD calculations.
- Weather aggregation.
- Decision rules.
- Recommendation filtering.
- Recommendation deduplication.
- Recommendation prioritization.
- Goal evaluation.
- Input validation.

### 6.2 Integration Testing

Integration tests shall verify communication
between backend modules, PostgreSQL and
external service adapters.

### 6.3 API Testing

All 29 documented REST API endpoints
shall be verified.

Tests shall include valid requests,
invalid requests, authentication,
authorization and expected response contracts.

### 6.4 Database Testing

Database tests shall verify constraints,
transactions, relationships, concurrency
and cascading deletion behavior.

### 6.5 Frontend Testing

Frontend tests shall verify forms,
components, loading states, error states,
empty states and result presentation.

### 6.6 End-to-End Testing

End-to-end tests shall reproduce complete
user journeys through the web application.

### 6.7 Security Testing

Security tests shall verify authentication,
authorization, password protection,
session management, CSRF protection
and secure database access.

### 6.8 Performance Testing

Performance tests shall measure report
response times under documented workloads.

### 6.9 Regression Testing

Existing automated tests shall be executed
after changes to application code,
database migrations and decision rules.

### 6.10 Acceptance Testing

Acceptance tests shall verify that
implemented features satisfy the SRS.

## 7. Authentication Test Cases

| ID      | Scenario                                   | Expected Result                      |
| ------- | ------------------------------------------ | ------------------------------------ |
| AUTH-01 | Register with valid credentials            | Account and household created        |
| AUTH-02 | Register with duplicate email              | Request rejected                     |
| AUTH-03 | Register with case-variant duplicate email | Request rejected                     |
| AUTH-04 | Register with invalid email                | Validation error                     |
| AUTH-05 | Password shorter than minimum length       | Request rejected                     |
| AUTH-06 | Password confirmation mismatch             | Request rejected                     |
| AUTH-07 | Password exceeds BCrypt byte limit         | Request rejected without truncation  |
| AUTH-08 | Inspect stored password                    | BCrypt hash, not plain text          |
| AUTH-09 | Login with valid credentials               | Authenticated session created        |
| AUTH-10 | Login with incorrect password              | Generic authentication error         |
| AUTH-11 | Login with unknown email                   | Generic authentication error         |
| AUTH-12 | Access current-user endpoint after login   | Correct account returned             |
| AUTH-13 | Login session regeneration                 | Previous session identifier replaced |
| AUTH-14 | Logout                                     | Current session invalidated          |
| AUTH-15 | Use expired session                        | Authentication rejected              |
| AUTH-16 | Reuse session after logout                 | Authentication rejected              |
| AUTH-17 | Registration transaction fails             | No orphan user or household          |
| AUTH-18 | Delete account with incorrect password     | Request rejected                     |
| AUTH-19 | Delete account without confirmation        | Request rejected                     |
| AUTH-20 | Delete account with valid confirmation     | Account and private data removed     |

## 8. Household Profile Test Cases

| ID    | Scenario                                            | Expected Result                |
| ----- | --------------------------------------------------- | ------------------------------ |
| HH-01 | Complete valid household profile                    | Profile saved                  |
| HH-02 | Household member count equals 1                     | Accepted                       |
| HH-03 | Household member count equals 30                    | Accepted                       |
| HH-04 | Household member count equals 0                     | Rejected                       |
| HH-05 | Household member count equals 31                    | Rejected                       |
| HH-06 | Non-integer member count                            | Rejected                       |
| HH-07 | Unsupported heating type                            | Rejected                       |
| HH-08 | Gas heating without applicable gas connection       | Rejected                       |
| HH-09 | Central heating without individual gas connection   | Accepted when consistent       |
| HH-10 | Missing required profile field                      | Validation error               |
| HH-11 | Update default household profile                    | Current profile updated        |
| HH-12 | Change profile after historical records exist       | Historical contexts preserved  |
| HH-13 | Create monthly household context                    | Context saved                  |
| HH-14 | Update monthly household context                    | Reports use updated context    |
| HH-15 | Duplicate monthly context                           | Unique month context preserved |
| HH-16 | Gas status conflicts with existing gas record       | Conflict returned              |
| HH-17 | Submit arbitrary location coordinates               | Unauthorized field rejected    |
| HH-18 | Confirm future goal-only context before consumption | Valid context required         |

## 9. Consumption Test Cases

| ID     | Scenario                                     | Expected Result                    |
| ------ | -------------------------------------------- | ---------------------------------- |
| CON-01 | Enter valid electricity consumption          | Record created                     |
| CON-02 | Enter valid natural gas consumption          | Record created                     |
| CON-03 | Enter valid water consumption                | Record created                     |
| CON-04 | Enter zero consumption                       | Accepted                           |
| CON-05 | Enter negative consumption                   | Rejected                           |
| CON-06 | Enter non-numeric consumption                | Rejected                           |
| CON-07 | Enter three decimal places                   | Accepted                           |
| CON-08 | Enter more than three decimal places         | Rejected                           |
| CON-09 | Enter unsupported resource type              | Rejected                           |
| CON-10 | Enter invalid calendar month                 | Rejected                           |
| CON-11 | Enter future month consumption               | Rejected                           |
| CON-12 | Enter current open month consumption         | Accepted as provisional            |
| CON-13 | Duplicate month-resource record              | Conflict returned                  |
| CON-14 | Gas entry without gas connection             | Rejected                           |
| CON-15 | Update consumption quantity                  | Record updated                     |
| CON-16 | Update existing record                       | Original emission factor preserved |
| CON-17 | Delete consumption record                    | Record removed                     |
| CON-18 | Retrieve selected month's records            | Correct owned records returned     |
| CON-19 | Submit arbitrary emission factor ID          | Rejected                           |
| CON-20 | Submit unauthorized user ID                  | Rejected                           |
| CON-21 | Concurrent duplicate creation requests       | At most one record created         |
| CON-22 | Enter consumption before profile completion  | Rejected                           |
| CON-23 | Submit quantity exceeding database precision | Rejected safely                    |

## 10. Calculation Test Cases

The following fixtures use the initial
reference factors from the project design.

These values are provisional until the
original factor sources and methodologies
are verified.

### 10.1 Reference Factors

| Resource     |                   Factor |
| ------------ | -----------------------: |
| Electricity  |        0.469 kg CO2e/kWh |
| Natural Gas  | 1.9356417234 kg CO2e/Sm3 |
| Water Supply |         0.149 kg CO2e/m3 |

### 10.2 Expected Calculation Results

Electricity:

250 x 0.469 = 117.25 kg CO2e

Natural gas:

260 x 1.9356417234
= 503.266848084 kg CO2e

Displayed result:

503.27 kg CO2e

Water:

17 x 0.149 = 2.533 kg CO2e

Displayed result:

2.53 kg CO2e

Unrounded monthly total:

117.25 + 503.266848084 + 2.533
= 623.049848084 kg CO2e

Displayed monthly total:

623.05 kg CO2e

For four household members:

623.049848084 / 4
= 155.762462021 kg CO2e

Displayed per-person result:

155.76 kg CO2e

### 10.3 Test Cases

| ID     | Scenario                                           | Expected Result                       |
| ------ | -------------------------------------------------- | ------------------------------------- |
| CAL-01 | Electricity 250 kWh                                | 117.25 kg CO2e                        |
| CAL-02 | Natural gas 260 Sm3                                | 503.27 kg CO2e                        |
| CAL-03 | Water 17 m3                                        | 2.53 kg CO2e                          |
| CAL-04 | Complete example household total                   | 623.05 kg CO2e                        |
| CAL-05 | Example household with four members                | 155.76 kg CO2e per person             |
| CAL-06 | Explicit zero consumption                          | Zero resource emissions               |
| CAL-07 | Missing electricity record                         | Complete total unavailable            |
| CAL-08 | Missing water record                               | Complete total unavailable            |
| CAL-09 | Gas connection exists but gas record missing       | Complete total unavailable            |
| CAL-10 | No gas connection, electricity and water available | Complete scoped total available       |
| CAL-11 | Meteorological temperature changes                 | Emission factor unchanged             |
| CAL-12 | Historical factor version changes                  | Existing factor association preserved |
| CAL-13 | Decimal arithmetic                                 | Expected precise calculation          |
| CAL-14 | Intermediate result rounding                       | Total uses unrounded values           |
| CAL-15 | Invalid member count                               | Calculation rejected                  |
| CAL-16 | Missing required emission factor                   | Controlled unavailable response       |

## 11. Historical Comparison Test Cases

| ID      | Scenario                                   | Expected Result                                |
| ------- | ------------------------------------------ | ---------------------------------------------- |
| CMP-T01 | Reference 200, current 250                 | 25% increase                                   |
| CMP-T02 | Reference 200, current 150                 | 25% reduction                                  |
| CMP-T03 | Reference and current equal                | 0% change                                      |
| CMP-T04 | Reference equals zero                      | Percentage unavailable                         |
| CMP-T05 | Reference is missing                       | Comparison unavailable                         |
| CMP-T06 | Current value is missing                   | Comparison unavailable                         |
| CMP-T07 | Three valid electricity reference months   | Three-month per-person baseline                |
| CMP-T08 | Two valid reference months                 | Limited-history comparison                     |
| CMP-T09 | One valid reference month                  | Limited-history comparison                     |
| CMP-T10 | No historical data                         | General recommendations                        |
| CMP-T11 | Selected month is open                     | No full-month comparison                       |
| CMP-T12 | Previous month is missing                  | No silent baseline substitution                |
| CMP-T13 | Same-month previous-year gas record exists | Annual comparison available                    |
| CMP-T14 | Previous-year data unavailable             | Valid monthly alternative used                 |
| CMP-T15 | Household member count changes             | Total and per-person values distinguished      |
| CMP-T16 | Heating type changes                       | Context limitation displayed                   |
| CMP-T17 | Different calendar-month lengths           | Daily-normalized indicators provided           |
| CMP-T18 | February in a leap year                    | Correct 29-day normalization                   |
| CMP-T19 | Missing water but valid electricity        | Electricity comparison remains available       |
| CMP-T20 | Gas trend across winter and summer         | Raw average not treated as efficiency standard |

## 12. Meteorological Integration Test Cases

| ID     | Scenario                                    | Expected Result                            |
| ------ | ------------------------------------------- | ------------------------------------------ |
| WX-T01 | Valid historical API response               | Validated data stored                      |
| WX-T02 | Valid forecast API response                 | Forecast cache updated                     |
| WX-T03 | Invalid JSON response                       | Rejected safely                            |
| WX-T04 | Incorrect measurement units                 | Rejected or explicitly normalized          |
| WX-T05 | Inconsistent array lengths                  | Invalid response rejected                  |
| WX-T06 | Duplicate weather dates                     | Duplicate storage prevented                |
| WX-T07 | Missing daily mean temperature              | HDD unavailable for affected day           |
| WX-T08 | Missing rainfall value                      | Unknown rainfall, not zero                 |
| WX-T09 | Negative precipitation                      | Invalid value rejected                     |
| WX-T10 | Minimum temperature above maximum           | Invalid data rejected                      |
| WX-T11 | Complete historical month                   | Complete summary generated                 |
| WX-T12 | Missing historical day                      | Coverage limitation recorded               |
| WX-T13 | All dates exist but one variable is missing | Variable-specific incompleteness recorded  |
| WX-T14 | Forecast received for future date           | Stored separately                          |
| WX-T15 | Forecast cache is unexpired                 | Cached data reused                         |
| WX-T16 | Forecast cache expires                      | Controlled refresh attempted               |
| WX-T17 | Forecast expired and refresh fails          | No new forecast advice                     |
| WX-T18 | Historical API request fails                | Core functions continue                    |
| WX-T19 | External API timeout                        | Controlled failure handling                |
| WX-T20 | Repeated request for same regional month    | Shared cached data reused                  |
| WX-T21 | Multiple concurrent weather requests        | Duplicate requests controlled              |
| WX-T22 | Revised historical data arrives             | Affected summary recalculated              |
| WX-T23 | Timezone boundary                           | Correct Erzurum calendar date              |
| WX-T24 | Weather for a different historical month    | Not used for selected month                |
| WX-T25 | Forecast used as finalized historical data  | Rejected                                   |
| WX-T26 | Provider returns nearby model grid cell     | Reference-location limitations retained    |
| WX-T27 | Valid daily snowfall and rainfall           | Units kept separate                        |
| WX-T28 | Current-day forecast event already elapsed  | Not presented as upcoming                  |
| WX-T29 | External request inspection                 | No private consumption or credentials sent |
| WX-T30 | Partial historical weather coverage         | Only valid indicators used                 |

## 13. Heating Degree Days Test Cases

Method:

Eurostat 15/18 HDD.

| ID     | Daily Mean Temperature | Expected HDD |
| ------ | ---------------------: | -----------: |
| HDD-01 |                  -10 C |           28 |
| HDD-02 |                   -5 C |           23 |
| HDD-03 |                    0 C |           18 |
| HDD-04 |                    5 C |           13 |
| HDD-05 |                   15 C |            3 |
| HDD-06 |                15.01 C |            0 |
| HDD-07 |                   20 C |            0 |
| HDD-08 |                Missing |  Unavailable |

Additional aggregation cases:

| ID     | Scenario                               | Expected Result                  |
| ------ | -------------------------------------- | -------------------------------- |
| HDD-09 | Daily HDD values 23, 26, 16 and 0      | Partial-period sum equals 65     |
| HDD-10 | One missing temperature day in a month | Complete monthly HDD unavailable |
| HDD-11 | Reference HDD equals zero              | No percentage division           |
| HDD-12 | Both HDD values equal zero             | BOTH_ZERO                        |
| HDD-13 | Reference HDD zero, current positive   | HEATING_DEMAND_STARTED           |
| HDD-14 | HDD change exactly +10%                | SIMILAR                          |
| HDD-15 | HDD change greater than +10%           | INCREASED                        |
| HDD-16 | HDD change exactly -10%                | SIMILAR                          |
| HDD-17 | HDD change less than -10%              | DECREASED                        |
| HDD-18 | Different month lengths                | Daily-normalized HDD comparison  |

## 14. Decision Mechanism Test Cases

All decision rule identifiers and
numerical thresholds shall remain
consistent with decision-rules.md.

The 50 boundary and acceptance tests
defined in Section 40 of decision-rules.md
are part of this test plan.

### 14.1 Natural Gas Decisions

| ID      | Scenario                                        | Expected Rule |
| ------- | ----------------------------------------------- | ------------- |
| GAS-T01 | Gas increase above 20%, HDD increased           | NG-01         |
| GAS-T02 | Gas increase above 20%, HDD similar             | NG-02         |
| GAS-T03 | Gas increase above 20%, HDD decreased           | NG-03         |
| GAS-T04 | Gas decreased, HDD increased                    | NG-04         |
| GAS-T05 | Heating demand started, gas increased           | NG-05         |
| GAS-T06 | Gas does not include space heating              | NG-06         |
| GAS-T07 | Missing historical baseline                     | NG-07         |
| GAS-T08 | Required weather data unavailable               | NG-08         |
| GAS-T09 | Heating context changed                         | NG-09         |
| GAS-T10 | No gas connection                               | NG-10         |
| GAS-T11 | Required gas record missing                     | NG-11         |
| GAS-T12 | No high-increase trigger or specialized rule    | NG-12         |
| GAS-T13 | Both HDD values zero and gas increase above 20% | NG-13         |

Expected rule IDs assume that all other
applicability and comparability conditions
defined in decision-rules.md are satisfied.

### 14.2 Electricity Decisions

| ID     | Scenario                                          | Expected Rule |
| ------ | ------------------------------------------------- | ------------- |
| EL-T01 | High increase, electric heating, higher HDD       | EL-01         |
| EL-T02 | High increase, air conditioner, more hot days     | EL-02         |
| EL-T03 | High increase, daylight decreased above threshold | EL-03         |
| EL-T04 | General high electricity increase                 | EL-04         |
| EL-T05 | Observed electricity reduction                    | EL-05         |
| EL-T06 | Missing historical baseline                       | EL-06         |
| EL-T07 | Missing electricity record                        | EL-07         |
| EL-T08 | Increase between 0% and 20% inclusive             | EL-08         |
| EL-T09 | Relevant equipment context changed                | EL-09         |

### 14.3 Water Decisions

| ID     | Scenario                                            | Expected Rule |
| ------ | --------------------------------------------------- | ------------- |
| WT-T01 | High increase, garden, confirmed hot and dry streak | WT-01         |
| WT-T02 | General high water increase                         | WT-02         |
| WT-T03 | Observed water reduction                            | WT-03         |
| WT-T04 | Missing historical baseline                         | WT-04         |
| WT-T05 | No garden                                           | WT-05         |
| WT-T06 | Missing water record                                | WT-06         |
| WT-T07 | Increase between 0% and 20% inclusive               | WT-07         |

### 14.4 Forecast Decisions

| ID     | Scenario                                                    | Expected Rule |
| ------ | ----------------------------------------------------------- | ------------- |
| FC-T01 | Forecast minimum temperature below 0 C                      | WX-01         |
| FC-T02 | Forecast snowfall at least 5 cm                             | WX-02         |
| FC-T03 | Forecast mean temperature at or below 15 C                  | WX-03         |
| FC-T04 | Forecast rain at least 1 mm, garden exists                  | WX-04         |
| FC-T05 | Hot day within confirmed dry forecast streak, garden exists | WX-05         |
| FC-T06 | Forecast temperature at least 30 C, air conditioner exists  | WX-06         |
| FC-T07 | Forecast maximum wind speed at least 40 km/h                | WX-07         |
| FC-T08 | Forecast unavailable or expired                             | WX-08         |

### 14.5 Boundary and Conflict Tests

| ID     | Scenario                                        | Expected Result                              |
| ------ | ----------------------------------------------- | -------------------------------------------- |
| DR-B01 | Consumption increase 19.99%                     | No high-increase trigger                     |
| DR-B02 | Consumption increase 20%                        | No high-increase trigger                     |
| DR-B03 | Consumption increase 20.01%                     | High-increase trigger                        |
| DR-B04 | Missing resource with available weather         | Missing-data state takes precedence          |
| DR-B05 | Open month with high partial consumption        | No full-month classification                 |
| DR-B06 | Changed heating context and higher HDD          | No unsupported heating-efficiency conclusion |
| DR-B07 | Multiple compatible weather indicators          | Relevant explanations preserved              |
| DR-B08 | Multiple incompatible gas classifications       | One valid primary classification             |
| DR-B09 | Rounded percentage differs from exact threshold | Rule uses unrounded value                    |
| DR-B10 | Identical inputs and rule version               | Deterministic decision result                |

## 15. Recommendation Test Cases

| ID     | Scenario                                          | Expected Result                           |
| ------ | ------------------------------------------------- | ----------------------------------------- |
| REC-01 | Household without gas                             | No gas-specific advice                    |
| REC-02 | Household without individual gas heating          | No individual boiler advice               |
| REC-03 | Household without electric heating equipment      | No electric heater advice                 |
| REC-04 | Household without air conditioner                 | No air conditioner advice                 |
| REC-05 | Household without garden                          | No irrigation advice                      |
| REC-06 | Unknown equipment ownership                       | Equipment-specific advice excluded        |
| REC-07 | Multiple rules select same recommendation         | One recommendation per group              |
| REC-08 | Duplicate recommendation has different priorities | Strongest priority retained               |
| REC-09 | Duplicate recommendations have different reasons  | Relevant rule IDs preserved               |
| REC-10 | Multiple recommendation priorities                | Correct priority ordering                 |
| REC-11 | Recommendations share same priority               | Deterministic ID ordering                 |
| REC-12 | Missing weather data                              | General advice remains available          |
| REC-13 | Missing consumption history                       | Applicable general advice                 |
| REC-14 | Historical profile differs from current profile   | Historical advice uses historical context |
| REC-15 | Forecast recommendation requested                 | Current profile used                      |
| REC-16 | Historical and forecast advice generated          | Separate recommendation groups            |
| REC-17 | Recommendation displayed                          | Reason and source information available   |
| REC-18 | More than three recommendations                   | Full list accessible                      |
| REC-19 | Forecast expires                                  | Weather-specific advice disabled          |
| REC-20 | Safety-sensitive recommendation review            | No unsafe equipment instructions          |

## 16. Goal Test Cases

| ID      | Scenario                                                  | Expected Result                           |
| ------- | --------------------------------------------------------- | ----------------------------------------- |
| GOAL-01 | Create valid positive target                              | Target saved                              |
| GOAL-02 | Create zero target                                        | Rejected                                  |
| GOAL-03 | Create negative target                                    | Rejected                                  |
| GOAL-04 | Create future eligible target                             | Accepted                                  |
| GOAL-05 | Update current eligible target                            | Target updated                            |
| GOAL-06 | Modify closed historical goal                             | Rejected                                  |
| GOAL-07 | No saved target                                           | NO_GOAL                                   |
| GOAL-08 | Open month with target                                    | PENDING                                   |
| GOAL-09 | Closed month with missing required record                 | PENDING                                   |
| GOAL-10 | Closed complete month below target                        | MET                                       |
| GOAL-11 | Closed complete month equal to target                     | MET                                       |
| GOAL-12 | Closed complete month above target                        | EXCEEDED                                  |
| GOAL-13 | Delete required consumption record                        | Status recalculated                       |
| GOAL-14 | Update consumption quantity                               | Status recalculated                       |
| GOAL-15 | Change weather data                                       | Target and emission calculation unchanged |
| GOAL-16 | Rounded emission equals target but exact value exceeds it | EXCEEDED                                  |
| GOAL-17 | Concurrent goal creation                                  | One goal per household month              |

## 17. Savings Tracking Test Cases

| ID     | Scenario                                  | Expected Result                                      |
| ------ | ----------------------------------------- | ---------------------------------------------------- |
| SAV-01 | Electricity decreases from 250 to 200 kWh | Observed reduction of 50 kWh                         |
| SAV-02 | Water decreases from 20 to 17 m3          | Observed reduction of 3 m3                           |
| SAV-03 | Consumption increases                     | Negative reduction or explicit increase              |
| SAV-04 | Consumption unchanged                     | Zero measured change                                 |
| SAV-05 | Missing reference consumption             | Reduction unavailable                                |
| SAV-06 | Missing required resource                 | Complete combined reduction unavailable              |
| SAV-07 | Different emission factor versions        | Difference disclosed or consistent factor basis used |
| SAV-08 | Different resource comparison baselines   | No misleading combined total                         |
| SAV-09 | Different physical resource units         | Quantities not directly summed                       |
| SAV-10 | Observed reduction displayed              | No unsupported causal savings claim                  |
| SAV-11 | Monetary savings requested                | Not part of initial version                          |

## 18. Database Test Cases

| ID    | Scenario                                       | Expected Result                   |
| ----- | ---------------------------------------------- | --------------------------------- |
| DB-01 | Duplicate primary key                          | Rejected                          |
| DB-02 | Invalid foreign key                            | Rejected                          |
| DB-03 | Duplicate normalized email                     | Rejected                          |
| DB-04 | Multiple households for one user               | Rejected                          |
| DB-05 | Duplicate household month                      | Rejected                          |
| DB-06 | Duplicate resource record                      | Rejected                          |
| DB-07 | Negative consumption quantity                  | Rejected                          |
| DB-08 | Invalid household member count                 | Rejected                          |
| DB-09 | Invalid resource type                          | Rejected                          |
| DB-10 | Invalid heating type                           | Rejected                          |
| DB-11 | Mismatched resource and emission factor        | Rejected                          |
| DB-12 | Delete referenced emission factor              | Restricted                        |
| DB-13 | Multiple active factors for one resource       | Rejected                          |
| DB-14 | Duplicate daily weather date                   | Rejected                          |
| DB-15 | Duplicate monthly weather summary              | Rejected                          |
| DB-16 | Negative weather quantity                      | Rejected                          |
| DB-17 | Invalid weather coverage count                 | Rejected                          |
| DB-18 | Invalid forecast expiration time               | Rejected                          |
| DB-19 | Duplicate monthly goal                         | Rejected                          |
| DB-20 | Non-positive emission goal                     | Rejected                          |
| DB-21 | Transaction fails during related inserts       | All related changes rolled back   |
| DB-22 | Delete user account                            | Private dependent records removed |
| DB-23 | Delete user account                            | Shared weather data preserved     |
| DB-24 | Delete user account                            | Shared emission factors preserved |
| DB-25 | Concurrent resource creation                   | Unique constraint preserved       |
| DB-26 | Update current household profile               | Historical context preserved      |
| DB-27 | Invalid decimal precision through backend      | Rejected before database rounding |
| DB-28 | Fresh migration on empty test database         | Schema created successfully       |
| DB-29 | Apply seed data according to documented policy | No inconsistent duplicates        |
| DB-30 | Backup and restore application test database   | Expected records restored         |

## 19. API Endpoint Coverage

Every documented endpoint shall have
at least one valid scenario and
applicable invalid or unauthorized scenarios.

| ID     | Method | Endpoint                        |
| ------ | ------ | ------------------------------- |
| API-01 | GET    | /api/health                     |
| API-02 | GET    | /api/health/ready               |
| API-03 | GET    | /api/auth/csrf                  |
| API-04 | POST   | /api/auth/register              |
| API-05 | POST   | /api/auth/login                 |
| API-06 | GET    | /api/auth/me                    |
| API-07 | POST   | /api/auth/logout                |
| API-08 | DELETE | /api/auth/account               |
| API-09 | GET    | /api/household                  |
| API-10 | PUT    | /api/household                  |
| API-11 | GET    | /api/household/months/:month    |
| API-12 | PUT    | /api/household/months/:month    |
| API-13 | POST   | /api/consumption                |
| API-14 | GET    | /api/consumption                |
| API-15 | GET    | /api/consumption/:id            |
| API-16 | PUT    | /api/consumption/:id            |
| API-17 | DELETE | /api/consumption/:id            |
| API-18 | GET    | /api/reports/monthly            |
| API-19 | GET    | /api/reports/history            |
| API-20 | GET    | /api/reports/comparison         |
| API-21 | GET    | /api/reports/savings            |
| API-22 | GET    | /api/weather/monthly            |
| API-23 | GET    | /api/weather/forecast           |
| API-24 | GET    | /api/advice                     |
| API-25 | GET    | /api/advice/forecast            |
| API-26 | GET    | /api/goals                      |
| API-27 | PUT    | /api/goals/:month               |
| API-28 | GET    | /api/reference/emission-factors |
| API-29 | GET    | /api/reference/methodology      |

Each endpoint test shall verify:

- Expected HTTP status.
- JSON response structure.
- Request validation.
- Authentication requirements.
- Authorization requirements.
- Applicable CSRF protection.
- Error response consistency.
- Correct database side effects.
- Absence of sensitive information.

HTTP 204 responses shall have no body.

## 20. Security Test Cases

Security tests shall be performed only
against authorized local or test environments.

| ID     | Scenario                                               | Expected Result                              |
| ------ | ------------------------------------------------------ | -------------------------------------------- |
| SEC-01 | Access private endpoint without session                | HTTP 401                                     |
| SEC-02 | Access another user's consumption record               | Access rejected                              |
| SEC-03 | Modify another user's consumption record               | Access rejected                              |
| SEC-04 | Delete another user's consumption record               | Access rejected                              |
| SEC-05 | Retrieve another user's household data                 | Access rejected                              |
| SEC-06 | Retrieve another user's goal                           | Access rejected                              |
| SEC-07 | State-changing request without CSRF token              | HTTP 403                                     |
| SEC-08 | State-changing request with invalid token              | HTTP 403                                     |
| SEC-09 | Valid CSRF token and valid session                     | Eligible operation allowed                   |
| SEC-10 | Old CSRF token after session regeneration              | Rejected                                     |
| SEC-11 | SQL injection test input                               | Treated as data or rejected                  |
| SEC-12 | HTML or script-like input                              | Safely handled without execution             |
| SEC-13 | Exceed login rate limit                                | HTTP 429                                     |
| SEC-14 | Exceed registration rate limit                         | HTTP 429                                     |
| SEC-15 | Oversized request body                                 | HTTP 413                                     |
| SEC-16 | Unsupported request media type                         | HTTP 415                                     |
| SEC-17 | Unauthorized writable fields                           | Rejected                                     |
| SEC-18 | Inspect session cookie                                 | Required security attributes present         |
| SEC-19 | Inspect authentication responses                       | No password hashes returned                  |
| SEC-20 | Inspect application logs                               | No credentials or raw session identifiers    |
| SEC-21 | Inspect Git tracked files                              | No real environment secrets                  |
| SEC-22 | Account deletion with multiple active sessions         | All associated sessions invalidated          |
| SEC-23 | Account deletion concurrent with authenticated request | Deleted account cannot regain valid access   |
| SEC-24 | Database runtime permissions                           | No unnecessary administrative privileges     |
| SEC-25 | Production network communication                       | HTTPS enforced                               |
| SEC-26 | Unauthorized request origin                            | Rejected according to origin policy          |
| SEC-27 | Database error occurs                                  | No raw database details returned             |
| SEC-28 | Session database inspection                            | Final session identifier policy satisfied    |
| SEC-29 | Private API response caching                           | Sensitive responses not publicly cached      |
| SEC-30 | Dependency security review                             | Findings documented and resolved or assessed |

The session identifier storage policy must
be finalized before SEC-28 can pass.

## 21. Frontend Test Cases

| ID    | Scenario                          | Expected Result                        |
| ----- | --------------------------------- | -------------------------------------- |
| UI-01 | Open public home page             | Application information displayed      |
| UI-02 | Open registration page            | Required form displayed                |
| UI-03 | Submit invalid registration form  | Clear validation messages              |
| UI-04 | Successful login                  | Correct navigation                     |
| UI-05 | Incomplete household profile      | Profile completion screen displayed    |
| UI-06 | Submit valid consumption          | Successful result displayed            |
| UI-07 | Submit invalid consumption        | Clear error displayed                  |
| UI-08 | Open monthly dashboard            | Correct values displayed               |
| UI-09 | Monthly data incomplete           | Clear missing-data state               |
| UI-10 | Historical month missing          | Chart gap, not fabricated zero         |
| UI-11 | Select six-month history          | Six calendar months displayed          |
| UI-12 | Select twelve-month history       | Twelve calendar months displayed       |
| UI-13 | Historical comparison unavailable | Clear explanation displayed            |
| UI-14 | Weather service unavailable       | Appropriate availability message       |
| UI-15 | Open recommendation screen        | Eligible advice displayed              |
| UI-16 | Open goal screen                  | Correct target and status              |
| UI-17 | Account deletion confirmation     | Explicit confirmation required         |
| UI-18 | Network request is loading        | Loading state displayed                |
| UI-19 | Network request fails             | Error state displayed                  |
| UI-20 | Session expires                   | Appropriate login redirection          |
| UI-21 | Screen width 360px                | Core pages without horizontal overflow |
| UI-22 | Screen width 768px                | Tablet-compatible layout               |
| UI-23 | Screen width 1440px               | Desktop-compatible layout              |
| UI-24 | Keyboard navigation               | Core controls accessible               |
| UI-25 | Form labels                       | Inputs have understandable labels      |
| UI-26 | Chart interpretation              | Units and legends displayed            |
| UI-27 | Turkish interface                 | Correct Turkish characters             |
| UI-28 | Forecast advice displayed         | Validity and freshness displayed       |
| UI-29 | Emission methodology page         | Sources and limitations accessible     |
| UI-30 | Delete operation cancelled        | Existing record preserved              |

## 22. End-to-End Test Scenarios

### E2E-01: New User Journey

1. Open the home page.
2. Register a new account.
3. Log in.
4. Complete the household profile.
5. Confirm a monthly household context.
6. Enter electricity, gas and water consumption.
7. Open the monthly dashboard.
8. Verify resource and total emissions.
9. Log out.

Expected result:

All operations complete successfully.

### E2E-02: Historical Comparison Journey

1. Log in using a seeded test account.
2. Select a completed historical month.
3. Open electricity comparison.
4. Open water comparison.
5. Open natural gas comparison.
6. Verify monthly and annual gas baselines.
7. Verify corresponding weather indicators.
8. Open personalized recommendations.

Expected result:

Valid baselines, calculations and explanations
are displayed consistently.

### E2E-03: Consumption Update Journey

1. Open an existing consumption record.
2. Modify its quantity.
3. Save the record.
4. Open the updated monthly report.
5. Check updated emissions.
6. Check updated recommendations.
7. Check the relevant goal status.

Expected result:

All dependent results reflect the new quantity.

### E2E-04: Consumption Deletion Journey

1. Select a required consumption record.
2. Confirm deletion.
3. Open the monthly report.
4. Verify incomplete data state.
5. Verify applicable goal status.

Expected result:

Deleted data is excluded and the goal
becomes PENDING when required data is missing.

### E2E-05: Weather Service Failure

1. Configure a controlled weather service failure.
2. Log in.
3. Enter valid consumption.
4. Open emission reports.
5. Open historical comparisons.
6. Open recommendations.

Expected result:

Core application functions remain available.
Unavailable weather assessments are identified.

### E2E-06: Goal Tracking

1. Set a goal for an eligible month.
2. Verify PENDING status for the open month.
3. Use controlled test dates and complete records.
4. Verify MET or EXCEEDED status.

Expected result:

Goal status follows the documented algorithm.

### E2E-07: Personalized Forecast Advice

1. Log in with a household containing a garden.
2. Provide a valid synthetic rain forecast.
3. Verify relevant irrigation advice.
4. Update the profile to remove garden availability.
5. Retrieve recommendations again.

Expected result:

Garden-specific advice is filtered correctly.

### E2E-08: Account Deletion

1. Log in.
2. Open account settings.
3. Request account deletion.
4. Verify password.
5. Confirm deletion.
6. Verify access is terminated.
7. Attempt to reuse another account session.
8. Inspect private and shared test database records.

Expected result:

Private data and account sessions are removed.
Shared regional data remains available.

### E2E-09: Responsive User Journey

Execute core user operations using:

- 360px mobile viewport.
- 768px tablet viewport.
- 1440px desktop viewport.

Expected result:

Core functionality remains usable.

## 23. Performance Testing

### 23.1 Primary Performance Requirement

At least 95% of twelve-month report requests
shall complete in less than two seconds
in the defined test environment.

### 23.2 Proposed Initial Test Workload

- 100 synthetic household accounts.
- 24 calendar months per household.
- Up to three consumption records per month.
- Approximately 7200 consumption records.
- Relevant historical household contexts.
- Seeded regional meteorological data.
- Valid authenticated sessions.
- 10 concurrent virtual users.
- 1000 measured report requests.

These workload values are proposed initial
project testing parameters.

The team shall approve and document the
final workload before acceptance testing.

### 23.3 Test Procedure

1. Prepare the isolated test database.
2. Insert the documented synthetic dataset.
3. Start the backend in the test environment.
4. Establish valid authenticated sessions.
5. Execute a documented warm-up phase.
6. Execute the measured report requests.
7. Record all response times and failures.
8. Calculate the latency distribution.
9. Record the percentage of successful responses
   completed in less than two seconds.
10. Document environment and workload details.

Failed requests shall not be counted as
successful fast responses.

### 23.4 Performance Metrics

- Total request count.
- Successful request count.
- Failed request count.
- Minimum response time.
- Maximum response time.
- Median response time.
- 95th percentile response time.
- Percentage of successful responses
  completed in less than two seconds.

### 23.5 Acceptance Criteria

At least 95% of all measured requests
must return valid successful responses
in strictly less than 2000 milliseconds.

All failures shall be investigated.

Performance results shall not be generalized
beyond the documented test environment.

## 24. External Service Testing Strategy

Automated weather tests shall use
deterministic mocked API responses.

Mock scenarios:

- Successful response.
- Missing temperature.
- Missing rainfall.
- Invalid measurement units.
- Invalid date range.
- Malformed JSON.
- Timeout.
- Rate limit response.
- Server error.
- Expired forecast.
- Partial historical coverage.

Separate controlled live integration tests
shall verify actual Open-Meteo connectivity
and supported weather variable mappings.

Live tests shall not assert fixed weather
values that may change.

Provider requests shall comply with
applicable usage limits and service terms.

## 25. Requirements Traceability Matrix

| Requirement                          | Verification Groups                      |
| ------------------------------------ | ---------------------------------------- |
| FR-01 Registration                   | AUTH-01 to AUTH-08, AUTH-17, API-04      |
| FR-02 Authentication and logout      | AUTH-09 to AUTH-16, API-05 to API-07     |
| FR-03 Household profile              | HH-01 to HH-11, API-09, API-10           |
| FR-04 Monthly context                | HH-12 to HH-18, API-11, API-12           |
| FR-05 Electricity entry              | CON-01, API-13                           |
| FR-06 Natural gas entry              | CON-02, CON-14, API-13                   |
| FR-07 Water entry                    | CON-03, API-13                           |
| FR-08 Consumption update             | CON-15, CON-16, E2E-03                   |
| FR-09 Consumption deletion           | CON-17, E2E-04                           |
| FR-10 Resource emissions             | CAL-01 to CAL-03                         |
| FR-11 Total and per-person emissions | CAL-04, CAL-05, CAL-13 to CAL-15         |
| FR-12 Missing data detection         | CAL-06 to CAL-10, UI-09                  |
| FR-13 Historical reports             | API-19, UI-10 to UI-12                   |
| FR-14 Consumption comparisons        | CMP-T01 to CMP-T20, API-20               |
| FR-15 Recommendations                | Decision and REC test groups             |
| FR-16 Goal management                | GOAL-01 to GOAL-06, GOAL-17              |
| FR-17 Goal evaluation                | GOAL-07 to GOAL-16                       |
| FR-18 Data ownership                 | SEC-01 to SEC-06                         |
| FR-19 Account deletion               | AUTH-18 to AUTH-20, E2E-08               |
| FR-20 Calculation explanation        | API-28, API-29, UI-29                    |
| FR-21 Weather acquisition            | WX-T01 to WX-T06, live integration tests |
| FR-22 Weather indicators             | HDD test group, WX-T07 to WX-T13         |
| FR-23 Weather-aware assessment       | GAS, EL, WT and DR-B test groups         |
| FR-24 Forecast recommendations       | FC test group, E2E-07                    |
| FR-25 Weather transparency           | WX-T23 to WX-T28, UI-28                  |
| NFR-01 Performance                   | Section 23 performance tests             |
| NFR-02 Password security             | AUTH-08, SEC-19, SEC-20                  |
| NFR-03 Access protection             | SEC-01 to SEC-06, SEC-22, SEC-23         |
| NFR-04 Data integrity                | DB, HH and CON test groups               |
| NFR-05 Calculation accuracy          | CAL and HDD test groups                  |
| NFR-06 Usability                     | UI test group                            |
| NFR-07 Responsive design             | UI-21 to UI-23, E2E-09                   |
| NFR-08 Maintainability               | Architecture review and code review      |
| NFR-09 Reliability                   | DB-21, transaction integration tests     |
| NFR-10 Privacy                       | SEC-19 to SEC-21, WX-T29, privacy review |
| NFR-11 External service resilience   | WX-T18 to WX-T22, E2E-05                 |
| NFR-12 Secure communication          | SEC-07 to SEC-10, SEC-18, SEC-25, SEC-26 |

Additional verification:

Observed consumption reduction tracking
shall be verified using the SAV test group.

Every individual requirement and test case
shall receive an execution result.

## 26. Static Review and Code Quality

The team shall review:

- Modular backend boundaries.
- Separation of presentation and data access.
- Authoritative backend business rules.
- Parameterized SQL queries.
- Database migration consistency.
- Error handling.
- Secret management.
- Source attribution.
- Recommendation safety.
- Requirements and API consistency.

ESLint shall be used for applicable
static code quality checks.

TypeScript compilation shall complete
without unresolved type errors.

Code formatting shall remain consistent.

## 27. Automated Test Structure

Planned directory structure:

```text
backend/
├── src/
└── tests/
    ├── unit/
    ├── integration/
    ├── api/
    ├── database/
    ├── security/
    └── fixtures/

frontend/
└── src/
    └── tests/

tests/
├── e2e/
├── performance/
└── fixtures/

docs/
├── test-plan.md
└── test-results.md

.github/
└── workflows/
    └── ci.yml
```

The exact directory structure may be
adjusted during implementation while
preserving test responsibilities.

## 28. Continuous Integration

GitHub Actions shall be configured to
execute appropriate automated checks.

Planned checks:

1. Install dependencies from lockfiles.
2. Run lint checks.
3. Run TypeScript compilation.
4. Run backend unit tests.
5. Start an isolated PostgreSQL test service.
6. Apply test database migrations.
7. Run integration and API tests.
8. Run frontend tests.
9. Build frontend and backend.
10. Run applicable end-to-end tests.

A failing required test shall prevent
acceptance of the corresponding change.

The initial CI configuration shall not
require production credentials.

## 29. Test Entry Criteria

Testing may begin when:

- The relevant requirement is documented.
- The feature is implemented.
- The required environment is available.
- The required synthetic fixtures exist.
- Expected results are defined.
- Test database isolation is configured.

Emission factor verification shall be
completed before final calculation acceptance.

Decision rule ambiguities shall be resolved
before final rule acceptance.

## 30. Test Exit Criteria

The system may be accepted when:

- All mandatory functional requirements pass.
- All mandatory non-functional requirements pass.
- All required calculation tests pass.
- All required decision boundary tests pass.
- All required security tests pass.
- All required database integrity tests pass.
- All documented API endpoints are verified.
- Critical end-to-end user journeys pass.
- The documented performance target is achieved.
- No unresolved critical or high-severity defects remain.
- Remaining limitations are documented.
- Test evidence is recorded.

No planned test shall be marked as passed
without actual execution evidence.

## 31. Defect Classification

| Severity | Description                                          |
| -------- | ---------------------------------------------------- |
| Critical | Security exposure, data loss or unusable core system |
| High     | Major functional or calculation failure              |
| Medium   | Partial feature failure with limited impact          |
| Low      | Minor usability, presentation or documentation issue |

Defect records shall include:

- Defect identifier.
- Related requirement.
- Related test case.
- Description.
- Reproduction steps.
- Expected result.
- Actual result.
- Severity.
- Assigned team member.
- Resolution status.
- Retest result.

## 32. Test Execution Record

Allowed statuses:

- NOT_RUN
- PASS
- FAIL
- BLOCKED
- NOT_APPLICABLE

Initial status for all planned tests:

NOT_RUN

Example execution record:

| Field           | Value            |
| --------------- | ---------------- |
| Test ID         | CAL-01           |
| Requirement     | FR-10            |
| Test Type       | Unit             |
| Expected Result | 117.25 kg CO2e   |
| Actual Result   | Not yet executed |
| Status          | NOT_RUN          |
| Execution Date  | Not assigned     |
| Tester          | Not assigned     |
| Evidence        | Not available    |

Actual results shall be recorded in
test-results.md or the corresponding
automated test reports.

## 33. Test Coverage Goals

Proposed initial coverage targets:

- At least 80% line and branch coverage
  for core calculation and decision modules.
- All documented mandatory decision rules tested.
- All documented mandatory boundary cases tested.
- All 29 API endpoints covered.
- All 37 functional and non-functional
  requirements mapped to verification activities.

Coverage percentages alone shall not
be treated as proof of software correctness.

The final coverage thresholds shall be
approved by the team.

## 34. Testing Responsibilities

Each team member shall:

- Test assigned modules.
- Document test evidence.
- Fix identified defects.
- Participate in regression testing.
- Review relevant integration behavior.

The complete team shall participate in:

- System integration testing.
- Security review.
- Acceptance testing.
- Final demonstration preparation.

Individual responsibilities shall be
defined in group-responsibilities.md.

## 35. Risks and Limitations

- External weather services may be unavailable.
- Meteorological datasets may contain missing values.
- Regional weather may not represent every household.
- Emission factors require source verification.
- Project-defined decision thresholds require validation.
- Synthetic tests cannot reproduce every real household.
- Test environment performance may differ from production.
- Automated tests cannot replace usability and safety review.

## 36. Related Documents

- requirements.md
- architecture.md
- database-design.md
- decision-rules.md
- api-design.md
- group-responsibilities.md

This document defines the planned
verification and acceptance strategy.

No application feature is considered
successfully tested solely because
its test case is documented.
