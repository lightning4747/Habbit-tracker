import { z } from "zod";

export const OccurrenceStateSchema = z.enum([
  "pending",
  "completed",
  "skipped",
]);

const DATE_REGEX = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;

export const DateRangeQuerySchema = z.object({
  startDate: z
    .string()
    .regex(
      DATE_REGEX,
      "Date must be formatted YYYY-MM-DD with valid month and day",
    ),
  endDate: z
    .string()
    .regex(
      DATE_REGEX,
      "Date must be formatted YYYY-MM-DD with valid month and day",
    ),
  habitId: z.string().uuid().optional(),
});

export type OccurrenceState = z.infer<typeof OccurrenceStateSchema>;
export type DateRangeQueryDTO = z.infer<typeof DateRangeQuerySchema>;
