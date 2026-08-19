# Non-Functional Requirements

## 1. Security

The application shall follow production-grade security practices appropriate for a user-facing web application.

* The application shall protect against common web vulnerabilities, including SQL injection, Cross-Site Scripting (XSS), Cross-Site Request Forgery (CSRF), Broken Access Control, Insecure Direct Object References (IDOR), command injection, path traversal, and unsafe file handling where applicable.
* All untrusted input shall be validated and sanitized.
* Database access shall use parameterized queries or an ORM/query builder that prevents SQL injection.
* Passwords shall never be stored in plaintext and shall use an industry-standard password hashing algorithm.
* Authentication and session management shall use secure mechanisms, including appropriate expiration and invalidation.
* Rate limiting shall be implemented for authentication endpoints and other abuse-prone operations.
* Appropriate security headers shall be configured, including Content Security Policy (CSP), MIME-sniffing protection, and other applicable security headers.
* Secrets, credentials, API keys, and private configuration shall never be committed to source control.
* Production error responses shall not expose stack traces, database details, credentials, or other sensitive implementation information.
* HTTPS/TLS shall be used in production.
* Dependencies and production container images shall be regularly checked for known vulnerabilities.
* Security-sensitive functionality shall have appropriate automated tests.

## 2. Access Control and Isolation

* Authorization shall always be enforced on the server side.
* Users shall only be able to access resources for which they are authorized.
* User-owned habits, goals, completions, history, and related data shall be isolated from other users.
* Database-level authorization, such as Supabase Row Level Security (RLS), shall be used where appropriate.
* Privileged operations shall have explicit authorization checks.
* Client-side authorization checks shall not be considered a security boundary.
* Authorization boundaries shall be covered by automated tests.

## 3. Data Protection and Privacy

* User data shall be protected during transmission using HTTPS/TLS.
* Sensitive data shall be protected at rest using the security mechanisms provided by the selected infrastructure.
* The application shall collect and retain only data required for its functionality.
* User data shall not be exposed through logs, error messages, analytics, or debugging output.
* Database credentials and other sensitive configuration shall be securely managed.
* Access to stored data shall follow the application's authorization rules.
* Backups containing user data shall receive the same security considerations as the primary database.
* Data shall not be intentionally exposed to other users or unauthorized application components.

## 4. Capacity

* The initial system shall support at least **10 concurrent users** under normal operating conditions.
* Initial deployment may use suitable free-tier infrastructure from providers such as Supabase, AWS, or Google Cloud.
* The initial release shall not require paid infrastructure.
* The application shall avoid unnecessary always-running services.
* Infrastructure limits imposed by free-tier providers shall be documented where they can affect application behavior.
* Capacity requirements may be revised as actual usage increases.

## 5. Performance

* The application shall provide a reasonably fast user experience under expected workloads.
* Normal API requests shall not contain unnecessary processing or blocking operations.
* The frontend shall avoid unnecessary network requests and excessive client-side computation.
* Database queries shall be reasonably efficient and shall avoid unnecessary queries or repeated database access.
* The application shall avoid unnecessarily large assets and excessive data transfer.
* Performance optimization shall be evidence-driven and shall not introduce unnecessary complexity.
* The application shall not use unnecessary prefetching or background processing solely for perceived performance improvements.
* **k6** shall be used for server-side load and performance testing where appropriate.

## 6. Availability and Reliability

* High availability shall not be a primary requirement for the initial release due to the expected low number of users.
* The application shall nevertheless fail predictably when individual operations or non-critical services fail.
* Critical database operations shall preserve data integrity.
* Application failures shall not silently result in loss or corruption of user data.
* Meaningful error handling shall be provided for expected failures.
* External service failures shall be handled gracefully where practical.
* The system shall prioritize data integrity over availability when the two conflict.

## 7. Backup and Disaster Recovery

* Database backup shall be mandatory.
* The system shall have a **Recovery Point Objective (RPO) of 24 hours**.

  * Following a catastrophic database failure, no more than approximately 24 hours of committed user data should normally be lost.
* The system shall have a **Recovery Time Objective (RTO) of 4 hours**.

  * The application and database should be capable of being restored within four hours following a qualifying catastrophic failure.
* Backup facilities provided by the selected infrastructure provider shall be preferred over introducing additional paid backup infrastructure.
* Backup restoration shall be tested periodically to verify that backups are usable.
* Backup and recovery procedures shall be documented.
* Recovery procedures shall not depend on undocumented manual steps.

## 8. Maintainability and Code Quality

* The codebase shall use a clear and modular architecture with appropriate separation of concerns.
* Consistent naming, formatting, and coding conventions shall be maintained.
* Automated formatting shall be used.
* Automated linting shall be used.
* Static type checking shall be used where supported by the selected programming language.
* Important application functionality shall be covered by automated tests.
* Unit tests shall be used for isolated business logic.
* Integration/API tests shall be used for important interactions between application components.
* Git commits should be small, meaningful, and traceable.
* The repository shall contain documentation for:

  * Development setup
  * Application configuration
  * Deployment
  * Database setup
  * Database migrations
  * Testing
  * Backup and recovery
