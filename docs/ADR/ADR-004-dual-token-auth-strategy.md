# ADR-004: Dual-Token JWT Access and Refresh Cookie Strategy

## Status
Accepted

## Context
The application requires secure, stateless authentication for API requests while avoiding frequent user logouts or storing long-lived bearer tokens insecurely in browser `localStorage`.

## Decision
Implement a dual-token authentication model: a 15-minute Access JWT passed in the HTTP `Authorization: Bearer` header, paired with a 30-day Refresh Token stored in a `Secure; HttpOnly; SameSite=Strict` cookie whose cryptographic hash is persisted in the database and rotated on each refresh.

## Consequences
* **Positives**: Prevents XSS-based refresh token theft via `HttpOnly` cookies, eliminates server-side access token blacklisting overhead due to the 15-minute lifespan, enables session revocation by deleting refresh token hashes.
* **Trade-offs**: Requires CSRF mitigation via `SameSite=Strict` and custom headers, and necessitates managing cookie response headers across CORS origins.
