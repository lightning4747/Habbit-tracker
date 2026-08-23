import { z } from "zod";

export const ScheduleTypeSchema = z.enum(["daily", "weekly"]);

export const DailyScheduleConfigSchema = z.object({});

export const WeeklyScheduleConfigSchema = z.object({
  targetCount: z.number().int().min(1).max(7),
});

const BaseHabitSchema = z.object({
  name: z.string().trim().min(1, "Habit name is required").max(150),
  description: z.string().max(1000).optional(),
  goalId: z.string().uuid().nullable().optional(),
});

export const CreateDailyHabitSchema = BaseHabitSchema.extend({
  scheduleType: z.literal("daily"),
  scheduleConfig: DailyScheduleConfigSchema.default({}),
});

export const CreateWeeklyHabitSchema = BaseHabitSchema.extend({
  scheduleType: z.literal("weekly"),
  scheduleConfig: WeeklyScheduleConfigSchema,
});

export const CreateHabitSchema = z.discriminatedUnion("scheduleType", [
  CreateDailyHabitSchema,
  CreateWeeklyHabitSchema,
]);

export const UpdateHabitSchema = z.union([
  BaseHabitSchema.partial().extend({
    scheduleType: z.literal("daily").optional(),
    scheduleConfig: DailyScheduleConfigSchema.optional(),
  }),
  BaseHabitSchema.partial().extend({
    scheduleType: z.literal("weekly"),
    scheduleConfig: WeeklyScheduleConfigSchema,
  }),
]);

export type ScheduleType = z.infer<typeof ScheduleTypeSchema>;
export type CreateHabitDTO = z.infer<typeof CreateHabitSchema>;
export type UpdateHabitDTO = z.infer<typeof UpdateHabitSchema>;
