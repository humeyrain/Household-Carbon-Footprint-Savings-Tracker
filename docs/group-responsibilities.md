# Household Carbon Footprint & Savings Tracker

# Group Responsibilities and Parallel Development Plan

- Version: 3.0
- Date: 02 December 2026
- Academic Year: 2026-2027
- Team Size: 4
- Application Type: Responsive Web Application
- Target Region: Erzurum, Türkiye
- Architecture: Three-Tier Architecture
- Backend Architecture: Modular Monolith
- Development Method: Parallel Feature-Based Development
- Status: Planned Responsibility Allocation

## 1. Purpose

This document defines the project responsibilities,
parallel work packages, workload distribution,
module ownership, collaboration strategy,
testing responsibilities and contribution tracking.

All members shall participate actively throughout
the complete development lifecycle.

Each member is assigned 25% of the estimated
total project workload.

The project shall not be organized as sequential
individual assignments where one member must
finish all tasks before another member can begin.

## 2. Team Members

| Member             | Primary Responsibility                                                     | Planned Contribution |
| ------------------ | -------------------------------------------------------------------------- | -------------------: |
| Ayşegül Altaş      | Frontend Infrastructure, Dashboard, Reporting, Goals and Savings           |                  25% |
| Hümeyra Nur Baran  | Backend Infrastructure, Database Coordination, Authentication and Security |                  25% |
| Türkan Laçin       | Household, Consumption, Emission Calculations and Historical Comparisons   |                  25% |
| Ümmügülsüm Yumuşak | Meteorology, HDD, Decision and Recommendation System                       |                  25% |
| Total              | Complete Project                                                           |                 100% |

## 3. Workload Allocation Method

The estimated total project workload is represented
by 100 relative effort points.

Each member is assigned 25 points.

The allocation considers:

- Research complexity.
- Technical design.
- Frontend development.
- Backend development.
- Database responsibilities.
- Algorithm complexity.
- Testing and defect resolution.
- Documentation.
- Integration and peer review.
- Final report and presentation.

Points represent estimated relative effort.

They do not represent completed work,
commit counts or measured working hours.

Actual workloads shall be reviewed regularly
to maintain a fair contribution balance.

## 4. Work Package A - Ayşegül Altaş

Contribution: 25%

### 4.1 Workload Distribution

| Responsibility                                      | Points |
| --------------------------------------------------- | -----: |
| Shared frontend infrastructure                      |      3 |
| Dashboard and reusable UI components                |      3 |
| Monthly and historical reporting backend            |      4 |
| Charts and historical report interfaces             |      3 |
| Goal management frontend, backend and SQL           |      3 |
| Savings tracking frontend and backend               |      3 |
| Testing, performance and defect resolution          |      3 |
| Research, documentation, reviews and final delivery |      3 |
| Total                                               |     25 |

### 4.2 Technical Responsibilities

- Initialize React, Vite and TypeScript.
- Configure shared frontend architecture.
- Implement application navigation.
- Implement reusable interface components.
- Establish common UI and responsive standards.
- Implement centralized API client.
- Develop dashboard interfaces.
- Implement monthly reporting services.
- Implement six-month and twelve-month reports.
- Develop historical charts.
- Display total and per-person emissions.
- Display historical comparison summaries.
- Integrate weather and recommendation summaries.
- Implement monthly goal management.
- Implement goal evaluation.
- Implement resource savings tracking.
- Implement estimated emission reduction tracking.
- Develop goal and savings interfaces.
- Prepare goal-related database migrations.
- Implement relevant repository queries.
- Handle shared loading, error and empty states.
- Execute reporting and frontend tests.
- Coordinate report performance testing.
- Prepare relevant documentation and final report sections.

### 4.3 Independent Starting Tasks

- Frontend application skeleton.
- Shared application layout.
- Dashboard mockups.
- Reusable chart components.
- Synthetic reporting fixtures.
- Goal evaluation functions.
- Savings calculation functions.

These tasks can begin before the complete
backend and database are available.

### 4.4 Primary Deliverables

- Shared frontend infrastructure.
- Dashboard.
- Monthly reporting services.
- Historical reporting services.
- Goals module.
- Savings tracking functionality.
- Reporting and dashboard interfaces.
- Relevant tests and documentation.

