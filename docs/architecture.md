# Household Carbon Footprint & Savings Tracker

# Software Architecture Document

- Version: 1.1
- Status: Development baseline draft
- Target Region: Erzurum, Türkiye
- Application Type: Responsive Web Application
- Architecture: Three-Tier Architecture
- Backend Architecture: Modular Monolith

## 1. Architecture Overview

The system uses a Three-Tier Architecture consisting
of a presentation layer, an application layer and
a data layer.

The backend follows a Modular Monolith architecture,
where business capabilities are separated into
well-defined modules within a single deployable
backend application.

Open-Meteo is an external meteorological data
provider rather than an additional architecture tier.

## 2. Architecture Objectives

- Separation of responsibilities.
- Maintainability.
- Secure data access.
- Reliable emission calculations.
- Explainable decision-making.
- Regional meteorological integration.
- Efficient resource utilization.
- Testability.
- Independent module development within one backend.
- Simple deployment suitable for a four-person team.

## 3. System Architecture Diagram

```mermaid
flowchart TD
    U[Household User]

    subgraph P[Presentation Layer]
        F[React and TypeScript Frontend]
    end

    subgraph A[Application Layer - Modular Monolith]
        API[Express REST API]
        AUTH[Authentication Module]
        HH[Household Module]
        CONS[Consumption Module]
        CALC[Calculation Module]
        W[Weather Module]
        REP[Reporting Module]
        DEC[Decision and Advice Module]
        G[Goals Module]

        API --> AUTH
        API --> HH
        API --> CONS
        API --> REP
        API --> W
        API --> DEC
        API --> G

        REP --> CALC
        REP --> CONS
        REP --> HH
        REP --> W

        DEC --> CONS
        DEC --> HH
        DEC --> W
        DEC --> REP

        G --> CALC
        G --> CONS
        G --> HH
    end

    subgraph D[Data Layer]
        DB[(PostgreSQL Database)]
    end

    EXT[Open-Meteo External API]

    U --> F
    F <-->|HTTP REST JSON| API

    AUTH --> DB
    HH --> DB
    CONS --> DB
    CALC --> DB
    W --> DB
    G --> DB

    W <-->|HTTPS JSON| EXT
```

## 4. Presentation Layer

The presentation layer provides the user interface
and communicates with the backend through REST APIs.

### Technologies

- React
- TypeScript
- Vite
- HTML
- CSS
- React Router
- Chart.js
- react-chartjs-2

### Responsibilities

- User registration and login interfaces.
- Household profile forms.
- Monthly consumption entry forms.
- Consumption record management.
- Dashboard presentation.
- Historical reports and charts.
- Period comparison screens.
- Meteorological information display.
- Personalized saving advice display.
- Monthly goal management.
- Educational content.
- Account settings.
- Responsive layout.
- Client-side input validation.
- Loading, error and empty states.

The presentation layer shall not directly connect
to PostgreSQL.

Authoritative business rules, emission calculations
and access control shall be implemented in the backend.

## 5. Application Layer

The application layer contains the system's
business logic and REST API.

### Technologies

- Node.js
- Express
- TypeScript
- pg
- Zod
- Decimal.js
- BCrypt
- express-session
- connect-pg-simple
- Helmet
- express-rate-limit
- dotenv

### Backend Architecture

The backend is a Modular Monolith.

All business modules execute within one backend
application and one deployment unit.

Modules have clearly defined responsibilities and
communicate through internal service interfaces.

Independent microservice deployments are outside
the scope of the initial version.

## 6. Backend Modules

### 6.1 Authentication Module

Responsibilities:

- User registration.
- Email normalization and uniqueness validation.
- Password hashing.
- User authentication.
- Session creation.
- Session validation.
- Logout.
- Password verification for account deletion.
- Account and associated data deletion.
- Authentication rate limiting.

### 6.2 Household Module

Responsibilities:

- Household profile creation.
- Household profile updates.
- Household member count management.
- Natural gas connection management.
- Heating type management.
- Individually recorded gas heating information.
- Electric heater usage information.
- Air conditioner usage information.
- Garden and outdoor irrigation information.
- Monthly household context management.
- Historical household context preservation.

### 6.3 Consumption Module

Responsibilities:

- Electricity consumption management.
- Natural gas consumption management.
- Water consumption management.
- Consumption record creation.
- Consumption record retrieval.
- Consumption record updates.
- Consumption record deletion.
- Input validation.
- Duplicate record prevention.
- Missing data detection.
- Data ownership verification.