* Database schema changes shall be managed through version-controlled migrations.
* Dead code, unnecessary abstractions, duplicated logic, and unused dependencies shall be removed.
* **SonarQube** shall be used for Static Code Quality Analysis.
* Code-quality checks should be integrated into the development/CI workflow.
* Significant changes shall not be considered production-ready if applicable quality checks fail.

## 9. Dependency Security

* Third-party dependencies shall be kept reasonably up to date.
* Dependency vulnerability scanning shall be enabled.
* Critical and high-severity vulnerabilities affecting production dependencies shall be investigated and remediated.
* Unnecessary dependencies shall not be introduced.
* Dependency versions shall be reproducible using lockfiles or an equivalent mechanism.
* **GitHub Advanced Security** shall be used where available and appropriate.
* Security and dependency alerts shall be reviewed periodically.
* Production dependencies shall be distinguished from development-only dependencies where supported.

## 10. Observability and Monitoring

* The production application shall provide sufficient structured logging to diagnose failures and important operational events.
* Logs shall not expose passwords, authentication tokens, secrets, or unnecessary user information.
* Important application and infrastructure metrics should be collected.
* A production-grade monitoring solution shall be used.
* The **Grafana ecosystem** shall be preferred for monitoring and visualization.
* Monitoring should cover, where applicable:

  * Application errors
  * API request behavior
  * Resource utilization
  * Database health
  * Container health
  * Server performance
* Monitoring shall focus on actionable information and avoid excessive alert noise.
* Monitoring infrastructure shall remain lightweight enough for the initial free-tier-oriented deployment.

## 11. Compatibility

* The application shall function on commonly used modern web browsers.
* The application shall be usable across supported desktop and mobile operating systems.
* Browser compatibility shall not depend on a particular operating system beyond the capabilities of the supported browser.
* The application shall use standards-compliant web technologies wherever practical.
* The production Docker image shall use **Alpine Linux** where compatible with the selected runtime and dependencies.
* Alpine Linux shall be considered a production container choice and shall not impose a requirement that the local development environment also use Alpine.
* Browser-specific functionality shall have appropriate fallbacks where practical.

## 12. Scalability

* The initial release shall not require a distributed-system architecture.
* The application shall use a simple architecture appropriate for the expected workload.
* Microservices shall not be introduced without a demonstrated technical requirement.
* Unnecessary distributed infrastructure shall be avoided.
* Application components shall maintain reasonable separation of concerns so that future scaling remains possible.
* The architecture should allow migration to larger infrastructure if the application's usage increases.
* Scalability shall not be achieved at the expense of unnecessary complexity during the initial release.

## 13. Environmental and Resource Efficiency

* Production Docker images shall use lightweight base images, with Alpine Linux preferred where technically appropriate.
* Unnecessary background processes shall be avoided.
* Unnecessary always-running services shall be avoided.
* Infrastructure resources shall be selected according to actual workload.
* The application shall avoid unnecessary:

  * CPU consumption
  * Memory usage
  * Network traffic
  * Storage consumption
  * Database operations
* The initial deployment shall prioritize efficient use of free-tier infrastructure.
* Lightweight containers shall be preferred without compromising security or maintainability.

## 14. Quality Assurance

* Core functionality shall have appropriate automated test coverage.
* Security-sensitive functionality shall receive additional testing.
* Important API behavior and business rules shall have integration coverage where appropriate.
* k6 shall be used for server/load testing when evaluating concurrent workloads.
* Static code analysis shall be performed using SonarQube.
* Dependency and security analysis shall be performed using appropriate tooling, including GitHub Advanced Security where available.
* Formatting, linting, type checking, and tests shall be integrated into the development or CI workflow.
* A feature shall not be considered production-ready solely because it works manually; relevant automated quality checks shall also pass.

## 15. NFR Summary

| Category                 | Requirement                     | Initial Target             |
| ------------------------ | ------------------------------- | -------------------------- |
| Security                 | Production-grade security       | Required                   |
| Access Control           | User-level data isolation       | Required                   |
| Data Protection          | Secure user data                | Required                   |
| Capacity                 | Concurrent users                | ≥ 10                       |
| Availability             | High availability               | Not a primary requirement  |
| Performance              | Reasonably fast application     | No unnecessary bottlenecks |
| RPO                      | Maximum acceptable data loss    | 24 hours                   |
| RTO                      | Maximum restoration time        | 4 hours                    |
| Backup                   | Database backup and restoration | Mandatory                  |
| Maintainability          | Clean, modular, documented code | Required                   |
| Testing                  | Automated quality assurance     | Required                   |
| Static Analysis          | SonarQube                       | Required                   |
| Dependency Security      | Vulnerability scanning          | Required                   |
| Repository Security      | GitHub Advanced Security        | Required where available   |
| Monitoring               | Production-grade observability  | Grafana ecosystem          |
| Load Testing             | Server/load testing             | k6                         |
| Compatibility            | Modern browsers and major OSes  | Required                   |
| Production Container     | Lightweight container image     | Alpine Linux               |
| Scalability              | Architecture                    | Non-distributed initially  |
| Infrastructure           | Initial deployment cost         | Free-tier oriented         |
| Environmental Efficiency | Resource usage                  | Lightweight and efficient  |