## 5. Work Package B - Hümeyra Nur Baran

Contribution: 25%

### 5.1 Workload Distribution

| Responsibility                                      | Points |
| --------------------------------------------------- | -----: |
| Express and TypeScript backend infrastructure       |      3 |
| PostgreSQL infrastructure and schema coordination   |      3 |
| Registration, login and logout services             |      3 |
| Session management and password security            |      3 |
| Authorization, CSRF and rate limiting               |      3 |
| Authentication and account management interfaces    |      2 |
| Account deletion, CI and deployment configuration   |      2 |
| Security and database testing                       |      3 |
| Research, documentation, reviews and final delivery |      3 |
| Total                                               |     25 |

### 5.2 Technical Responsibilities

- Initialize Node.js and Express.
- Configure backend TypeScript.
- Establish modular monolith structure.
- Implement shared backend configuration.
- Configure PostgreSQL connection pooling.
- Establish database migration conventions.
- Coordinate relational database schema.
- Implement user and session tables.
- Coordinate development and test databases.
- Implement health and readiness endpoints.
- Implement centralized error handling.
- Implement registration and login.
- Implement logout and current-user endpoint.
- Implement password validation and BCrypt hashing.
- Implement server-side session storage.
- Implement session regeneration and expiration.
- Finalize session identifier storage policy.
- Implement authentication middleware.
- Implement authorization and ownership helpers.
- Implement CSRF protection.
- Implement rate limiting.
- Configure secure session cookies.
- Implement account deletion.
- Invalidate associated account sessions.
- Develop registration and login interfaces.
- Develop account management interfaces.
- Configure CI infrastructure.
- Coordinate deployment configuration.
- Document database backup and recovery procedures.
- Execute security and database tests.
- Prepare relevant documentation and final report sections.

Module-specific database implementation
and tests shall be supported by the
corresponding functional module owners.

### 5.3 Independent Starting Tasks

- Backend application skeleton.
- Health endpoint.
- PostgreSQL connectivity.
- User and session schema.
- Authentication prototypes.
- Password hashing tests.
- Security configuration research.

### 5.4 Primary Deliverables

- Shared backend infrastructure.
- Database infrastructure.
- Authentication module.
- Session management.
- Security middleware.
- Account management.
- Health and readiness endpoints.
- CI and deployment configuration.
- Relevant tests and documentation.

## 6. Work Package C - Türkan Laçin

Contribution: 25%

### 6.1 Workload Distribution

| Responsibility                                       | Points |
| ---------------------------------------------------- | -----: |
| Emission factor research and verification            |      3 |
| Household and monthly context backend                |      3 |
| Consumption CRUD operations                          |      3 |
| Household and consumption interfaces                 |      3 |
| Carbon footprint calculation algorithms              |      3 |
| Historical and hybrid gas comparisons                |      4 |
| Related SQL, reference API and methodology interface |      1 |
| Calculation and module testing                       |      3 |
| Documentation, reviews and final delivery            |      2 |
| Total                                                |     25 |

### 6.2 Technical Responsibilities

- Verify original electricity emission sources.
- Verify original natural gas emission sources.
- Verify water supply emission sources.
- Document emission factor units and limitations.
- Implement household profile management.
- Implement monthly household context management.
- Preserve historical household characteristics.
- Implement electricity consumption CRUD.
- Implement natural gas consumption CRUD.
- Implement water consumption CRUD.
- Implement consumption validation.
- Prevent duplicate and future consumption records.
- Distinguish missing consumption from explicit zero.
- Implement resource-specific emission calculations.
- Implement total monthly emission calculations.
- Implement per-person emission calculations.
- Preserve decimal calculation precision.
- Implement emission factor assignment and versioning.
- Implement consumption completeness detection.
- Implement absolute and percentage changes.
- Implement daily-normalized consumption.
- Implement three-month electricity comparisons.
- Implement three-month water comparisons.
- Implement limited-history comparisons.
- Implement hybrid natural gas comparisons.
- Implement previous-month gas comparisons.
- Implement previous-year same-month comparisons.
- Implement household context comparability.
- Consume validated HDD indicators.
- Implement historical comparison API.
- Implement emission reference APIs.
- Develop household and consumption interfaces.
- Develop comparison detail interfaces.
- Develop calculation methodology interface.
- Prepare relevant SQL migrations and seed data.
- Execute calculation and module tests.
- Prepare relevant documentation and final report sections.

