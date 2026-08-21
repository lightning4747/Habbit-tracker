# Authentication and Authorization Specification

## 1. Overview & Principles

This document defines the authentication model, dual-token strategy, credential security, identity propagation, and authorization rules for the habit-tracking application backend.

Cross-references:
* Architecture: [ARCHITECTURE.md](ARCHITECTURE.md)
* API Specification: [API_SPECIFICATION.md](API_SPECIFICATION.md)
* Database Design: [DB-DESIGN.md](DB-DESIGN.md)
* Functional Requirements: [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#17-authentication)
* Non-Functional Requirements: [NON_FUNCTIONAL_REQUIREMENTS.md](Requirements/NON_FUNCTIONAL_REQUIREMENTS.md#1-security)

---

## 2. Authentication Model & Dual-Token Strategy

### 2.1 Token Pair Structure

1. **Access JWT**:
   * **Lifetime**: 15 minutes.
   * **Transport**: Passed in HTTP `Authorization: Bearer <access_token>` header.
   * **Payload**: Includes authenticated user UUID (`sub: userId`), email (`email`), issued-at (`iat`), and expiration (`exp`).
   * **Signature**: HMAC SHA-256 (`HS256`) signed with `JWT_SECRET`.
   * **Blacklisting**: Access tokens are not blacklisted server-side; their short 15-minute lifetime eliminates the need for expensive token revocation storage.

2. **Refresh Token**:
   * **Lifetime**: 30 days.
   * **Transport**: Stored in a `Secure`, `HttpOnly`, `SameSite=Strict` cookie (`refreshToken`).
   * **Server Persistence**: Server stores only a cryptographic hash (`refresh_token_hash`) of active refresh tokens in the `user_sessions` table (defined in [DB-DESIGN.md](DB-DESIGN.md#31-users-table)).
   * **Token Rotation**: Every successful call to `POST /api/auth/refresh` invalidates the old refresh token hash, issues a new refresh token cookie, and updates the hash in `user_sessions`.

### 2.2 Token Lifecycle & Flows

* **Login / Register**: `POST /api/auth/login` and `POST /api/auth/register` return the 15-minute Access JWT in the response JSON payload and set the 30-day Refresh Token in an `HttpOnly` cookie.
* **Token Refresh**: `POST /api/auth/refresh` reads the `refreshToken` cookie, verifies its hash against `user_sessions`, generates a new Access JWT, rotates the refresh token, and sets the updated cookie.
* **Logout**: `POST /api/auth/logout` deletes the refresh session row from `user_sessions` for the current device/session and clears the `refreshToken` cookie (`Set-Cookie: refreshToken=; Max-Age=0`).

### 2.3 Cookie & Web Security

* **Cookie Flags**: `HttpOnly; Secure; SameSite=Strict; Path=/api/auth`.
* **CSRF Protection**: Mitigated primarily by `SameSite=Strict` cookies and using explicit custom `Authorization: Bearer <token>` headers for data-mutating REST API calls.

---

## 3. Credential Security & Password Hashing

1. **Password Hashing**: Passwords MUST be hashed using **Argon2id** (`argon2id` variant with minimum parameters: memory 64MB, time cost 3, parallelism 4). Plaintext passwords MUST NEVER be logged, cached, or stored.
2. **Credential Validation**: Verification uses constant-time timing-safe Argon2id verification functions to protect against side-channel timing attacks.
3. **Sensitive Field Redaction**: User entities, DTOs, and Pino logger output MUST automatically sanitize `password_hash` and `refresh_token_hash` from responses and logs per [NON_FUNCTIONAL_REQUIREMENTS.md](Requirements/NON_FUNCTIONAL_REQUIREMENTS.md#3-data-protection-and-privacy).

---

## 4. NestJS Auth Integration & Identity Propagation

```mermaid
sequenceDiagram
    autonumber
    actor Client as React SPA
    participant Guard as JwtAuthGuard
    participant Strategy as JwtStrategy
    participant Controller as NestJS Controller
    participant Service as Application Service
    participant Repo as Repository (Drizzle)

    Client->>Guard: Request + Header (Authorization: Bearer JWT)
    Guard->>Strategy: Validate 15-min Access JWT
    Strategy-->>Guard: Decoded Payload (userId)
    Guard->>Controller: Attach req.user = { userId }
    Controller->>Service: executeUseCase(req.user.userId, payload)
    Service->>Repo: findByUser(userId, ...)
    Repo-->>Service: User Scoped Data
    Service-->>Client: HTTP Response
```

### 4.1 NestJS Authentication Guard (`JwtAuthGuard`)
* Private routes apply `@UseGuards(JwtAuthGuard)`. Public routes (`/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`) use `@Public()`.
* The guard validates the 15-minute Access JWT and attaches `{ userId: string, email: string }` to `req.user`.

### 4.2 Application Identity Propagation
* **Controller to Service**: Controllers unpack `req.user.userId` and pass `userId: string` explicitly to Application Services.
* **Service to Repository**: Application Services pass `userId` to repository queries (`HabitRepository.findByUser(userId)`). Controllers and services NEVER allow client request body overrides for `userId`.

---

## 5. Authorization & Resource Ownership Rules

### 5.1 IDOR Prevention & User Isolation
* **Server-Side Authorization**: Client claims are ignored for resource ownership decisions as mandated by [NON_FUNCTIONAL_REQUIREMENTS.md](Requirements/NON_FUNCTIONAL_REQUIREMENTS.md#2-access-control-and-isolation).
* **Cross-User Access**: Attempting to access, modify, or delete a resource (`Habit`, `Goal`, `Occurrence`) owned by another user yields `404 Not Found` to prevent IDOR vulnerabilities and resource enumeration.

### 5.2 Repository Isolation Rules
* All database queries generated by repository implementations MUST filter by `WHERE user_id = $userId` as specified in [DB-DESIGN.md](DB-DESIGN.md#4-user-isolation--security-constraints).

---

## 6. Auth Module Responsibilities

| Module | Responsibilities |
| :--- | :--- |
| **Auth Module** | Registration, credential validation via Argon2id, Access JWT generation, Refresh Token cookie management, token rotation, and `user_sessions` persistence. |
| **Domain Modules (`Habit`, `Goal`, `Tracking`)** | Consume `userId` passed from controllers and enforce `user_id` repository filters. Do not manage session tokens. |
| **Shared / Infra Module** | Houses `JwtAuthGuard`, `@CurrentUser()` decorator, `@Public()` decorator, and global error filters. |
