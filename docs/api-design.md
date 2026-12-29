> Historical design baseline. For the current implemented endpoints, request protection and status codes, see [implemented-api.md](implemented-api.md). The provisional per-session CSRF token design was replaced by same-origin mandatory custom-header and Origin validation.

# Household Carbon Footprint & Savings Tracker

# REST API Design Document

- Version: 1.1
- Status: Development baseline draft
- API Type: REST
- Data Format: JSON
- Backend: Node.js, Express and TypeScript
- Database: PostgreSQL
- Authentication: Server-side sessions
- Target Region: Erzurum, Türkiye
- Application Language: Turkish

## 1. Purpose

This document defines the REST API contracts
between the presentation layer and the
application layer.

The API supports:

- User registration and authentication.
- Household profile management.
- Monthly household context management.
- Consumption record management.
- Carbon footprint estimation.
- Historical consumption comparisons.
- Regional meteorological information.
- Weather-aware consumption assessments.
- Personalized saving recommendations.
- Monthly emission goals.
- Resource savings tracking.
- Calculation and source explanations.
- Secure account deletion.

The API shall follow the requirements,
architecture, database design and decision
rules defined in the related project documents.

## 2. API Base Address

Local development:

http://localhost:3000/api

Frontend development:

http://localhost:5173

PostgreSQL development:

localhost:5432

Production API requests shall use HTTPS.

The production hosting provider has not yet
been selected.

The initial API uses the /api prefix.

Breaking contract changes shall be documented
and versioned.

## 3. Communication Architecture

```mermaid
flowchart LR
    U[Household User]
    F[React Frontend]
    A[Express REST API]
    S[Backend Services]
    D[(PostgreSQL)]
    W[Open-Meteo API]

    U --> F
    F <-->|HTTP JSON| A
    A <--> S
    S <--> D
    S <-->|HTTPS JSON| W
```

The frontend shall communicate with the
backend through documented API endpoints.

The frontend shall not directly access
PostgreSQL or control authoritative
business rules.

The backend shall manage external
meteorological API communication.

## 4. HTTP Methods

| Method | Purpose                                |
| ------ | -------------------------------------- |
| GET    | Retrieve information                   |
| POST   | Create a resource or perform an action |
| PUT    | Replace or update a resource           |
| DELETE | Delete a resource                      |

GET requests shall not modify private user data.

Weather cache maintenance may occur through
controlled internal backend processes.

PUT operations shall be designed to be
idempotent where applicable.

## 5. Request and Response Conventions

### 5.1 Content Type

JSON request bodies shall use:

Content-Type: application/json

API responses containing JSON shall use:

Content-Type: application/json

### 5.2 Naming Conventions

- JSON fields use camelCase.
- Database columns use snake_case.
- API endpoint paths use lowercase names.
- Enumeration values use uppercase names.
- Technical error codes use uppercase names.
- User-facing messages use Turkish.

### 5.3 Identifiers

PostgreSQL BIGINT identifiers shall be
represented as decimal strings in JSON.

Example:

```json
{
  "id": "125"
}
```

Identifiers shall be validated before use
in database queries.

### 5.4 Decimal Values

Consumption quantities and emission values
shall be transported as decimal strings.

Example:

```json
{
  "quantity": "250.125",
  "estimatedEmissions": "117.31"
}
```

Decimal values shall not be parsed using
unsafe floating-point arithmetic for
authoritative emission calculations.

Consumption input shall contain at most
three decimal places.

Displayed emission values shall be rounded
to two decimal places.

Percentage values may be rounded for display,
but rule evaluation shall use unrounded values.

### 5.5 Date Formats

Calendar month:

YYYY-MM

Calendar date:

YYYY-MM-DD

Timestamp:

ISO 8601 with timezone information.

Application calendar timezone:

Europe/Istanbul

Example:

```json
{
  "month": "2026-11",
  "date": "2026-11-30",
  "createdAt": "2026-12-02T16:00:00Z"
}
```

### 5.6 Missing Values

Unavailable numerical values shall use null.

Missing values shall not be replaced with zero.

An explicitly recorded zero remains valid.

## 6. Standard Response Format

### 6.1 Successful Response

```json
{
  "success": true,
  "data": {
    "id": "1"
  }
}
```

### 6.2 Successful Response With Message

```json
{
  "success": true,
  "data": {
    "id": "1"
  },
  "message": "Kayit basariyla olusturuldu."
}
```