### 6.3 Independent Starting Tasks

- Emission factor source verification.
- Synthetic consumption fixtures.
- Pure emission calculation functions.
- Percentage change functions.
- Historical comparison prototypes.
- Household and consumption data contracts.

These tasks do not require a completed
authentication or weather module.

### 6.4 Primary Deliverables

- Household module.
- Consumption module.
- Calculation module.
- Historical comparison service.
- Comparison API.
- Reference APIs.
- Household and consumption interfaces.
- Verified emission factor seed data.
- Relevant tests and documentation.

## 7. Work Package D - Ümmügülsüm Yumuşak

Contribution: 25%

### 7.1 Workload Distribution

| Responsibility                                        | Points |
| ----------------------------------------------------- | -----: |
| Meteorological and recommendation source verification |      2 |
| Open-Meteo historical and forecast integration        |      3 |
| Weather validation, persistence and caching           |      3 |
| HDD and meteorological algorithms                     |      3 |
| Decision Engine implementation                        |      4 |
| Recommendation Engine implementation                  |      3 |
| Weather and recommendation interfaces                 |      2 |
| Weather, decision and recommendation testing          |      3 |
| Documentation, reviews and final delivery             |      2 |
| Total                                                 |     25 |

### 7.2 Technical Responsibilities

- Research Open-Meteo historical and forecast APIs.
- Verify meteorological variables and units.
- Verify Eurostat HDD methodology.
- Review recommendation sources.
- Configure Erzurum reference location.
- Handle Europe/Istanbul timezone.
- Implement historical weather acquisition.
- Implement current weather acquisition.
- Implement forecast acquisition.
- Implement weather response validation.
- Implement daily weather persistence.
- Implement monthly weather aggregation.
- Implement shared regional weather caching.
- Implement forecast expiration.
- Handle weather API failures and timeouts.
- Implement meteorological coverage verification.
- Implement daily and monthly HDD.
- Implement daily-normalized HDD.
- Implement HDD change classification.
- Implement temperature indicators.
- Implement rainfall and precipitation indicators.
- Implement snowfall and frost indicators.
- Implement hot-day and dry-streak indicators.
- Implement wind and daylight indicators.
- Implement deterministic Decision Engine.
- Implement natural gas decision rules.
- Implement electricity decision rules.
- Implement water decision rules.
- Implement forecast recommendation rules.
- Implement recommendation catalogue.
- Implement eligibility filtering.
- Implement recommendation deduplication.
- Implement recommendation prioritization.
- Implement rule conflict resolution.
- Implement general recommendation fallback.
- Implement explainable assessment results.
- Implement Weather API endpoints.
- Implement Advice API endpoints.
- Develop weather information interfaces.
- Develop recommendation interfaces.
- Prepare relevant weather SQL migrations.
- Execute weather and decision module tests.
- Prepare relevant documentation and final report sections.

### 7.3 Independent Starting Tasks

- Open-Meteo connectivity prototype.
- Erzurum meteorological data acquisition.
- Synthetic weather fixtures.
- Pure HDD calculation functions.
- Meteorological indicator functions.
- Decision rule prototypes.
- Recommendation catalogue design.

Decision rules may use synthetic
consumption comparisons before the
actual consumption module is available.

### 7.4 Primary Deliverables

- Weather module.
- Open-Meteo integration.
- HDD and meteorological algorithms.
- Decision Engine.
- Recommendation Engine.
- Rule configuration.
- Recommendation catalogue.
- Weather and Advice APIs.
- Weather and recommendation interfaces.
- Relevant tests and documentation.

## 8. Database Ownership

