# Database Design Specification

## 1. Overview & Principles

This document defines the relational database schema, data integrity constraints, index architecture, and transaction boundaries for the habit-tracking application.

The persistence layer uses PostgreSQL with Drizzle ORM to enforce strict type safety and schema migrations. For architectural layering and isolation details, refer to [ARCHITECTURE.md](ARCHITECTURE.md). For technology stack specifications, refer to [Tech-stack.md](Tech-stack.md).

### 1.1 Relational vs. Domain Separation

| Domain Layer Concept | Relational Database Representation |
| :--- | :--- |
| **User Identity** | `users` table with UUID primary key. |
| **Habit Aggregate** | `habits` table storing name, description, active status, and schedule definition (JSONB / structured columns). |
| **Goal Aggregate** | `goals` table storing name, target details, and optional color. |
| **Habit-Goal Relationship** | `habits.goal_id` foreign key referencing `goals.id`. |
| **Occurrence Aggregate** | `occurrences` table representing expected habit execution instances with lifecycle state enum (`pending`, `completed`, `skipped`). |
| **Completion Log / Audit** | `occurrence_logs` audit log recording historical transitions (`completed`, `skipped`, `undone`). |

---

## 2. Entity-Relationship Model

```mermaid
erDiagram
    users ||--o{ goals : "owns"
    users ||--o{ habits : "owns"
    users ||--o{ occurrences : "owns"
    goals o|--o{ habits : "groups"
    habits ||--o{ occurrences : "generates"
    occurrences ||--o{ occurrence_logs : "tracks history"

    users {
        uuid id PK
        varchar email UK
        varchar password_hash
        timestamp created_at
        timestamp updated_at
    }

    goals {
        uuid id PK
        uuid user_id FK
        varchar name
        text description
        varchar color
        timestamp created_at
        timestamp updated_at
    }

    habits {
        uuid id PK
        uuid user_id FK
        uuid goal_id FK
        varchar name
        text description
        varchar schedule_type
        jsonb schedule_config
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    occurrences {
        uuid id PK
        uuid user_id FK
        uuid habit_id FK
        varchar state
        date target_date
        date period_start
        date period_end
        timestamp completed_at
        timestamp skipped_at
        timestamp created_at
        timestamp updated_at
    }

    occurrence_logs {
        uuid id PK
        uuid occurrence_id FK
        uuid user_id FK
        varchar previous_state
        varchar new_state
        varchar trigger_source
        timestamp transitioned_at
    }
```

---

## 3. Relational Schema & Table Definitions

### 3.1 `users` Table