### 6.3 Error Response

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Girilen bilgileri kontrol edin.",
    "details": [
      {
        "field": "quantity",
        "message": "Tuketim miktari negatif olamaz."
      }
    ]
  }
}
```

Error details are optional.

Authentication errors shall not expose
passwords, password hashes or session identifiers.

Database errors and internal stack traces
shall never be returned to clients.

The API may return HTTP 204 without a body
for successful logout and deletion operations.

HTTP 204 responses shall not contain JSON.

The final Turkish messages shall use
correct Turkish characters.

## 7. HTTP Status Codes

| Status | Meaning                                        |
| ------ | ---------------------------------------------- |
| 200    | Successful request                             |
| 201    | Resource created                               |
| 204    | Successful operation without response body     |
| 400    | Invalid request or malformed input             |
| 401    | Authentication required or invalid credentials |
| 403    | Forbidden operation or failed CSRF validation  |
| 404    | Resource not found                             |
| 409    | Resource or business-rule conflict             |
| 413    | Request payload too large                      |
| 415    | Unsupported media type                         |
| 422    | Invalid business data                          |
| 429    | Request rate limit exceeded                    |
| 500    | Internal server error                          |
| 503    | Required service temporarily unavailable       |

The API shall use 404 for private resources
that do not belong to the authenticated user
when appropriate to avoid resource disclosure.

Missing optional weather data shall not
automatically cause an ordinary report
request to fail.

## 8. Authentication and Session Security

The system uses server-side session-based
authentication.

Authentication data shall be stored in
PostgreSQL-supported session storage.

The browser shall receive a signed session
cookie containing the session identifier.

Passwords and private user details shall
not be stored in the browser cookie.

### 8.1 Session Cookie

Planned cookie name:

carbon.sid

Cookie requirements:

- HttpOnly enabled.
- Secure enabled in HTTPS production.
- SameSite configured appropriately.
- Path restricted to the required application scope.
- Session expiration enforced.
- Session identifier regenerated after login.
- Session invalidated after logout.

The exact session lifetime shall be
configured and documented before deployment.

The session signing secret shall be stored
outside version-controlled source files.

### 8.2 CSRF Protection

State-changing requests shall require
a valid CSRF token and applicable
origin validation.

Protected methods:

- POST
- PUT
- DELETE

A CSRF token endpoint shall allow the
frontend to initialize the required
session-based protection before registration
or authentication.

After successful login and session
regeneration, the frontend shall obtain
a new CSRF token.

The frontend shall send the token using:

X-CSRF-Token

The exact CSRF implementation shall be
verified during backend development.

### 8.3 Authorization

All private endpoints shall verify:

1. Session validity.
2. Account existence.
3. Required profile completion.
4. Resource ownership.
5. Operation eligibility.

The authenticated user identifier shall
be obtained from the server-side session.

Clients shall not be trusted to provide
their own authoritative user identifier.

### 8.4 Password Security

Passwords shall use BCrypt hashing.

Initial project password policy:

- Minimum length: 12 characters.
- Maximum BCrypt input: 72 UTF-8 bytes.
- Passwords shall not be silently truncated.
- Passwords shall not be logged.
- Password hashes shall never be returned.

The BCrypt work factor shall be selected
and benchmarked during implementation.

### 8.5 Session Storage Policy

Session storage shall remain compatible
with the selected PostgreSQL session store.

The existing presentation's hashed session
identifier requirement must be reconciled
with the selected session-store implementation.

The default session library shall not be
assumed to provide hashed database keys
without verification.

## 9. Public and Protected Endpoints

Public endpoints include:

- Health check.
- CSRF token initialization.
- Registration.
- Login.
- Public emission factor information.
- Public calculation methodology.

All private household, consumption, report,
goal and recommendation endpoints require
authentication.

Weather endpoints used by the application
shall require authentication in the
initial version.

This prevents unnecessary uncontrolled
external API usage.

## 10. Health API

### GET /api/health

Purpose:

Verify that the backend process is responding.

Authentication:

Not required.

Successful response:

```json
{
  "success": true,
  "data": {
    "status": "OK"
  }
}
```

The health response shall not expose
database credentials, environment variables,
software secrets or internal configuration.

### GET /api/health/ready

Purpose:

Verify that the application can access
required internal services.

The readiness check shall verify
PostgreSQL availability.

Successful response:

```json
{
  "success": true,
  "data": {
    "status": "READY"
  }
}
```

If PostgreSQL is unavailable:

HTTP 503.

Open-Meteo availability shall not be required
for basic application readiness.

## 11. Authentication API

### 11.1 GET /api/auth/csrf

Purpose:

Initialize or retrieve the session-based
CSRF token.

Authentication:

Not required.

Response:

```json
{
  "success": true,
  "data": {
    "csrfToken": "generated-token"
  }
}
```

The token shall not be logged.

The response shall not be cached.

### 11.2 POST /api/auth/register

Purpose:

Create a user account and associated household.

Authentication:

Not required.

Request:

```json
{
  "email": "demo@example.com",
  "password": "ExamplePassword2026",
  "passwordConfirmation": "ExamplePassword2026"
}
```

Validation:

- Email format must be valid.
- Email must be normalized.
- Email must be unique.
- Password must satisfy the password policy.
- Password confirmation must match.
- CSRF protection shall be applied.

Registration shall create the user and the
associated incomplete household profile
within one database transaction.

The initial registration flow does not
automatically authenticate the user.

The user shall proceed to the login screen.

Successful response:

HTTP 201.

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "1",
      "email": "demo@example.com"
    },
    "profileCompleted": false
  }
}
```

Possible errors:

- VALIDATION_ERROR
- EMAIL_CONFLICT
- CSRF_INVALID
- RATE_LIMIT_EXCEEDED

Email format validation does not establish
ownership of an email account.

Email verification and password recovery
are not included in the initial API contract.

### 11.3 POST /api/auth/login

Purpose:

Authenticate a registered user.

Request:

```json
{
  "email": "demo@example.com",
  "password": "ExamplePassword2026"
}
```

Successful behavior:

- Validate credentials.
- Regenerate the session identifier.
- Associate the session with the user.
- Set the session cookie.
- Return profile completion information.

Response:

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "1",
      "email": "demo@example.com"
    },
    "profileCompleted": false
  }
}
```

The frontend shall retrieve a new
CSRF token after login.

Possible errors:

- INVALID_CREDENTIALS
- CSRF_INVALID
- RATE_LIMIT_EXCEEDED

Incorrect email and incorrect password
shall use a generic authentication message.

### 11.4 GET /api/auth/me

Purpose:

Retrieve the authenticated user.

Authentication:

Required.

Response:

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "1",
      "email": "demo@example.com"
    },
    "profileCompleted": true
  }
}
```

If no valid session exists:

HTTP 401.

### 11.5 POST /api/auth/logout

Purpose:

Terminate the current authenticated session.

Authentication:

Required.

CSRF protection:

Required.

Successful behavior:

- Destroy the current server-side session.
- Clear the session cookie.

Successful response:

HTTP 204.

### 11.6 DELETE /api/auth/account

Purpose:

Delete the authenticated account and
associated private data.

Authentication:

Required.

Request:

```json
{
  "password": "ExamplePassword2026",
  "confirmDeletion": true
}
```

The backend shall:

1. Validate the authenticated user.
2. Verify CSRF protection.
3. Verify the current password.
4. Verify explicit deletion confirmation.
5. Delete associated private records.
6. Invalidate all account sessions.
7. Delete the user account.
8. Clear the current session cookie.

Related database deletion operations shall
be executed transactionally.

Shared weather and emission reference data
shall not be deleted.

Successful response:

HTTP 204.

## 12. Household API

### 12.1 GET /api/household

Purpose:

Retrieve the current default household profile.

Authentication:

Required.

Response:

```json
{
  "success": true,
  "data": {
    "id": "1",
    "location": {
      "code": "ERZURUM_CENTER",
      "cityName": "Erzurum",
      "countryCode": "TR"
    },
    "members": 4,
    "hasGas": true,
    "heatingType": "NATURAL_GAS",
    "gasIncludesHeating": true,
    "usesElectricHeater": false,
    "usesAirConditioner": false,
    "hasGarden": false,
    "profileCompleted": true
  }
}
```

Incomplete profile fields may return null.

### 12.2 PUT /api/household

Purpose:

Complete or update the default household profile.

Authentication:

Required.

Request:

```json
{
  "members": 4,
  "hasGas": true,
  "heatingType": "NATURAL_GAS",
  "gasIncludesHeating": true,
  "usesElectricHeater": false,
  "usesAirConditioner": false,
  "hasGarden": false
}
```

Supported heating types:

- NATURAL_GAS
- CENTRAL
- ELECTRIC
- STOVE
- OTHER

Validation:

- Members must be an integer between 1 and 30.
- Required Boolean fields must be present.
- Heating type must be supported.
- Gas heating information must be consistent.
- The reference location is assigned by
  the backend.

Users cannot submit arbitrary coordinates
in the initial version.

Successful response:

HTTP 200 with the updated household profile.

Updating the default profile shall not
modify existing historical monthly contexts.

### 12.3 GET /api/household/months/:month

Purpose:

Retrieve the stored household context
for a selected month.

Example:

GET /api/household/months/2026-11

Response:

```json
{
  "success": true,
  "data": {
    "id": "15",
    "month": "2026-11",
    "members": 4,
    "hasGas": true,
    "heatingType": "NATURAL_GAS",
    "gasIncludesHeating": true,
    "usesElectricHeater": false,
    "usesAirConditioner": false,
    "hasGarden": false
  }
}
```

If no stored context exists:

HTTP 404.

The frontend may retrieve the default profile
and ask the user to confirm it for that month.

### 12.4 PUT /api/household/months/:month

Purpose:

Create or update month-specific
household characteristics.

Request:

```json
{
  "members": 4,
  "hasGas": true,
  "heatingType": "NATURAL_GAS",
  "gasIncludesHeating": true,
  "usesElectricHeater": false,
  "usesAirConditioner": false,
  "hasGarden": false
}
```

Validation:

- The selected month must be valid.
- The default household profile must be complete.
- Household characteristics must be consistent.
- Ownership must be verified.
- Existing gas records must remain consistent
  with gas connection status.

Future contexts may exist for eligible goals.

Future consumption records are prohibited.

If a context is created:

HTTP 201.

If an existing context is updated:

HTTP 200.

A conflicting gas connection update shall
return HTTP 409.

## 13. Consumption API

### 13.1 Supported Resources

| Resource Type | Consumption Unit |
| ------------- | ---------------- |
| ELECTRICITY   | kWh              |
| NATURAL_GAS   | Sm3              |
| WATER         | m3               |

Units shall be determined by the backend.

The frontend shall not assign arbitrary
emission factors or resource units.

### 13.2 POST /api/consumption

Purpose:

Create an individual consumption record.

Authentication:

Required.

Request:

```json
{
  "month": "2026-11",
  "resourceType": "ELECTRICITY",
  "quantity": "250.000"
}
```

Requirements:

- Completed household profile.
- Confirmed monthly household context.
- Valid selected month.
- Valid resource type.
- Non-negative decimal quantity.
- Maximum three decimal places.
- Applicable gas connection status.
- Available verified emission factor.
- No duplicate month-resource record.

The backend shall assign the applicable
emission factor identifier.

Successful response:

HTTP 201.

```json
{
  "success": true,
  "data": {
    "id": "101",
    "month": "2026-11",
    "resourceType": "ELECTRICITY",
    "quantity": "250.000",
    "unit": "kWh",
    "emissionFactorId": "1",
    "estimatedEmissions": "117.25"
  }
}
```

The emission example uses the initial
reference electricity factor.

A duplicate resource record shall return:

HTTP 409.

### 13.3 GET /api/consumption?month=YYYY-MM

Purpose:

Retrieve the selected month's consumption records.

Example:

GET /api/consumption?month=2026-11

Response:

```json
{
  "success": true,
  "data": {
    "month": "2026-11",
    "periodStatus": "CLOSED",
    "records": [
      {
        "id": "101",
        "resourceType": "ELECTRICITY",
        "quantity": "250.000",
        "unit": "kWh"
      },
      {
        "id": "102",
        "resourceType": "NATURAL_GAS",
        "quantity": "260.000",
        "unit": "Sm3"
      },
      {
        "id": "103",
        "resourceType": "WATER",
        "quantity": "17.000",
        "unit": "m3"
      }
    ],
    "completeness": {
      "status": "COMPLETE",
      "missingResources": []
    }
  }
}
```

An empty month shall return an empty record list.

Missing records shall not be represented
as zero-valued consumption records.

If no monthly context exists, the response
shall identify the missing context and
shall not fabricate household characteristics.

### 13.4 GET /api/consumption/:id

Purpose:

Retrieve one owned consumption record.

Authentication:

Required.

Successful response:

HTTP 200 with the requested record.

If the record does not exist or does not
belong to the authenticated household:

HTTP 404.

### 13.5 PUT /api/consumption/:id

Purpose:

Update an existing consumption quantity.

Request:

```json
{
  "quantity": "230.500"
}
```

The backend shall:

- Verify record ownership.
- Validate the new quantity.
- Preserve the resource type.
- Preserve the associated month.
- Preserve the assigned emission factor.
- Update the modification timestamp.

Successful response:

HTTP 200 with the updated record.

Changing the month or resource type
requires deleting the old record and
creating an appropriate new record.

### 13.6 DELETE /api/consumption/:id

Purpose:

Delete an existing consumption record.

The frontend shall request explicit
user confirmation before sending
the deletion request.

The backend shall verify authentication,
CSRF protection and record ownership.

Successful response:

HTTP 204.

Reports, recommendations and goals shall
reflect the updated consumption data.

### 13.7 Consumption Data Consistency

