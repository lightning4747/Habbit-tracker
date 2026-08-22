import { z } from 'zod';

export const ScheduleTypeSchema = z.enum(['daily', 'weekly']);

export const DailyScheduleConfigSchema = z.object({});

export const WeeklyScheduleConfigSchema = z.object({
  targetCount: z.number().int().min(1).max(7),
});

export const CreateHabitSchema = z.object({
  name: z.string().trim().min(1, 'Habit name is required').max(150),
  description: z.string().max(1000).optional(),
  goalId: z.string().uuid().nullable().optional(),
  scheduleType: ScheduleTypeSchema,
  scheduleConfig: z.union([DailyScheduleConfigSchema, WeeklyScheduleConfigSchema]),
});

export const UpdateHabitSchema = CreateHabitSchema.partial();

export type ScheduleType = z.infer<typeof ScheduleTypeSchema>;
export type CreateHabitDTO = z.infer<typeof CreateHabitSchema>;
export type UpdateHabitDTO = z.infer<typeof UpdateHabitSchema>;