| Table                  | Functional Owner |
| ---------------------- | ---------------- |
| users                  | Hümeyra          |
| sessions               | Hümeyra          |
| households             | Türkan           |
| household_months       | Türkan           |
| consumption_records    | Türkan           |
| emission_factors       | Türkan           |
| weather_locations      | Ümmügülsüm       |
| weather_daily          | Ümmügülsüm       |
| weather_monthly        | Ümmügülsüm       |
| weather_forecast_cache | Ümmügülsüm       |
| goals                  | Ayşegül          |

Hümeyra coordinates the complete
relational database schema.

Each functional owner prepares relevant
database requirements, repository queries,
migration contributions and database tests.

## 9. API Ownership

| API Group                      | Endpoint Count | Owner              |
| ------------------------------ | -------------: | ------------------ |
| Health                         |              2 | Hümeyra            |
| Authentication                 |              6 | Hümeyra            |
| Household                      |              4 | Türkan             |
| Consumption                    |              5 | Türkan             |
| Monthly and Historical Reports |              2 | Ayşegül            |
| Historical Comparison          |              1 | Türkan             |
| Savings Report                 |              1 | Ayşegül            |
| Weather                        |              2 | Ümmügülsüm         |
| Advice                         |              2 | Ümmügülsüm         |
| Goals                          |              2 | Ayşegül            |
| Reference                      |              2 | Türkan             |
| Total                          |             29 | Shared Integration |

All endpoints operate within the
single modular monolith backend.

Endpoint count alone does not
determine workload.

## 10. Algorithm Ownership

| Algorithm Range  | Owner      |
| ---------------- | ---------- |
| ALG-01 to ALG-11 | Türkan     |
| ALG-12 to ALG-22 | Ümmügülsüm |
| ALG-23 to ALG-24 | Ayşegül    |
| ALG-25 to ALG-26 | Ümmügülsüm |

Hümeyra provides shared security,
transaction and persistence infrastructure.

The complete decision workflow shall use
existing calculation and goal services
without duplicating authoritative logic.

## 11. Parallel Development Strategy

All work packages shall remain active
throughout the development process.

The project shall use:

- Contract-first development.
- Shared data interfaces.
- Synthetic test fixtures.
- Mock API responses.
- Independently testable business logic.
- Incremental integration.
- Continuous module testing.
- Peer review.

Shared infrastructure shall be integrated early.

Dependent modules may use mocks and fixtures
while their required interfaces are being developed.

No member shall remain idle solely because
another member's module is unfinished.

The team shall identify alternative independent
tasks whenever an integration dependency
temporarily blocks progress.

## 12. Shared Development and Manual GitHub Strategy

The project uses:

- One primary development computer.
- One local development project.
- One shared GitHub repository.
- Four individual GitHub accounts.
- Four parallel work packages.

All members shall actively contribute to their
assigned development tasks.

The primary computer shall be used for
implementation, integration and testing.

Each development milestone shall include
balanced tasks for all four team members.

Members may transfer their completed work
to their own computers and manually upload
their actual contributions to the shared
GitHub repository using their own accounts.

Installing the complete development environment
on every computer is not mandatory for
browser-based GitHub uploads.

The project does not need to be completed
before individual contributions are uploaded.

Each member shall:

- Complete their assigned development tasks.
- Participate in testing their own modules.
- Understand and explain their implementation.
- Upload only their actual contributions.
- Use their own GitHub account.
- Create appropriate feature branches.
- Submit changes for peer review.
- Record individual contribution evidence.

Completed changes shall be integrated regularly.

Remote changes shall be synchronized with
the primary development computer before
dependent development continues.

Saving files locally shall not automatically
publish them to GitHub.

Private environment variables, passwords,
database credentials and generated dependency
directories shall not be uploaded.

Contribution percentages shall be monitored
through actual development effort, completed
tasks, research, tests and peer reviews.

Each member has a planned contribution of 25%.

## 13. Feature Branch Examples

Ayşegül:

- feature/frontend-core
- feature/dashboard
- feature/reports
- feature/goals-savings

Hümeyra:

- feature/backend-core
- feature/database
- feature/authentication
- feature/security

Türkan:

- feature/household
- feature/consumption
- feature/calculation
- feature/comparison

Ümmügülsüm:

- feature/weather
- feature/hdd
- feature/decision-engine
- feature/recommendations

