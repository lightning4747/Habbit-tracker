# ADR-006: Occurrence-Based Habit Tracking Model

## Status
Accepted

## Context
Habit tracking applications often suffer from inaccurate analytics or retroactive score corruption when users change habit schedules or modify historical entries. Storing a simple mutable integer counter (e.g. `streak_count = 15`) fails to preserve historical truth.

## Decision
Represent habit execution as explicit, immutable historical `Occurrence` entity records with lifecycle states (`pending`, `completed`, `skipped`), and calculate all streaks, consistency statistics, and contribution heatmaps dynamically from occurrence history.

## Consequences
* **Positives**: Fully preserves historical truth when habit schedules are modified, guarantees transparent analytics including skipped days, allows accurate completion undo operations within valid period boundaries.
* **Trade-offs**: Requires creating and querying occurrence records over time rather than updating a single counter column in SQL.