Creating, updating and deleting records
shall not silently modify unrelated
household or historical records.

When multiple resources are submitted
from the frontend, the initial API may
process them as separate requests.

The frontend shall identify individual
success and failure results.

An optional transactional batch endpoint
may be introduced only if documented
and tested separately.

## 14. Reports API

### 14.1 GET /api/reports/monthly?month=YYYY-MM

Purpose:

Retrieve a monthly consumption and
emission report.

Example:

GET /api/reports/monthly?month=2026-11

Response:

```json
{
  "success": true,
  "data": {
    "month": "2026-11",
    "periodStatus": "CLOSED",
    "members": 4,
    "completeness": {
      "status": "COMPLETE",
      "missingResources": []
    },
    "resources": [
      {
        "resourceType": "ELECTRICITY",
        "quantity": "250.000",
        "unit": "kWh",
        "estimatedEmissions": "117.25",
        "status": "RECORDED"
      },
      {
        "resourceType": "NATURAL_GAS",
        "quantity": "260.000",
        "unit": "Sm3",
        "estimatedEmissions": "503.27",
        "status": "RECORDED"
      },
      {
        "resourceType": "WATER",
        "quantity": "17.000",
        "unit": "m3",
        "estimatedEmissions": "2.53",
        "status": "RECORDED"
      }
    ],
    "totalEstimatedEmissions": "623.05",
    "perPersonEstimatedEmissions": "155.76",
    "emissionUnit": "kg CO2e",
    "weatherAvailability": "AVAILABLE"
  }
}
```

The example contains synthetic consumption
and weather availability information.

The total shall be calculated using
unrounded intermediate emission values.

If a required resource is missing:

- completeness.status is INCOMPLETE.
- totalEstimatedEmissions is null.
- perPersonEstimatedEmissions is null.
- Available resource values may be displayed.

If natural gas is not applicable:

- Natural gas status is NOT_APPLICABLE.
- Scoped natural gas emissions equal zero.
- No artificial consumption record is created.

If the selected month is open:

- periodStatus is OPEN.
- Available values are provisional.
- Full-month comparison rules are not applied.

If no monthly context exists:

- The report shall identify the missing context.
- Members and complete emission totals are null.
- The frontend shall display an appropriate
  empty-state message.

### 14.2 GET /api/reports/history

Query parameters:

- endMonth: YYYY-MM
- months: 6 or 12

Example:

GET /api/reports/history?endMonth=2026-11&months=6

Purpose:

Retrieve historical data for charts.

Illustrative response:

```json
{
  "success": true,
  "data": {
    "endMonth": "2026-11",
    "months": 6,
    "items": [
      {
        "month": "2026-06",
        "periodStatus": "CLOSED",
        "completeness": "INCOMPLETE",
        "totalEstimatedEmissions": null
      },
      {
        "month": "2026-07",
        "periodStatus": "CLOSED",
        "completeness": "COMPLETE",
        "totalEstimatedEmissions": "105.00"
      }
    ]
  }
}
```

The example is abbreviated.

The actual response shall contain exactly
the requested number of calendar months
in chronological order.

Missing months shall remain visible
as empty periods.

Each history item shall provide the
resource quantities, applicable emissions
and monthly completeness information.

### 14.3 GET /api/reports/comparison

Query parameters:

- month: YYYY-MM
- resourceType: ELECTRICITY, NATURAL_GAS or WATER

Example:

GET /api/reports/comparison?month=2026-11&resourceType=NATURAL_GAS

Purpose:

Retrieve available historical comparisons.

Supported baseline types:

- PREVIOUS_MONTH
- PREVIOUS_THREE_VALID_MONTHS
- LIMITED_HISTORY
- RECENT_VALID_MONTH
- PREVIOUS_YEAR_SAME_MONTH

Supported comparison metrics:

- HOUSEHOLD_TOTAL
- PER_PERSON
- DAILY_HOUSEHOLD
- DAILY_PER_PERSON

Response:

```json
{
  "success": true,
  "data": {
    "month": "2026-11",
    "resourceType": "NATURAL_GAS",
    "status": "AVAILABLE",
    "primaryComparison": {
      "baselineType": "PREVIOUS_YEAR_SAME_MONTH",
      "baselineMonths": ["2025-11"],
      "metric": "HOUSEHOLD_TOTAL",
      "currentValue": "260",
      "referenceValue": "200",
      "absoluteChange": "60",
      "percentageChange": "30",
      "unit": "Sm3",
      "currentMonthlyHdd": "660",
      "referenceMonthlyHdd": "450",
      "hddChangePercent": "46.67",
      "limitations": []
    },
    "additionalComparisons": []
  }
}
```

Electricity and water use per-person
consumption as the primary comparison metric.

Natural gas uses household-total consumption
as the primary comparison metric and includes
daily-normalized supporting indicators.

HDD comparisons use daily-normalized HDD
when calendar-month lengths differ.

The selected baseline shall follow
decision-rules.md.

A zero reference shall produce a null
percentageChange.

Available absolute differences may still
be displayed.

Open months shall not be directly compared
against completed full-month totals.

### 14.4 GET /api/reports/savings?month=YYYY-MM

Purpose:

Retrieve observed consumption reductions
and estimated emission changes.

Each resource result shall identify:

- resourceType
- baselineType
- baselineMonths
- comparisonMetric
- referenceValue
- currentValue
- observedReduction
- unit
- estimatedEmissionReduction
- limitations

Positive observedReduction indicates
a measured reduction.

Negative observedReduction indicates
a measured increase.

Physical quantities shall not be summed
across different resource units.

A complete combined emission reduction
shall only be returned when a consistent,
comparable baseline and complete data
exist for all applicable resources.

Different resource baselines shall not
be silently combined into a single total.

Monetary savings are outside the
initial project scope.

Observed reductions shall not be
presented as proven effects of advice.

## 15. Weather API

### 15.1 General Principles

The backend integrates with:

- Open-Meteo Historical Weather API.
- Open-Meteo Forecast API.

Reference location:

- Location code: ERZURUM_CENTER
- Latitude: 39.90
- Longitude: 41.27
- Timezone: Europe/Istanbul