Branches shall be created when the
corresponding tasks begin.

The main branch shall represent
the accepted project baseline.

Completed changes shall be integrated
regularly through reviewed pull requests.

## 14. Testing Responsibilities

| Test Group              | Owner                                  |
| ----------------------- | -------------------------------------- |
| AUTH                    | Hümeyra                                |
| HH                      | Türkan                                 |
| CON                     | Türkan                                 |
| CAL                     | Türkan                                 |
| CMP-T                   | Türkan                                 |
| WX-T                    | Ümmügülsüm                             |
| HDD                     | Ümmügülsüm                             |
| GAS-T, EL-T, WT-T, FC-T | Ümmügülsüm                             |
| DR-T, DR-B, REC         | Ümmügülsüm                             |
| GOAL, SAV               | Ayşegül                                |
| DB                      | Database coordinator and module owners |
| API                     | Corresponding API owners               |
| SEC                     | Hümeyra with all module owners         |
| UI                      | Corresponding frontend owners          |
| Performance             | Ayşegül with backend module owners     |
| E2E                     | All members                            |
| Final Acceptance        | All members                            |

Testing shall continue throughout development.

No planned test shall be reported as passed
without actual execution evidence.

## 15. Peer Review Responsibilities

| Developer  | Primary Reviewer |
| ---------- | ---------------- |
| Ayşegül    | Türkan           |
| Hümeyra    | Ayşegül          |
| Türkan     | Ümmügülsüm       |
| Ümmügülsüm | Hümeyra          |

Additional reviewers shall participate
when a change affects their modules.

Review effort shall be included
in workload tracking.

## 16. Documentation Responsibilities

Each member shall maintain the documentation
related to their assigned modules.

Shared documents shall be reviewed
and maintained by all members.

Documentation includes:

- Requirements.
- Architecture.
- Database design.
- Decision rules.
- API contracts.
- Test plan.
- Test results.
- Weekly progress reports.
- User manual.
- Installation instructions.
- Final report.
- Final presentation.

Initial shared documents shall be attributed
to their actual contributors.

## 17. Instructor Progress Reporting

Each member shall provide regular
individual progress evidence.

Evidence may include:

- Assigned GitHub issues.
- Completed tasks.
- Git commits.
- Pull requests.
- Source verification records.
- Working features.
- Database migrations.
- API test results.
- Unit test results.
- Interface screenshots.
- Code review contributions.
- Integration results.

Weekly reports shall identify:

- Completed tasks.
- Current tasks.
- Remaining tasks.
- Actual effort.
- Estimated remaining effort.
- Test results.
- Dependencies and blockers.
- Related GitHub evidence.

Commit counts alone shall not be
used to measure contribution.

## 18. Workload Monitoring

Each member has an initial allocation
of 25 estimated effort points.

The team shall review:

- Actual work performed.
- Completed deliverables.
- Technical complexity.
- Remaining estimated effort.
- Testing obligations.
- Review and integration effort.

When significant imbalances occur,
unfinished tasks shall be redistributed
and the changes documented.

The planned contribution target
shall remain 25% per member.

Final contribution declarations shall
reflect actual completed work.

## 19. Shared Responsibilities

All members participate in:

- Requirements review.
- Architecture review.
- Project planning.
- GitHub collaboration.
- Module integration.
- Code review.
- Regression testing.
- Risk management.
- Security review.
- Defect resolution.
- Final acceptance testing.
- Documentation review.
- Final report preparation.
- Final presentation.
- Project demonstration.

## 20. Final Contribution Summary

| Team Member        | Planned Points | Contribution |
| ------------------ | -------------: | -----------: |
| Ayşegül Altaş      |             25 |          25% |
| Hümeyra Nur Baran  |             25 |          25% |
| Türkan Laçin       |             25 |          25% |
| Ümmügülsüm Yumuşak |             25 |          25% |
| Total              |            100 |         100% |

All four work packages shall progress
in parallel throughout development.

The responsibility allocation shall be
maintained through regular workload reviews
and documented task adjustments.

This document defines planned responsibilities
and does not claim that implementation or
testing has already been completed.
