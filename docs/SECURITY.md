# Security Specification & Guidelines

## 1. Security Principles

This document specifies the security rules, threat mitigations, and compliance checklists for the habit-tracking application.

Cross-references:
* Architecture: [ARCHITECTURE.md](ARCHITECTURE.md)
* Tech Stack: [Tech-stack.md](Tech-stack.md)
* Database Design: [DB-DESIGN.md](DB-DESIGN.md)
* API Specification: [API_SPECIFICATION.md](API_SPECIFICATION.md)
* Authentication & Authorization: [AUTHENTICATION_AND_AUTHORIZATION.md](AUTHENTICATION_AND_AUTHORIZATION.md)
* Non-Functional Requirements: [NON_FUNCTIONAL_REQUIREMENTS.md](Requirements/NON_FUNCTIONAL_REQUIREMENTS.md#1-security)

### Core Principles
1. **Defense in Depth**: Security controls must be applied at multiple layers (Nginx gateway, NestJS guards/pipes, Drizzle ORM queries, PostgreSQL foreign keys).
2. **Least Privilege**: Application database connections and process permissions must use minimum necessary privileges.
3. **Secure-by-Default**: Routes are protected by default (`JwtAuthGuard`); public endpoints require explicit `@Public()` opt-in.
4. **Server-Side Trust Boundary**: Never trust client assertions or client-supplied `userId` fields. All authorization decisions occur server-side.
5. **Strict Tenant Isolation**: User data is strictly isolated; querying across user boundaries is prevented at the repository layer.

---

## 2. Threat Model & Mitigations

| Threat | Risk Level | Required Mitigation |
| :--- | :---: | :--- |
| **IDOR & Cross-User Data Leakage** | High | Every repository query MUST enforce `WHERE user_id = $userId`. Unauthorized resource requests MUST return `404 Not Found`. |
| **SQL Injection** | High | Database access MUST use Drizzle ORM parameterized queries. Raw string interpolation in SQL is strictly forbidden. |
| **Cross-Site Scripting (XSS)** | Medium | React handles DOM escaping automatically. Avoid `dangerouslySetInnerHTML`. Set `Content-Security-Policy` headers in Nginx. |
| **Cross-Site Request Forgery (CSRF)** | Medium | Refresh token cookies MUST use `SameSite=Strict; Secure; HttpOnly`. Data mutation API requests use `Authorization: Bearer` headers. |
| **Credential & Password Brute-Force** | High | Passwords MUST be hashed with **Argon2id**. Authentication endpoints (`/api/auth/*`) MUST be rate-limited. |
| **JWT / Refresh-Token Theft & Replay** | High | Access JWTs expire in 15 minutes. Refresh tokens expire in 30 days, are stored in `HttpOnly` cookies, rotated on use, and hashed server-side. |
| **Sensitive Data Leakage** | High | `password_hash` and `refresh_token_hash` MUST be sanitized from DTOs and Pino logs. Production errors MUST NOT expose stack traces. |
| **API Abuse & Oversized Payload Attacks** | Medium | Body payloads MUST be capped at 100KB via NestJS middleware. Request parameters MUST be validated via Zod schemas. |
| **Supply Chain & Vulnerable Dependencies** | Medium | Lock file (`pnpm-lock.yaml`) MUST be committed. Run `pnpm audit` in CI pipelines. |

---

## 3. Authentication & Authorization Rules

Refer to [AUTHENTICATION_AND_AUTHORIZATION.md](AUTHENTICATION_AND_AUTHORIZATION.md) for complete token strategy details.

* **MUST**: Never trust client-supplied `userId` body/query values.
* **MUST**: Scrape user identity strictly from `req.user.userId` attached by `JwtAuthGuard`.
* **MUST**: Automatically sanitize `password_hash` and `refresh_token_hash` from user entities before returning responses.
* **MUST**: Access JWTs MUST expire in 15 minutes; Refresh Tokens MUST expire in 30 days and rotate on use.

---

## 4. API & Transport Security

1. **DTO Validation**: All request payloads MUST be validated at the edge using Zod pipes (`ZodValidationPipe`). Unexpected payload properties MUST be stripped.
2. **CORS Policy**: CORS MUST restrict allowed origins to trusted frontend domains (`CorsOptions.origin`).
3. **Rate Limiting**: Authentication endpoints (`/api/auth/login`, `/api/auth/register`, `/api/auth/refresh`) MUST use NestJS Rate Limiter (`@nestjs/throttler`) capped at 10 requests per minute per IP.
4. **HTTPS in Production**: Nginx MUST enforce TLS 1.3/1.2 and redirect HTTP traffic to HTTPS as required by [NON_FUNCTIONAL_REQUIREMENTS.md](Requirements/NON_FUNCTIONAL_REQUIREMENTS.md#1-security).

---

## 5. Database & Secrets Security

1. **Query Security**: All database interactions MUST run through Drizzle ORM using parameterized SQL as specified in [DB-DESIGN.md](DB-DESIGN.md).
2. **Secrets Management**: Secrets (`JWT_SECRET`, `DATABASE_URL`) MUST be injected via environment variables (`.env`). `.env` files MUST NEVER be committed to source control.
3. **Secret Rotation**: Production deployment MUST support rotating `JWT_SECRET` and database credentials without database schema modifications.

---

## 6. Frontend & Web Security

1. **Token Handling**: Access JWTs MUST be kept in application memory; Refresh Tokens MUST reside exclusively in `HttpOnly; Secure; SameSite=Strict` cookies.
2. **Environment Variable Exposure**: Frontend build scripts MUST NOT embed server-side secrets (e.g. `DATABASE_URL`, `JWT_SECRET`) into client bundles.

---

## 7. Logging & Observability Audit Rules

### NEVER Log:
* Passwords or plaintext credentials
* Access JWTs or Refresh Tokens
* `password_hash` or `refresh_token_hash` values
* Database connection URIs containing credentials

### Security Events MUST be Logged:
* Failed login attempts (IP address, email, timestamp)
* Refresh token hash mismatch / reuse attempts (triggering session revocation)
* Unauthorized resource access attempts (`404 NOT_FOUND` on user boundary mismatch)

---

## 8. OWASP Top 10 Mapping

| OWASP Category | Application Defense Mechanism |
| :--- | :--- |
| **A01: Broken Access Control** | Server-side `JwtAuthGuard`, explicit parameter propagation of `userId`, and `WHERE user_id = $userId` repository filters. |
| **A02: Cryptographic Failures** | Argon2id password hashing, TLS encryption in transit, `HS256` JWT signing, and hashed refresh tokens. |
| **A03: Injection** | Parameterized queries enforced via Drizzle ORM; Zod payload sanitization. |
| **A04: Insecure Design** | Stateless REST architecture, isolated bounded contexts, and automatic occurrence expiry state machine. |
| **A05: Security Misconfiguration** | Security headers in Nginx, disabled stack traces in production error filters, `SameSite=Strict` cookies. |
| **A07: Identification and Authentication Failures** | Dual-token rotation model, rate-limited auth routes, and 15-minute access token lifespan. |

---

## 9. Developer Security Checklist

Developers MUST verify this checklist before submitting pull requests for any new API endpoint or module:

- [ ] Route is protected by `JwtAuthGuard` (or explicitly annotated `@Public()` if public).
- [ ] Controller extracts `userId` from `req.user.userId` and passes it as a parameter to the service layer.
- [ ] No client-supplied `userId` in request body or query params is trusted.
- [ ] Zod schema validates all request body and query inputs.
- [ ] Repository queries filter records by `user_id = $userId`.
- [ ] Sensitive fields (`password_hash`, `refresh_token_hash`) are omitted from response DTOs and Pino log messages.
- [ ] Endpoint returns `404 Not Found` when a resource ID does not belong to the requesting user.
