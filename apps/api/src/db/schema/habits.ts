import { pgTable, pgEnum, uuid, varchar, text, jsonb, boolean, timestamp, index } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { users } from './users';
import { goals } from './goals';

export const scheduleTypeEnum = pgEnum('schedule_type_enum', ['daily', 'weekly']);

export const habits = pgTable(
  'habits',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    goalId: uuid('goal_id').references(() => goals.id, { onDelete: 'set null' }),
    name: varchar('name', { length: 150 }).notNull(),
    description: text('description'),
    scheduleType: scheduleTypeEnum('schedule_type').notNull(),
    scheduleConfig: jsonb('schedule_config').notNull().default({}),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userActiveIdx: index('idx_habits_user_active').on(table.userId, table.isActive),
    goalIdx: index('idx_habits_goal').on(table.goalId).where(sql`goal_id IS NOT NULL`),
  })
);
