import { z } from 'zod';

export const domainSchema = z.enum(['sante', 'travail', 'argent', 'relations', 'esprit', 'maison']);
export const effortSchema = z.enum(['facile', 'moyen', 'important']);
export const durationSchema = z.union([z.literal(5), z.literal(15), z.literal(30), z.literal(60)]);
export const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const actionInputSchema = z.object({
  title: z.string().trim().min(1, 'Le titre est obligatoire.').max(120),
  note: z.string().trim().max(500).optional(),
  domain: domainSchema,
  scheduledDate: dateKeySchema,
  durationMinutes: durationSchema,
  effort: effortSchema
});

export const reviewInputSchema = z.object({
  actionDone: z.boolean(),
  energyScore: z.number().int().min(1).max(5),
  moodScore: z.number().int().min(1).max(5),
  note: z.string().trim().max(500).optional(),
  nextActionTitle: z.string().trim().max(120).optional()
});

export type ActionInput = z.infer<typeof actionInputSchema>;
export type ReviewInput = z.infer<typeof reviewInputSchema>;