The client shall not provide arbitrary
coordinates or external API URLs.

Weather requests shall use fixed,
backend-controlled provider addresses.

Historical and forecast data shall
remain separate.

### 15.2 GET /api/weather/monthly?month=YYYY-MM

Purpose:

Retrieve the selected month's regional
meteorological summary.

Example:

GET /api/weather/monthly?month=2026-11

Response:

```json
{
  "success": true,
  "data": {
    "month": "2026-11",
    "location": {
      "code": "ERZURUM_CENTER",
      "cityName": "Erzurum",
      "latitude": 39.9,
      "longitude": 41.27,
      "timezone": "Europe/Istanbul"
    },
    "availability": "AVAILABLE",
    "source": "Open-Meteo",
    "dataType": "HISTORICAL",
    "averageTemperature": "-4.00",
    "minimumTemperature": "-15.00",
    "maximumTemperature": "7.00",
    "totalPrecipitationMm": "35.000",
    "totalRainfallMm": "8.000",
    "totalSnowfallCm": "42.000",
    "snowfallDays": 12,
    "frostDays": 24,
    "totalHdd": "660.00",
    "hddMethod": "EUROSTAT_15_18",
    "expectedDays": 30,
    "availableDays": 30,
    "isComplete": true,
    "calculatedAt": "2026-12-02T16:00:00Z"
  }
}
```

These values are synthetic examples,
not an actual Erzurum weather report.

The actual response shall include
metric-specific coverage information,
source dataset information and units.

Incomplete indicators shall be clearly
identified.

Missing meteorological values shall
use null.

### 15.3 GET /api/weather/forecast

Purpose:

Retrieve valid current and forecast
meteorological information.

Response:

```json
{
  "success": true,
  "data": {
    "locationCode": "ERZURUM_CENTER",
    "source": "Open-Meteo",
    "dataType": "FORECAST",
    "availability": "AVAILABLE",
    "fetchedAt": "2026-12-02T15:00:00Z",
    "expiresAt": "2026-12-02T18:00:00Z",
    "days": [
      {
        "date": "2026-12-02",
        "temperatureMean": "-4.00",
        "temperatureMin": "-9.00",
        "temperatureMax": "1.00",
        "precipitationMm": "4.00",
        "rainfallMm": "0.00",
        "snowfallCm": "5.00",
        "windSpeedMaxKmh": "28.00"
      }
    ]
  }
}
```

The example contains synthetic values
and an abbreviated forecast list.

The initial forecast horizon includes
the current local calendar day and
the following two days.

The response shall include current
conditions when valid current data
is available.

For preventive recommendations about
upcoming events on the current day,
hourly forecasts or equivalent valid
time-specific information shall be used.

Daily totals alone shall not establish
that an event is still upcoming.

Forecast values shall not be inserted
into finalized historical weather records.

### 15.4 Weather Availability Statuses

Supported statuses:

- AVAILABLE
- PARTIAL
- UNAVAILABLE
- REFRESH_PENDING
- EXPIRED

If the forecast is expired:

- Expiration shall be identified.
- Expired values shall not trigger
  new preventive recommendations.

When the provider is unavailable but
the application can return a valid
availability response:

HTTP 200 with appropriate status information.

A weather request that cannot be processed
because a required internal service failed
may return HTTP 503.

### 15.5 Weather Caching

Historical weather data shall be retrieved
from PostgreSQL when valid stored data exists.

Missing or refreshable data may trigger
a controlled internal refresh operation.

The initial forecast cache duration
is three hours.

Multiple requests for the same location
and period shall not unnecessarily
trigger duplicate external requests.

Ordinary consumption recording and
emission calculations shall not depend
on successful weather API communication.

Weather refresh operations shall use:

- Request timeouts.
- Limited retries.
- Response validation.
- Rate controls.
- Appropriate logging.
- Shared regional caching.

No public administrative weather
refresh endpoint is required.

## 16. Advice API

### 16.1 GET /api/advice?month=YYYY-MM

Purpose:

Retrieve historical consumption
assessments and saving recommendations.

Authentication:

Required.

Example:

GET /api/advice?month=2026-11

Response:

```json
{
  "success": true,
  "data": {
    "month": "2026-11",
    "ruleSetVersion": "V1",
    "decisions": [
      {
        "decisionCode": "GAS_INCREASE_COLDER_WEATHER",
        "ruleId": "NG-01",
        "resourceType": "NATURAL_GAS",
        "baselineType": "PREVIOUS_YEAR_SAME_MONTH",
        "baselineMonths": ["2025-11"],
        "percentageChange": "30.00",
        "relevantWeatherIndicators": {
          "currentMonthlyHdd": "660",
          "referenceMonthlyHdd": "450",
          "hddChangePercent": "46.67"
        },
        "explanation": "Tuketim artisi daha soguk hava kosullariyla iliskili olabilir.",
        "limitations": []
      }
    ],
    "recommendations": [
      {
        "recommendationId": "HEAT-001",
        "category": "HEATING",
        "title": "Isi kayiplarini azaltin",
        "description": "Pencere ve kapilardaki isi kayiplarini kontrol edin.",
        "priority": 2,
        "triggeringRuleIds": ["NG-01"],
        "recommendationGroup": "HISTORICAL",
        "relevantPeriod": "2026-11",
        "reason": "Daha soguk hava kosullariyla iliskili olabilecek tuketim artisi.",
        "sourceReference": "S-04",
        "ruleSetVersion": "V1"
      }
    ]
  }
}
```

The example is abbreviated and synthetic.

The actual decision objects shall include
the full applicable fields defined in
decision-rules.md.

Recommendation text shall be returned
in correctly written Turkish.

The backend shall perform rule evaluation.

The frontend shall display results
without independently changing decisions.

### 16.2 GET /api/advice/forecast

Purpose:

Retrieve preventive recommendations
using valid current and forecast weather.

The backend shall use the current
household profile.

Response:

```json
{
  "success": true,
  "data": {
    "availability": "AVAILABLE",
    "ruleSetVersion": "V1",
    "recommendations": [
      {
        "recommendationId": "WEATHER-001",
        "category": "WEATHER",
        "title": "Don kosullarina karsi onlem alin",
        "description": "Acikta kalan su borularinin uygun yalitimini kontrol edin.",
        "priority": 1,
        "triggeringRuleIds": ["WX-01"],
        "recommendationGroup": "FORECAST",
        "validFrom": "2026-12-03T00:00:00+03:00",
        "validUntil": "2026-12-04T00:00:00+03:00",
        "reason": "Sifirin altinda sicaklik tahmini bulunuyor.",
        "ruleSetVersion": "V1"
      }
    ]
  }
}
```

The example contains synthetic data.

If valid forecast information is unavailable:

- Return the appropriate availability status.
- Return an empty forecast recommendation list.
- Preserve ordinary consumption recommendations.

### 16.3 Recommendation Filtering

All recommendations shall be filtered
according to applicable household
characteristics.

Examples:

- No gas-specific advice without gas usage.
- No individual boiler advice without
  individual natural gas heating.
- No outdoor irrigation advice without
  garden or irrigation availability.
- No air conditioner advice without
  applicable air conditioner usage.
- No electric heater advice without
  electric heating equipment.

Recommendation identifiers shall be
deduplicated within each recommendation group.

Recommendation priority shall follow
decision-rules.md.

## 17. Goals API

### 17.1 GET /api/goals?month=YYYY-MM

Purpose:

Retrieve the selected monthly goal
and its calculated status.

Response:

```json
{
  "success": true,
  "data": {
    "month": "2026-11",
    "targetKgCo2e": "650.000",
    "currentEstimatedEmissions": "623.05",
    "status": "MET",
    "periodStatus": "CLOSED",
    "consumptionCompleteness": "COMPLETE"
  }
}
```

Goal evaluation shall use the
unrounded emission total.

Supported statuses:

- MET
- EXCEEDED
- PENDING
- NO_GOAL

When no goal exists:

```json
{
  "success": true,
  "data": {
    "month": "2026-11",
    "targetKgCo2e": null,
    "status": "NO_GOAL"
  }
}
```

### 17.2 PUT /api/goals/:month

Purpose:

Create or update an eligible monthly goal.

Example:

PUT /api/goals/2026-12

Request:

```json
{
  "targetKgCo2e": "650.000"
}
```

Validation:

- Target must be positive.
- Target must be a valid decimal value.
- Maximum three decimal places.
- Selected month must be eligible.
- Household profile must be complete.
- Ownership must be verified.

The initial version allows goal creation
and modification for current or future
eligible calendar months.

Closed historical goals shall not be
modified through ordinary goal updates.

If a future monthly household context
does not exist, it may be created
transactionally using the default profile.

The monthly context shall be confirmed
before later consumption entry.

Implementation note: the initial UI requires explicit confirmation of
the planned monthly household profile via PUT /api/household/months/:month
before PUT /api/goals/:month. A missing context is not created silently.
Saved future goals are pending; when the month arrives the user may
review or update the saved profile. Future consumption remains prohibited,
and future months do not display observed savings reports. Valid calendar
months use YYYY-MM (0001–9999).


Successful creation:

HTTP 201.

Successful update:

HTTP 200.

### 17.3 Goal Evaluation Rules

- Open month: PENDING.
- Incomplete required consumption: PENDING.
- Closed complete month at or below
  the target: MET.
- Closed complete month above
  the target: EXCEEDED.
- No goal: NO_GOAL.

Weather shall not modify the emission
total or goal threshold.

Goal status shall be derived dynamically.

## 18. Reference API

### 18.1 GET /api/reference/emission-factors

Purpose:

Provide documented emission factor
information and calculation sources.

Authentication:

Not required.

The response shall include:

- id
- resourceType
- factorValue
- consumptionUnit
- emissionUnit
- sourceName
- sourceUrl
- sourceYear
- geographicalScope
- methodology
- limitations
- version

The default response shall return
the active verified factors.

An optional version or factor identifier
filter may retrieve documented historical
factor information.

Initial reference values:

| Resource    |       Factor |
| ----------- | -----------: |
| ELECTRICITY |        0.469 |
| NATURAL_GAS | 1.9356417234 |
| WATER       |        0.149 |

The initial values must not be activated
as verified production factors until
the required source review is complete.

The water factor shall be identified
as an international proxy.

### 18.2 GET /api/reference/methodology

Purpose:

Provide public explanations of the
application's calculation methods.

The response shall explain:

- Resource emission estimation.
- Monthly emission totals.
- Per-person emissions.
- Missing-data rules.
- Historical comparison methods.
- HDD methodology.
- Weather-related limitations.
- Recommendation limitations.
- Emission factor sources.

The reference endpoints may be implemented
within existing backend modules.

A separate microservice or additional
architecture tier is not required.

## 19. API Endpoint Summary

| Method | Endpoint                        | Authentication |
| ------ | ------------------------------- | -------------- |
| GET    | /api/health                     | No             |
| GET    | /api/health/ready               | No             |
| GET    | /api/auth/csrf                  | No             |
| POST   | /api/auth/register              | No             |
| POST   | /api/auth/login                 | No             |
| GET    | /api/auth/me                    | Yes            |
| POST   | /api/auth/logout                | Yes            |
| DELETE | /api/auth/account               | Yes            |
| GET    | /api/household                  | Yes            |
| PUT    | /api/household                  | Yes            |
| GET    | /api/household/months/:month    | Yes            |
| PUT    | /api/household/months/:month    | Yes            |
| POST   | /api/consumption                | Yes            |
| GET    | /api/consumption                | Yes            |
| GET    | /api/consumption/:id            | Yes            |
| PUT    | /api/consumption/:id            | Yes            |
| DELETE | /api/consumption/:id            | Yes            |
| GET    | /api/reports/monthly            | Yes            |
| GET    | /api/reports/history            | Yes            |
| GET    | /api/reports/comparison         | Yes            |
| GET    | /api/reports/savings            | Yes            |
| GET    | /api/weather/monthly            | Yes            |
| GET    | /api/weather/forecast           | Yes            |
| GET    | /api/advice                     | Yes            |
| GET    | /api/advice/forecast            | Yes            |
| GET    | /api/goals                      | Yes            |
| PUT    | /api/goals/:month               | Yes            |
| GET    | /api/reference/emission-factors | No             |
| GET    | /api/reference/methodology      | No             |

