import { pgTable, pgEnum, uuid, timestamp, index } from 'drizzle-orm/pg-core';
import { users } from './users';
import { occurrences, occurrenceStateEnum } from './occurrences';

export const triggerSourceEnum = pgEnum('trigger_source_enum', ['manual_user', 'undo_user', 'system_scheduler']);

export const occurrenceLogs = pgTable(
  'occurrence_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    occurrenceId: uuid('occurrence_id')
      .notNull()
      .references(() => occurrences.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    previousState: occurrenceStateEnum('previous_state').notNull(),
    newState: occurrenceStateEnum('new_state').notNull(),
    triggerSource: triggerSourceEnum('trigger_source').notNull(),
    transitionedAt: timestamp('transitioned_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    occurrenceIdx: index('idx_occurrence_logs_occurrence').on(table.occurrenceId),
  })
);
