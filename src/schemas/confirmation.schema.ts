import { z } from 'zod';

export const OwnerConfirmationSchema = z.object({
  id: z.number().optional(),
  changeRequestId: z.number(),
  ownerType: z.enum(['metric', 'dataset', 'report']),
  ownerId: z.number(),
  ownerName: z.string().min(1).max(100),
  confirmed: z.boolean().optional(),
  comment: z.string().max(2000).optional(),
});

export const CreateConfirmationRequestSchema = z.object({
  changeRequestId: z.number(),
  ownerType: z.enum(['metric', 'dataset', 'report']),
  ownerId: z.number(),
  ownerName: z.string().min(1).max(100),
});

export const UpdateConfirmationRequestSchema = z.object({
  confirmed: z.boolean(),
  comment: z.string().max(2000).optional(),
});

export const ConfirmationQuerySchema = z.object({
  changeRequestId: z.string().or(z.number()).optional(),
  ownerType: z.enum(['metric', 'dataset', 'report']).optional(),
  confirmed: z.string().optional(),
});

export type CreateConfirmationRequest = z.infer<typeof CreateConfirmationRequestSchema>;
export type UpdateConfirmationRequest = z.infer<typeof UpdateConfirmationRequestSchema>;
