import { z } from 'zod';

export const CreateGoalSchema = z.object({
  name: z.string().trim().min(1, 'Goal name is required').max(120),
  description: z.string().max(1000).optional(),
  color: z.string().max(30).optional(),
});

export const UpdateGoalSchema = CreateGoalSchema.partial();

export type CreateGoalDTO = z.infer<typeof CreateGoalSchema>;
export type UpdateGoalDTO = z.infer<typeof UpdateGoalSchema>;
