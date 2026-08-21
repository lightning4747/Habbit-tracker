# Observability & Monitoring Specification

## 1. Overview & Objectives

This document defines structured logging standards, health check endpoints, metrics collection, and alerting conditions.

Cross-references:
* Tech Stack: [Tech-stack.md](Tech-stack.md#2-core-stack)
* Security Specification: [SECURITY.md](SECURITY.md#7-logging--monitoring-audit-rules)
* Non-Functional Requirements: [NON_FUNCTIONAL_REQUIREMENTS.md](Requirements/NON_FUNCTIONAL_REQUIREMENTS.md#10-observability-and-monitoring)

---

## 2. Structured Logging & Redaction

### 2.1 JSON Format & Log Levels
Application logs MUST be emitted in structured JSON format using Pino logger.

* `error`: System exceptions, database connection failures, unhandled runtime errors.
* `warn`: Rate limit hits, token refresh failures, resource not found warnings.
* `info`: Application startup, background scheduler completions, health check events.
* `debug`: Verbose application service execution (disabled in production).

### 2.2 Mandatory Logging Redaction Rules
Per [SECURITY.md](SECURITY.md#7-logging--monitoring-audit-rules), the logger MUST automatically redact:
* Passwords and plaintext credentials
* JWT access tokens and refresh token cookies
* `password_hash` and `refresh_token_hash` values

---

## 3. Health & Readiness Endpoints

### `GET /api/health`
* **Purpose**: Basic application liveness probe.
* **Success Response**: `200 OK` (`{ "status": "ok" }`).

### `GET /api/health/readiness`
* **Purpose**: Verifies PostgreSQL database connectivity before receiving traffic.
* **Success Response**: `200 OK` (`{ "status": "ready", "database": "connected" }`).

---

## 4. Metrics & Alerting Conditions

### 4.1 RED Metrics Collection
Prometheus scrapes HTTP RED metrics exposed by NestJS interceptors:
* **Rate**: Request throughput per minute (`http_requests_total`).
* **Errors**: HTTP 5xx error rate (`http_requests_errors_total`).
* **Duration**: Request latency histogram (`http_request_duration_seconds`).

### 4.2 Production Alert Conditions
1. **High Error Rate**: HTTP 5xx errors exceed 5% of total traffic over a 5-minute window.
2. **Database Disconnection**: Failed database connectivity checks for > 1 minute.
3. **Security Alert**: Repeated token refresh failure spikes (> 20 in 1 minute) indicating possible token reuse attempts.
