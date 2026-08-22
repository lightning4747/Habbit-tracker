import { z } from 'zod';

export const OccurrenceStateSchema = z.enum(['pending', 'completed', 'skipped']);

export const DateRangeQuerySchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted YYYY-MM-DD'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted YYYY-MM-DD'),
  habitId: z.string().uuid().optional(),
});

export type OccurrenceState = z.infer<typeof OccurrenceStateSchema>;
export type DateRangeQueryDTO = z.infer<typeof DateRangeQuerySchema>;
