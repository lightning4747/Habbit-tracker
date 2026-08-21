# ADR-002: NestJS Modular Backend Architecture

## Status
Accepted

## Context
The backend REST API server must provide a maintainable, modular structure supporting dependency injection, request validation, authentication guards, background scheduling, and clear separation between controllers, services, and repositories.

## Decision
Adopt NestJS (with Express adapter) using modular domain decomposition (`Auth`, `Habit`, `Goal`, `Tracking`, `Analytics`, `Shared`).

## Consequences
* **Positives**: Standardized application structure, built-in dependency injection framework, native support for background schedulers (`@nestjs/schedule`), Guards, Pipes, and Swagger OpenAPI generation.
* **Trade-offs**: Slightly higher framework abstraction compared to bare Express; requires adhering to NestJS module syntax conventions.