Stores authenticated user identity data. Enforces user isolation boundaries as specified in [NON_FUNCTIONAL_REQUIREMENTS.md](Requirements/NON_FUNCTIONAL_REQUIREMENTS.md#2-access-control-and-isolation).

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 3.2 `user_sessions` Table

Stores hashed refresh tokens for active authentication sessions as defined in [AUTHENTICATION_AND_AUTHORIZATION.md](AUTHENTICATION_AND_AUTHORIZATION.md#2-authentication-model--dual-token-strategy).

```sql
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    refresh_token_hash VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_sessions_user ON user_sessions(user_id);
```

### 3.2 `goals` Table

Stores goal definitions grouping habits without enforcing filesystem structure as specified in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#33-goal).

```sql
CREATE TABLE goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    description TEXT,
    color VARCHAR(30),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_goals_user_id ON goals(user_id);
```

### 3.3 `habits` Table

Stores habit definitions, recurring schedules, and active status as required by [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#32-habit).

```sql
CREATE TYPE schedule_type_enum AS ENUM ('daily', 'weekly');

CREATE TABLE habits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    goal_id UUID REFERENCES goals(id) ON DELETE SET NULL,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    schedule_type schedule_type_enum NOT NULL,
    schedule_config JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_habits_user_active ON habits(user_id, is_active);
CREATE INDEX idx_habits_goal ON habits(goal_id) WHERE goal_id IS NOT NULL;
```

### 3.4 `occurrences` Table

Represents individual habit execution opportunities and encapsulates lifecycle state (`pending`, `completed`, `skipped`).

```sql
CREATE TYPE occurrence_state_enum AS ENUM ('pending', 'completed', 'skipped');

CREATE TABLE occurrences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    state occurrence_state_enum NOT NULL DEFAULT 'pending',
    target_date DATE NOT NULL,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    completed_at TIMESTAMPTZ,
    skipped_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_habit_target_date UNIQUE (habit_id, target_date)
);

CREATE INDEX idx_occurrences_user_period ON occurrences(user_id, period_start, period_end);
CREATE INDEX idx_occurrences_pending_expiry ON occurrences(state, period_end) WHERE state = 'pending';
CREATE INDEX idx_occurrences_habit_state ON occurrences(habit_id, state);
```

### 3.5 `occurrence_logs` Table

Provides audit log history for state transitions (`pending` -> `completed`, `completed` -> `pending` via undo, `pending` -> `skipped` via manual action or auto-expiry).

```sql
CREATE TYPE trigger_source_enum AS ENUM ('manual_user', 'undo_user', 'system_scheduler');

CREATE TABLE occurrence_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    occurrence_id UUID NOT NULL REFERENCES occurrences(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    previous_state occurrence_state_enum NOT NULL,
    new_state occurrence_state_enum NOT NULL,
    trigger_source trigger_source_enum NOT NULL,
    transitioned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_occurrence_logs_occurrence ON occurrence_logs(occurrence_id);
```

---

## 4. User Isolation & Security Constraints

1. **Foreign Key User Binding**: Every tenant table (`goals`, `habits`, `occurrences`, `occurrence_logs`) explicitly includes a `user_id` foreign key referencing `users(id)`.
2. **Row-Level Query Isolation**: All database queries generated by repository implementations MUST filter by `user_id = $userId` in accordance with [ARCHITECTURE.md](ARCHITECTURE.md#41-bounded-context-isolation) and [NON_FUNCTIONAL_REQUIREMENTS.md](Requirements/NON_FUNCTIONAL_REQUIREMENTS.md#2-access-control-and-isolation).
3. **Compound Indexes for Multi-tenancy**: Compound indexes (`user_id`, `is_active`) and (`user_id`, `period_start`, `period_end`) enforce fast, isolated queries per user account.

---

## 5. Occurrence Lifecycle & Representation

The `occurrences` table records lifecycle state through column constraints:

| Domain Lifecycle State | Relational Database Representation | Timestamp Column State |
| :--- | :--- | :--- |
| `pending` | `state = 'pending'` | `completed_at IS NULL AND skipped_at IS NULL` |
| `completed` | `state = 'completed'` | `completed_at IS NOT NULL AND skipped_at IS NULL` |
| `skipped` | `state = 'skipped'` | `skipped_at IS NOT NULL` |

### 5.1 Automated Auto-Skip Query Index

To support efficient background auto-skipping of expired occurrences without table scans, the partial index `idx_occurrences_pending_expiry` indexes all rows where `state = 'pending' AND period_end < CURRENT_DATE`.

---

## 6. Transaction & Consistency Boundaries

1. **Atomic Occurrence Updates**: Updating an occurrence state (`occurrences`) and inserting an audit record (`occurrence_logs`) MUST execute inside a single SQL transaction (`BEGIN ... COMMIT`).
2. **Schedule Change Integrity**: Modifying a habit's future schedule in `habits` MUST NOT update or overwrite historical records in `occurrences`, preserving streak calculation integrity as required by [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#34-habit-occurrence).
3. **Repository Encapsulation**: Drizzle ORM transaction handles are managed inside application services and repositories as specified in [ARCHITECTURE.md](ARCHITECTURE.md#101-transaction-orchestration).

---

## 7. Migration & Schema Evolution

1. **Drizzle Migration Tooling**: All schema migrations MUST be generated and applied using Drizzle Kit (`drizzle-kit generate` / `drizzle-kit migrate`).
2. **Non-Breaking Schema Changes**: Column additions MUST include default values or allow `NULL` to avoid breaking existing data.
3. **Version-Controlled Migrations**: Migration SQL files MUST be committed to version control alongside code changes.
