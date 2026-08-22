import { pgTable, pgEnum, uuid, date, timestamp, unique, index } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { users } from './users';
import { habits } from './habits';

export const occurrenceStateEnum = pgEnum('occurrence_state_enum', ['pending', 'completed', 'skipped']);

export const occurrences = pgTable(
  'occurrences',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    habitId: uuid('habit_id')
      .notNull()
      .references(() => habits.id, { onDelete: 'cascade' }),
    state: occurrenceStateEnum('state').notNull().default('pending'),
    targetDate: date('target_date').notNull(),
    periodStart: date('period_start').notNull(),
    periodEnd: date('period_end').notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    skippedAt: timestamp('skipped_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    habitTargetDateUq: unique('uq_habit_target_date').on(table.habitId, table.targetDate),
    userPeriodIdx: index('idx_occurrences_user_period').on(table.userId, table.periodStart, table.periodEnd),
    pendingExpiryIdx: index('idx_occurrences_pending_expiry')
      .on(table.state, table.periodEnd)
      .where(sql`state = 'pending'`),
    habitStateIdx: index('idx_occurrences_habit_state').on(table.habitId, table.state),
  })
);