Authentication requirements are separate
from CSRF requirements.

All state-changing requests shall
receive applicable CSRF protection.

## 20. API Error Codes

| Error Code                     | HTTP Status |
| ------------------------------ | ----------: |
| MALFORMED_REQUEST              |         400 |
| VALIDATION_ERROR               |         422 |
| INVALID_MONTH                  |         422 |
| FUTURE_CONSUMPTION_NOT_ALLOWED |         422 |
| INVALID_QUANTITY               |         422 |
| INVALID_MEMBER_COUNT           |         422 |
| INVALID_RESOURCE_TYPE          |         422 |
| INVALID_HEATING_TYPE           |         422 |
| INVALID_GOAL                   |         422 |
| AUTHENTICATION_REQUIRED        |         401 |
| INVALID_CREDENTIALS            |         401 |
| PASSWORD_VERIFICATION_FAILED   |         403 |
| CSRF_INVALID                   |         403 |
| FORBIDDEN                      |         403 |
| RESOURCE_NOT_FOUND             |         404 |
| MONTH_CONTEXT_NOT_FOUND        |         404 |
| EMAIL_CONFLICT                 |         409 |
| DUPLICATE_CONSUMPTION          |         409 |
| GAS_CONTEXT_CONFLICT           |         409 |
| GAS_NOT_APPLICABLE             |         422 |
| PROFILE_INCOMPLETE             |         409 |
| GOAL_PERIOD_CLOSED             |         409 |
| PAYLOAD_TOO_LARGE              |         413 |
| UNSUPPORTED_MEDIA_TYPE         |         415 |
| RATE_LIMIT_EXCEEDED            |         429 |
| DATABASE_UNAVAILABLE           |         503 |
| EMISSION_FACTOR_UNAVAILABLE    |         503 |
| INTERNAL_ERROR                 |         500 |

Insufficient historical data and
unavailable optional weather information
are normal application conditions.

They shall generally be represented
using data availability statuses
rather than server errors.

## 21. Input Validation

All external request data shall
be validated by the backend.

Validation shall cover:

- Request body.
- Route parameters.
- Query parameters.
- Identifier formats.
- Calendar month formats.
- Numeric and decimal formats.
- Enumeration values.
- Required Boolean values.
- Maximum accepted input lengths.
- Supported content types.

Zod schemas shall be used for
request validation.

Unknown or unauthorized writable fields
shall be rejected.

The client shall not be allowed to assign:

- Account ownership.
- Arbitrary user identifiers.
- Arbitrary emission factors.
- Computed emission results.
- Goal evaluation statuses.
- Decision results.
- Recommendation priorities.
- Arbitrary weather coordinates.
- Session identifiers.

## 22. Security and Middleware

Planned middleware responsibilities:

1. Request identification.
2. Security HTTP headers.
3. Controlled JSON body parsing.
4. CORS when required.
5. Session loading.
6. Authentication rate limiting.
7. Origin and CSRF validation.
8. Authentication verification.
9. Request schema validation.
10. Resource ownership verification.
11. Business logic execution.
12. Centralized error handling.

Middleware order shall be adapted
to the needs of individual routes.

State-changing requests shall pass
the required security checks before
business operations are executed.

Initial JSON request body limit:

32 KB.

Initial authentication rate-limit proposal:

- Login: 10 attempts per 15 minutes
  per applicable account and IP policy.
- Registration: 5 attempts per hour per IP.

The final configuration shall consider
shared networks, abuse prevention
and deployment conditions.

Rate-limit errors shall return HTTP 429.

Sensitive credentials and raw session
identifiers shall not be logged.

Private API responses shall use
appropriate cache-control settings.

## 23. Frontend Integration

The frontend shall use a centralized
API client.

Planned frontend service files:

```text
frontend/src/services/
├── api-client.ts
├── auth.service.ts
├── household.service.ts
├── consumption.service.ts
├── reports.service.ts
├── weather.service.ts
├── advice.service.ts
├── goals.service.ts
└── reference.service.ts
```

The development environment shall
prefer a Vite proxy for /api requests.

This allows the browser to communicate
through the frontend development origin.

The Vite proxy shall forward API requests
to the Express backend.

If separate origins are used:

- Explicit allowed origins are required.
- Credentialed requests shall be configured.
- Cookie and CSRF behavior shall be tested.
- Wildcard credentialed CORS is prohibited.

Same-origin deployment is preferred
for the initial production architecture.

Frontend API calls shall handle:

- Loading states.
- Successful responses.
- Validation errors.
- Authentication expiration.
- Network failures.
- Missing data.
- Weather availability.
- Request cancellation where appropriate.

Automatic retries shall not blindly
repeat state-changing requests.

## 24. Backend API Implementation Structure

```text
backend/src/
├── app.ts
├── server.ts
├── config/
├── db/
├── middleware/
│   ├── auth.middleware.ts
│   ├── csrf.middleware.ts
│   ├── validate.middleware.ts
│   └── error.middleware.ts
├── modules/
│   ├── auth/
│   ├── household/
│   ├── consumption/
│   ├── calculation/
│   ├── weather/
│   ├── reports/
│   ├── advice/
│   └── goals/
├── types/
└── utils/
```

Controllers shall handle HTTP
communication.

Services shall implement business rules.

Repositories shall manage database queries.

Validation schemas shall define
accepted request structures.

Calculation and decision functions
shall remain independently testable.

All backend modules shall execute
within the modular monolith.

## 25. API Request Sequences

### 25.1 Registration and Login

```mermaid
sequenceDiagram
    participant F as Frontend
    participant A as Backend
    participant D as PostgreSQL

    F->>A: GET /api/auth/csrf
    A-->>F: CSRF token
    F->>A: POST /api/auth/register
    A->>D: Create user and household
    D-->>A: Transaction committed
    A-->>F: 201 Created
    F->>A: POST /api/auth/login
    A->>D: Verify account and store session
    D-->>A: Session stored
    A-->>F: Session cookie and profile status
    F->>A: GET /api/auth/csrf
    A-->>F: New CSRF token
```

