# ADR-001: PostgreSQL with Drizzle ORM

## Status
Accepted

## Context
The application requires an ACID-compliant relational database to store habits, schedules, user accounts, and historical completion records. The data access layer must provide strong end-to-end TypeScript safety and lightweight, deterministic SQL query execution without performance overhead.

## Decision
Use PostgreSQL as the relational database engine and Drizzle ORM as the SQL query builder and schema migration tool.

## Consequences
* **Positives**: Complete TypeScript type safety from database schema to API response, explicit control over SQL queries, zero heavy runtime ORM abstraction overhead, lightweight container footprint.
* **Trade-offs**: SQL queries must be explicitly written or composed using Drizzle's query builder rather than relying on full active-record magic. Cross-table migrations must be managed deliberately via Drizzle Kit.
