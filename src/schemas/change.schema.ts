import { z } from 'zod';

export const ChangeRequestSchema = z.object({
  id: z.number().optional(),
  changeType: z.enum(['metric_update', 'field_rename', 'field_delete', 'formula_change']),
  targetType: z.enum(['metric', 'dataset', 'report']),
  targetId: z.number(),
  description: z.string().max(4000),
  requester: z.string().min(1).max(100),
  status: z.enum(['pending', 'scanning', 'reviewing', 'confirmed', 'rejected']).optional(),
  riskLevel: z.enum(['low', 'medium', 'high', 'critical']).optional(),
});

export const CreateChangeRequestSchema = z.object({
  changeType: z.enum(['metric_update', 'field_rename', 'field_delete', 'formula_change']),
  targetType: z.enum(['metric', 'dataset', 'report']),
  targetId: z.number(),
  description: z.string().max(4000),
  requester: z.string().min(1).max(100),
});

export const UpdateChangeRequestSchema = z.object({
  description: z.string().max(4000).optional(),
  status: z.enum(['pending', 'scanning', 'reviewing', 'confirmed', 'rejected']).optional(),
  riskLevel: z.enum(['low', 'medium', 'high', 'critical']).optional(),
});

export const ImpactScanRequestSchema = z.object({
  changeRequestId: z.number(),
  maxDepth: z.number().min(1).max(10).optional(),
});

export const RiskScoreResponseSchema = z.object({
  changeRequestId: z.number(),
  riskLevel: z.enum(['low', 'medium', 'high', 'critical']),
  riskScore: z.number(),
  factors: z.array(z.object({
    factor: z.string(),
    weight: z.number(),
    score: z.number(),
  })),
  confirmedCount: z.number(),
  totalConfirmations: z.number(),
});

export type CreateChangeRequest = z.infer<typeof CreateChangeRequestSchema>;
export type UpdateChangeRequest = z.infer<typeof UpdateChangeRequestSchema>;
export type ImpactScanRequest = z.infer<typeof ImpactScanRequestSchema>;