### 25.2 Consumption Recording

```mermaid
sequenceDiagram
    participant F as Frontend
    participant A as Backend
    participant D as PostgreSQL

    F->>A: PUT monthly household context
    A->>D: Validate and save context
    D-->>A: Context saved
    A-->>F: Success
    F->>A: POST /api/consumption
    A->>A: Authenticate and validate
    A->>D: Save consumption record
    D-->>A: Record saved
    A-->>F: 201 Created
    F->>A: GET monthly report
    A->>D: Retrieve consumption and factors
    D-->>A: Stored values
    A->>A: Calculate emissions
    A-->>F: Monthly report
```

### 25.3 Weather-Aware Recommendations

```mermaid
sequenceDiagram
    participant F as Frontend
    participant A as Backend
    participant D as PostgreSQL
    participant W as Open-Meteo

    F->>A: GET /api/advice
    A->>D: Retrieve household and consumption
    D-->>A: Historical records
    A->>D: Retrieve historical weather
    D-->>A: Available weather data

    alt Required weather data available
        A->>A: Evaluate weather-aware rules
    else Weather data missing
        A->>A: Evaluate consumption-only rules
        A->>A: Request controlled weather refresh
    end

    A-->>F: Decisions and recommendations

    opt Weather refresh required
        A->>W: Request historical weather
        W-->>A: Weather response
        A->>A: Validate and aggregate data
        A->>D: Save validated weather
    end
```

The refresh mechanism shall be implemented
with bounded concurrency and reliable
error handling.

The diagram describes the planned
logical behavior, not an implemented
background job infrastructure.

## 26. API Performance

The report API shall support the
performance target defined in requirements.md.

At least 95% of twelve-month report
requests shall complete in less than
two seconds in the defined test environment.

Performance tests shall document:

- Hardware and software environment.
- Database seed size.
- Number of requests.
- Concurrent user assumptions.
- Warm-up behavior.
- Response time distribution.
- Error rate.

Database queries shall use appropriate
indexes and connection pooling.

Unnecessary external API calls shall
not block standard emission reports.

## 27. API Testing

Automated API testing shall use
Vitest and Supertest.

A separate PostgreSQL test database
shall be used.

Planned test coverage:

- Health and readiness endpoints.
- CSRF token initialization.
- Registration.
- Duplicate registration.
- Password validation.
- Login.
- Invalid credentials.
- Session regeneration.
- Logout.
- Unauthorized requests.
- Cross-user resource access.
- Household profile management.
- Historical household context preservation.
- Consumption creation.
- Consumption retrieval.
- Consumption updates.
- Consumption deletion.
- Duplicate consumption rejection.
- Negative and invalid quantity rejection.
- Future consumption rejection.
- Monthly emission reports.
- Missing data behavior.
- Six-month and twelve-month reports.
- Historical baseline selection.
- Zero-reference comparisons.
- Weather response validation.
- Historical weather availability.
- Forecast expiration.
- External API failure.
- HDD calculations.
- Recommendation eligibility.
- Recommendation deduplication.
- Goal management.
- Goal evaluation.
- Account deletion.
- Session invalidation.
- Rate limiting.
- Response format consistency.
- Performance requirements.

External weather responses shall be
mocked in deterministic automated tests.

Separate controlled live integration
tests may verify the actual provider
connection.

## 28. API Documentation Strategy

This Markdown document defines
the initial human-readable API design.

The implemented API contracts shall
later be documented in a versioned
OpenAPI specification.

Planned documentation:

```text
docs/
├── api-design.md
└── openapi.yaml
```

The OpenAPI specification shall
include the final schemas, endpoints,
security requirements and error responses.

The implemented API and OpenAPI
documentation shall be kept consistent.

## 29. Requirements Traceability

| Requirement    | API Group                         |
| -------------- | --------------------------------- |
| FR-01          | Authentication                    |
| FR-02          | Authentication                    |
| FR-03, FR-04   | Household                         |
| FR-05 to FR-09 | Consumption                       |
| FR-10 to FR-12 | Reports                           |
| FR-13, FR-14   | Reports                           |
| FR-15          | Advice                            |
| FR-16, FR-17   | Goals                             |
| FR-18          | Protected endpoints               |
| FR-19          | Authentication account deletion   |
| FR-20          | Reference and Reports             |
| FR-21, FR-22   | Weather                           |
| FR-23          | Reports and Advice                |
| FR-24          | Weather and Forecast Advice       |
| FR-25          | Weather                           |
| NFR-01         | Reports performance               |
| NFR-02, NFR-03 | Authentication and Authorization  |
| NFR-04         | Validation and Database Integrity |
| NFR-05         | Calculation and Reports           |
| NFR-11         | Weather service resilience        |
| NFR-12         | API communication security        |

## 30. API Limitations

- The initial system supports Erzurum
  city centre as its reference location.
- Consumption records are manually entered.
- Meteorological data has regional limitations.
- Historical comparisons require valid data.
- Weather does not prove consumption causality.
- Forecast data may change.
- Emission values are estimates.
- The initial API does not calculate
  monetary savings.
- Email ownership verification and password
  recovery are not part of the initial contract.
- Hosting and final deployment configuration
  have not yet been selected.

## 31. Implementation Readiness

Before declaring the API complete:

- Verify emission factor sources.
- Finalize the session storage policy.
- Implement and test CSRF protection.
- Finalize endpoint validation schemas.
- Resolve decision rule boundary cases.
- Verify Open-Meteo field mappings.
- Implement database migrations.
- Complete OpenAPI documentation.
- Execute unit and integration tests.
- Verify frontend compatibility.
- Execute security and performance tests.

API implementation shall not be
declared complete solely because
the design document exists.

## 32. Related Project Documents

- requirements.md
- architecture.md
- database-design.md
- decision-rules.md
- test-plan.md
- group-responsibilities.md

This document defines the planned
REST API architecture and contracts.

All implementation details shall
be validated through the corresponding
automated and manual tests.
