# SRS traceability — formal scope
| Requirement | Main formal events / level | Scope note |
|---|---|---|
| FR-01 registration | RegisterUser M0/M4 | normalized email, length policy, opaque verifier, fresh owner |
| FR-02 authentication/logout | Login/Logout M0/M4, additional/renew/rotation/expiry | credentials, sessions, expiration; crypto/HTTP abstracted |
| FR-03 household | SaveHouseholdProfile, ReadHouseholdProfile | valid profile; owner/session guard |
| FR-04 month context | SaveMonthlyProfile / SaveFutureMonthlyProfile / ReadMonthlyProfile | independent per-month data |
| FR-05–09 consumption | Add/Update/DeleteConsumption, M1/M2/M4 | applicable gas, nonnegative quantity, unique key, no future, own session |
| FR-10–12 emissions/missing | ReadResourceEmission / ReadCompleteMonth / ReadIncompleteMonth / ReadMissingContext, M2 | stored factor, exact arithmetic, complete vs absent |
| FR-13 history | ReadConsumptionHistory M5 plus M2 reads | 6/12-month owned window; charts outside model |
| FR-14 comparison | ReadComparison M3 | exact scale, baseline selection, raw gas and per-person, zero reference; auxiliary display details abstract |
| FR-15 recommendations | Read*Advice M3/M5 | V1 rule predicates; presentation and reason text outside model |
| FR-16–17 goals | SaveGoal / Read*Goal* M2/M4 | positive target, current/future, closed-only evaluation, explicit context |
| FR-18 ownership | owner invariant M0; own session guards M4/M5 | protected model events; HTTP enforcement separately tested |
| FR-19 deletion | DeleteAccount M0–M4 | confirmation/password and cascades; persisted sessions removed |
| FR-20 explanation | C2 factor constants and exact formulas | textual explanations separately tested |
| FR-21 acquisition | RecordObservedDay / PublishForecast M3/M5 | validated provider adapter assumed; history/forecast separate |
| FR-22 indicators | M3 HDD + M5 dailyMetrics and summary reads | coverage, ranges, counts, exact aggregates |
| FR-23 weather-aware | ReadHDDComparison and historical rule events M3/M5 | normalized HDD, no effect on emission factors |
| FR-24 forecast advice | ReadForecastAdvice M3–M5, PublishForecast | expiry, thresholds and applicability; raw interval selection abstract |
| FR-25 transparency | missing/complete reads, expiry, C2/C3/C5 | metadata/source labels and timestamps representation partly abstract |
| savings | ReadHouseholdSavings / ReadCombinedSavings M3 | observed differences, comparable/common reference, bound factor |
| NFRs | M0–M5 safety invariants/guards where relevant | UI/performance/HTTPS/crypto/transaction behavior not proven by Event-B; separate application tests |

# Carbon Tracker — C4/M4 and C5/M5
Adds four source files; C0–C3 and M0–M3 and all their saved proofs must remain unchanged.
## M4 security refinement
- EMAIL is the already-validated, trimmed, case-normalized email carrier. emails is an injective total function over registered users. Password lengths model the backend's UTF-16 character count and UTF-8 byte limit; registration requires >=8 and <=72 bytes, login/deletion >=1 and <=72 bytes. BCrypt verification is an abstract relation on opaque hash identifiers; plaintext is not persisted in any model variable. Hashing, parsing, signatures and attack resistance are not proven.
- Sessions are associated with their user and expiry; a logical monotone clock represents seconds. A loggedIn user may have multiple persisted sessions, possibly expired but not yet cleaned. Every authenticated read/mutation requires a session owned by that user with expiry strictly after the clock. First login, added session, same-user rotation, rolling renewal, logout of last/other session, and expiry cleanup are modeled. The issuedSessions ghost/history set expresses non-reuse, not real persisted private data. Login as another user in the same browser is abstracted as ending an old session and opening a new one; HTTP transaction interleavings are outside scope.
- DeleteAccount requires a valid session, password verification and explicit TRUE confirmation. All private M1/M2 data and all sessions, email, hash and expiry records for that user are removed; public weather and other accounts are preserved.
## M5 requirement refinement
- Complete historical daily weather observation model: the seven additional metrics in milli-units and mean temperature/HDD in centi-units. Absent fields are missing, not zero. Mean/min/max ordering, valid date and metric bounds are preserved. Partial daily replacement and days without a mean are permitted. Per-metric complete/absent results, exact aggregate numerator, min/max and independent frost/snow/hot/dry day count are specified. Display rounding and exact provider wire-format parsing are application-level responsibilities.
- Gregorian month lengths constrain the abstract month index from C1/M3, including century/leap-year cases. The model does not enforce the application's year-9999 bound or exact correspondence between clock and month boundary.
- History read scopes records to the owned household and 6/12-month inclusive window, with early-calendar truncation. Missing slots appear as absent mappings; per-period emissions use M2 reads.
- Historical V1 primary decisions and additional electricity/water context triggers represent CMP, NG, EL and WT rule codes; comparison, factor, gas and exact threshold computations reuse M2/M3 predicates. Forecast signals use threshold-checked abstract evidence; three dry-day values must be present for hot/dry irrigation. The weather adapter must supply the correct time and aggregated evidence (including unstarted precipitation intervals), with validated cutoffs. Rule descriptions, priority sorting, deduplication, source text and API output serialization remain outside the mathematical state model.
- New read outputs are guarded relational specifications; not a proof that every possible input always returns a response, nor a verified refinement of the executable Node/React program. No assertion of causality from observed differences.