### 6.4 Calculation Module

Responsibilities:

- Retrieve documented emission factors.
- Calculate electricity-related emissions.
- Calculate natural gas-related emissions.
- Calculate water-supply-related emissions.
- Calculate complete monthly emission totals.
- Calculate per-person emissions.
- Apply decimal arithmetic.
- Preserve calculation precision.
- Distinguish missing records from zero consumption.

Meteorological conditions shall not modify
the underlying emission calculation formulas.

### 6.5 Weather Module

Responsibilities:

- Retrieve historical meteorological data.
- Retrieve current and forecast weather data.
- Validate external API responses.
- Validate dates, units and data coverage.
- Store daily historical meteorological records.
- Generate monthly meteorological summaries.
- Calculate Heating Degree Days.
- Calculate frost and snowfall day counts.
- Manage regional weather data caching.
- Handle external API failures.
- Provide data source and freshness information.

The module uses the configured Erzurum reference
location and the Europe/Istanbul timezone.

Historical and forecast data shall remain separate.

### 6.6 Reporting Module

Responsibilities:

- Generate monthly consumption reports.
- Generate monthly emission reports.
- Calculate total and per-person consumption.
- Generate six-month and twelve-month histories.
- Calculate absolute consumption differences.
- Calculate percentage changes.
- Identify valid comparison periods.
- Support hybrid natural gas comparisons.
- Display observed consumption reductions.
- Provide relevant meteorological context.
- Preserve missing periods as unavailable values.

### 6.7 Decision and Advice Module

This module contains two main internal components:

#### Decision Engine

Responsibilities:

- Evaluate historical consumption changes.
- Evaluate household characteristics.
- Evaluate meteorological indicators.
- Apply deterministic decision rules.
- Identify high consumption increases.
- Evaluate heating-related consumption using HDD.
- Identify missing or insufficient data.
- Produce explainable assessment results.

#### Recommendation Engine

Responsibilities:

- Receive decision results.
- Select relevant saving recommendations.
- Filter advice according to household properties.
- Filter advice according to weather conditions.
- Remove duplicate recommendations.
- Prioritize applicable recommendations.
- Explain recommendation triggers.
- Provide general advice when data is insufficient.
- Provide forecast-based preventive recommendations.

The module shall not present estimated causes
as proven causes or guarantee future savings.

### 6.8 Goals Module

Responsibilities:

- Create monthly emission targets.
- Retrieve saved targets.
- Update eligible targets.
- Validate positive target values.
- Evaluate completed monthly emission results.
- Determine Met, Exceeded or Pending status.
- Preserve Pending status for open or incomplete months.

## 7. Internal Module Structure

Backend modules shall use the following components
where applicable:

- Routes: define HTTP endpoints.
- Controllers: handle HTTP requests and responses.
- Services: implement business rules.
- Repositories: execute database operations.
- Validation: define request validation schemas.
- Types: define module-specific data contracts.
- Tests: verify module behavior.

Calculation and decision services may be implemented
as pure internal functions without dedicated
HTTP controllers when appropriate.

## 8. Data Layer

### Technology

PostgreSQL relational database.

### Planned Database Tables

- users
- households
- household_months
- consumption_records
- emission_factors
- weather_locations
- weather_daily
- weather_monthly
- weather_forecast_cache
- goals
- sessions

### Responsibilities

- Persistent data storage.
- Primary key and foreign key management.
- Unique constraints.
- Check constraints.
- Transaction management.
- Referential integrity.
- Historical household context preservation.
- Shared regional weather storage.
- Session persistence.

Calculated emissions shall be derived from
consumption records and the applicable factor version.

A separate duplicated emissions table is not
required in the initial version.

Detailed table definitions shall be maintained
in database-design.md.

## 9. External Meteorological Service

### Provider

Open-Meteo.

### APIs

- Historical Weather API.
- Forecast API.

### Reference Location

- City: Erzurum
- Latitude: 39.90
- Longitude: 41.27
- Timezone: Europe/Istanbul

### Meteorological Variables

- Daily mean temperature.
- Daily minimum temperature.
- Daily maximum temperature.
- Total precipitation.
- Rainfall.
- Snowfall.
- Daylight duration.
- Relevant wind speed indicators.

### Derived Indicators

