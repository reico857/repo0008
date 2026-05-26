import { z } from 'zod';

export const LineageEdgeSchema = z.object({
  id: z.number().optional(),
  sourceType: z.enum(['metric', 'dataset', 'report']),
  sourceId: z.number(),
  targetType: z.enum(['metric', 'dataset', 'report']),
  targetId: z.number(),
  edgeType: z.enum(['depends_on', 'derives_from', 'contains']),
  depth: z.number().min(1).max(10),
});

export const CreateLineageEdgeRequestSchema = z.object({
  sourceType: z.enum(['metric', 'dataset', 'report']),
  sourceId: z.number(),
  targetType: z.enum(['metric', 'dataset', 'report']),
  targetId: z.number(),
  edgeType: z.enum(['depends_on', 'derives_from', 'contains']),
  depth: z.number().min(1).max(10),
});

export const LineageQuerySchema = z.object({
  type: z.enum(['metric', 'dataset', 'report']),
  id: z.string().or(z.number()),
  direction: z.enum(['upstream', 'downstream', 'both']).optional(),
  maxDepth: z.string().or(z.number()).optional(),
});

export type CreateLineageEdgeRequest = z.infer<typeof CreateLineageEdgeRequestSchema>;
export type LineageQuery = z.infer<typeof LineageQuerySchema>;
