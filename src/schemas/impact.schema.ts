import { z } from 'zod';

export const ImpactResultSchema = z.object({
  id: z.number().optional(),
  changeRequestId: z.number(),
  affectedType: z.enum(['metric', 'dataset', 'report']),
  affectedId: z.number(),
  affectedName: z.string().min(1).max(200),
  impactDepth: z.number().min(1).max(10),
  impactPath: z.string().max(4000),
  riskScore: z.number().min(0).max(100),
});

export const ImpactScanResponseSchema = z.object({
  changeRequestId: z.number(),
  scannedAt: z.string(),
  totalAffected: z.number(),
  metricsAffected: z.number(),
  datasetsAffected: z.number(),
  reportsAffected: z.number(),
  maxDepthReached: z.number(),
  results: z.array(ImpactResultSchema),
});

export type ImpactResultInput = z.infer<typeof ImpactResultSchema>;
export type ImpactScanResponse = z.infer<typeof ImpactScanResponseSchema>;