- Monthly average temperature.
- Monthly precipitation totals.
- Monthly rainfall totals.
- Monthly snowfall totals.
- Frost days.
- Snowfall days.
- Monthly daylight indicators.
- Daily Heating Degree Days.
- Monthly Heating Degree Days.

The exact API variables and units shall be verified
against the official API documentation.

Open-Meteo shall not receive private household
consumption data or user credentials.

## 10. Main System Data Flows

### 10.1 Consumption Recording Flow

1. The authenticated user selects a month.
2. The frontend submits household context and
   consumption information.
3. The backend verifies authentication.
4. The backend validates request data.
5. The backend verifies data ownership.
6. The consumption module applies business rules.
7. PostgreSQL stores the validated records.
8. The backend returns the operation result.
9. The frontend displays confirmation or errors.

### 10.2 Emission Report Flow

1. The user requests a monthly report.
2. The backend retrieves the monthly household context.
3. The backend retrieves consumption records.
4. The system checks data completeness.
5. The calculation module retrieves emission factors.
6. Resource-specific emissions are calculated.
7. Complete totals and per-person values are calculated
   when sufficient data is available.
8. The reporting module prepares the response.
9. The frontend displays the results.

### 10.3 Historical Weather Flow

1. A required meteorological period is identified.
2. The weather module checks stored regional data.
3. Missing or refreshable data is requested from
   Open-Meteo when appropriate.
4. The API response is validated.
5. Valid daily data is stored.
6. Monthly meteorological indicators are calculated.
7. Monthly summaries are made available to reports
   and the decision mechanism.

### 10.4 Decision and Recommendation Flow

1. Retrieve the selected monthly consumption data.
2. Retrieve comparable historical consumption data.
3. Retrieve month-specific household characteristics.
4. Retrieve corresponding historical weather data.
5. Validate data availability and comparability.
6. Calculate consumption changes.
7. Evaluate relevant meteorological indicators.
8. Apply deterministic decision rules.
9. Generate explainable assessment results.
10. Select and filter relevant recommendations.
11. Prioritize recommendations.
12. Return the assessment and recommendations.

### 10.5 Forecast Recommendation Flow

1. Retrieve the current household profile.
2. Retrieve valid cached forecast data.
3. Refresh forecast data when required.
4. Evaluate relevant future weather conditions.
5. Select applicable preventive recommendations.
6. Display forecast validity and update information.

Forecast recommendations shall not modify
historical consumption assessments.

### 10.6 Goal Evaluation Flow

1. Retrieve the selected monthly goal.
2. Retrieve the corresponding consumption records.
3. Check whether the month is closed.
4. Check consumption data completeness.
5. Calculate the complete emission total when possible.
6. Compare the result with the saved target.
7. Return Met, Exceeded or Pending.

## 11. Communication Architecture

### Frontend to Backend

- REST API.
- HTTP during local development.
- HTTPS in production.
- JSON request and response bodies.
- Session cookie-based authentication.

### Backend to Database

- PostgreSQL connections using pg.
- Connection pooling.
- Parameterized SQL queries.
- Database transactions.

### Backend to Open-Meteo

- HTTPS requests.
- JSON responses.
- Request timeouts.
- Limited retry mechanisms.
- Data validation.
- Cache management.

## 12. Weather Data Caching Strategy

Historical meteorological records shall be shared
among users within the configured reference region.

Daily historical data shall be stored in PostgreSQL.

Monthly summaries shall be generated from validated
daily historical data.

Current and forecast information shall be cached
separately from historical records.

An initial forecast cache duration of three hours
is proposed and may be configured according to
service requirements.

The system shall prevent unnecessary duplicate
requests for the same regional weather data.

Ordinary consumption recording and emission
calculations shall not depend on a successful
external weather request.

## 13. Security Architecture

### Authentication

- BCrypt password hashing.
- Server-side sessions.
- Session regeneration after authentication.
- Secure session invalidation.

### Authorization

- Authentication middleware.
- Household ownership verification.
- Resource-level access checks.

### Input and Database Security

- Zod request validation.
- Parameterized SQL queries.
- Database integrity constraints.
- Transaction-based updates.

### Web Security

- HttpOnly session cookies.
- Secure cookies in HTTPS production environments.
- Appropriate SameSite configuration.
- CSRF protection.
- Authentication rate limiting.
- Helmet security headers.
- Controlled CORS or same-origin communication.

### Secret Management

- Environment variables.
- Local .env files excluded from Git.
- Public .env.example files without real secrets.

### Privacy

