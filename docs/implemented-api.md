# Implemented API contract

This document takes precedence over the provisional API design for the current local implementation. Prefix: /api. Successful JSON responses: { success: true, data: ... }; errors: { success: false, error: { code, message } }. Successful DELETE operations return 204 without a body.

| Method | Path | Input |
|---|---|---|
| GET | /health, /health/ready | Public service and database readiness |
| POST | /auth/register, /auth/login | email, password |
| GET | /auth/me | Session |
| POST | /auth/logout | Session |
| DELETE | /auth/account | Current password and explicit confirmation |
| GET, PUT | /household | Default household profile fields |
| GET, PUT | /household/months/:month | Month-specific profile |
| GET, POST | /consumption | GET month; POST month, resourceType, quantity |
| GET, PUT, DELETE | /consumption/:id | PUT quantity; record ownership enforced |
| GET | /reports/monthly | month |
| GET | /reports/history | endMonth, months (6 or 12) |
| GET | /reports/comparison | month, resourceType |
| GET | /reports/savings | month |
| GET | /goals | month |
| PUT | /goals/:month | targetKgCo2e as decimal string |
| GET | /weather/monthly | month |
| GET | /weather/forecast | Three-day regional forecast |
| POST | /weather/forecast/preview?view=weather or advice | Authenticated, temporary browser forecast. Requires JSON and X-Carbon-Request. Never writes the shared forecast cache. Invalid data returns 422. |
| GET | /advice | month; optional weather refresh |
| GET | /advice/forecast | Current forecast-based advice |
| GET | /reference/emission-factors | Optional id/version; public reference |
| GET | /reference/methodology | Public methodology |

All private routes require an authenticated session, except register/login. Dates YYYY-MM. Decimal quantities are strings; missing data is distinct from recorded zero. Future goals require a monthly household context; consumption cannot be entered before the period begins.

## Request and session protection

The implementation uses same-origin JSON API requests, a mandatory `X-Carbon-Request: 1` header on protected state-changing operations, and Origin checking against the development frontend or configured production APP_ORIGIN. Cross-origin CORS access is not granted. This replaces the provisional token endpoint /auth/csrf and X-CSRF-Token scheme; there is no such endpoint or per-session CSRF token in the implemented API. Unsupported payload media types return 415, oversized JSON 413, malformed JSON 400, invalid origin/header 403. Authentication rate limiting returns 429. Session identifiers are regenerated at login, stored as SHA-256 digests in PostgreSQL and invalidated at logout or account deletion. Cookie is HttpOnly, SameSite=Lax and Secure in production configuration; private responses use no-store. Public HTTPS deployment and reverse-proxy cookie behavior require separate verification.

Goal GET and PUT responses include progress. Missing target or incomplete total gives null. Otherwise percent is a rounded integer string, difference is an absolute two-decimal kg CO₂e string and direction is UNDER, AT_LIMIT or OVER, evaluated before rounding. The separate status remains PENDING until the month is closed and complete.
