# ADR-005: Layered Architecture and Dependency Inversion

## Status
Accepted

## Context
To maintain long-term testability and prevent tight coupling between business logic and transport or ORM frameworks, the system must enforce clear boundaries between API controllers, application services, domain entities, and data access repositories.

## Decision
Adopt a layered architecture following Clean Architecture and dependency-inversion principles (`Controller -> Application Service -> Domain Model -> Repository Interface <- Repository Implementation`).

## Consequences
* **Positives**: Domain entities (`Habit`, `Occurrence`) can be tested in pure isolation without database dependencies; swapping or upgrading ORM/infrastructure requires no changes to core business rules.
* **Trade-offs**: Requires defining interface contracts and DTO mappings across layers instead of passing database records directly to API controllers.