- No full residential address collection.
- No GPS tracking.
- No bill photograph collection.
- No unauthorized cross-user data access.
- Account-associated data deletion.

## 14. Error Handling and Reliability

The backend shall implement centralized error handling.

The system shall provide understandable Turkish
error messages without exposing internal stack
traces, credentials or database details.

Database transaction failures shall be rolled back.

When the external weather service is unavailable:

- Valid stored historical data may be used.
- Suitable cached forecast data may be used.
- Unavailable meteorological assessments shall
  be identified clearly.
- Missing weather data shall not become zero.
- Consumption management shall remain available.
- Emission calculations shall remain available.
- General or consumption-based recommendations
  shall remain available when applicable.

## 15. Development Environment

### Operating System

Windows is supported for local development.

### Development Tools

- Visual Studio Code
- Git
- GitHub
- Node.js
- npm
- PostgreSQL
- pgAdmin 4

### Default Local Services

| Service    | Address        |
| ---------- | -------------- |
| Frontend   | localhost:5173 |
| Backend    | localhost:3000 |
| PostgreSQL | localhost:5432 |

Ports are configurable if required.

## 16. Project Directory Structure

```text
Household-Carbon-Footprint-Savings-Tracker/
├── frontend/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── db/
│   │   ├── middleware/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── household/
│   │   │   ├── consumption/
│   │   │   ├── calculation/
│   │   │   ├── weather/
│   │   │   ├── reports/
│   │   │   ├── advice/
│   │   │   └── goals/
│   │   ├── utils/
│   │   ├── types/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── database/
├── docs/
├── tests/
├── .github/
├── .gitignore
└── README.md
```

## 17. Testing Architecture

### Unit Testing

Tool: Vitest.

Focus:

- Emission calculations.
- HDD calculations.
- Percentage changes.
- Validation rules.
- Decision rules.
- Recommendation filtering.
- Goal status evaluation.

### Integration and API Testing

Tools: Vitest and Supertest.

Focus:

- REST API behavior.
- Database integration.
- Authentication.
- Authorization.
- Transactions.
- Weather service integration.
- Error handling.

External API responses shall be mocked in
deterministic automated tests.

### Frontend Testing

Tools: Vitest and React Testing Library.

Focus:

- Form validation.
- Component behavior.
- Error states.
- Loading states.
- Result presentation.

### End-to-End Testing

Tool: Playwright.

Focus:

- Registration and login.
- Household profile management.
- Consumption management.
- Reports.
- Recommendations.
- Goals.
- Logout.
- Account deletion.
- Responsive user interface behavior.

### Performance Testing

Measure the response time of twelve-month
report requests in a defined test environment.

The performance target shall remain consistent
with the software requirements specification.

## 18. Deployment Architecture

The frontend shall be built into production assets.

The backend shall be compiled and deployed as
one modular Node.js application.

PostgreSQL shall provide persistent storage.

Production communication shall use HTTPS.

Same-origin frontend and backend deployment
is preferred when practical.

Local development and production configuration
shall remain separate.

A specific production hosting provider has not
yet been selected.

## 19. Architecture Trade-Offs

### Three-Tier Architecture Advantages

- Clear separation of presentation, business
  logic and persistent data.
- Improved maintainability.
- Controlled database access.
- Easier testing of system responsibilities.

### Modular Monolith Advantages

- Simple deployment.
- Lower operational complexity.
- Clear internal module boundaries.
- Suitable for a small development team.
- Easier local integration and debugging.

### Limitations

- Backend modules share the same deployment unit.
- Some changes may require redeploying the backend.
- Strict module boundaries must be maintained.
- External weather data availability is not guaranteed.
- Regional meteorological data has spatial limitations.

Microservices are not required for the initial
project scope.

## 20. Architecture Constraints

- One authenticated account manages one household.
- PostgreSQL is the persistent relational database.
- Backend business rules are authoritative.
- The application targets Erzurum in its initial version.
- Historical and forecast weather data remain separate.
- Emission calculation factors are not modified by weather.
- The decision system is deterministic and rule-based.
- Machine learning and LLM services are excluded.
- Private household data is not sent to Open-Meteo.
- Missing data must not be silently replaced with zero.

## 21. Related Project Documents

- requirements.md
- database-design.md
- decision-rules.md
- api-design.md
- test-plan.md
- group-responsibilities.md

This document defines the planned architecture.

Implementation details and test results shall be
updated as the system is developed and verified.
