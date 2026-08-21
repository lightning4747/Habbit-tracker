# Deployment Specification

## 1. Overview & RPO/RTO Targets

This document defines the deployment model, environment configuration, containerization standards, and disaster recovery specifications for the habit-tracking application.

Cross-references:
* Architecture: [ARCHITECTURE.md](ARCHITECTURE.md)
* Tech Stack: [Tech-stack.md](Tech-stack.md)
* Non-Functional Requirements: [NON_FUNCTIONAL_REQUIREMENTS.md](Requirements/NON_FUNCTIONAL_REQUIREMENTS.md#7-backup-and-disaster-recovery)

### Disaster Recovery Targets (from NFR)
* **Recovery Point Objective (RPO)**: **24 hours**. In the event of a catastrophic failure, maximum committed data loss must not exceed 24 hours.
* **Recovery Time Objective (RTO)**: **4 hours**. Full system and database restoration must complete within 4 hours.

---

## 2. Environments & Topology

| Environment | Purpose | Infrastructure | Host OS / Runtime |
| :--- | :--- | :--- | :--- |
| **Local** | Development & testing | Docker Compose (`docker-compose.yml`) | Node.js LTS, local PostgreSQL |
| **Staging** | Pre-production validation | Single Docker instance / Cloud free-tier | Linux Alpine container |
| **Production** | Production user traffic | Nginx reverse proxy + NestJS API container + PostgreSQL | Linux Alpine container |

---

## 3. Containerization & Runtime Specifications

1. **Base Image**: Production container images MUST use `node:lts-alpine` as specified in [NON_FUNCTIONAL_REQUIREMENTS.md](Requirements/NON_FUNCTIONAL_REQUIREMENTS.md#11-compatibility).
2. **Reverse Proxy (Nginx)**: Serves React static SPA assets, terminates SSL/TLS, and proxies `/api/*` requests to the NestJS backend container on port 3000.
3. **Database Migration Process**: Schema migrations run before container startup via `drizzle-kit migrate`.

---

## 4. Environment Variables & Secrets Management

Production secrets (`DATABASE_URL`, `JWT_SECRET`) MUST be supplied at runtime by the environment. Storing secrets in source control or `.env` files committed to Git is strictly prohibited.

| Variable | Description | Required Environment |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` / `development` | All |
| `PORT` | API application port (default `3000`) | Backend |
| `DATABASE_URL` | PostgreSQL connection string | Backend |
| `JWT_SECRET` | Secret key for 15-min Access JWT signing | Backend |

---

## 5. Rollback & Deployment Checklist

### Rollback Process
1. **Application Rollback**: Revert Nginx / Docker image tags to the previous stable release commit hash.
2. **Database Rollback**: Execute backward migration scripts via Drizzle Kit or restore from the latest database backup.

### Production Deployment Checklist
- [ ] Production secrets injected via environment variables.
- [ ] Database migrations executed successfully (`drizzle-kit migrate`).
- [ ] Nginx configured with HTTPS/TLS certificate and `SameSite=Strict` header proxying.
- [ ] Automated health check endpoint `GET /api/health` returning `200 OK`.
- [ ] Automated database backup schedule verified active.
