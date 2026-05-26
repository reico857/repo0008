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

export const LineageGraphQuerySchema = z.object({
  direction: z.enum(['upstream', 'downstream', 'both']).default('downstream'),
  maxDepth: z.coerce.number().int().min(1).max(20).default(10),
});

export const LineageGraphNodeSchema = z.object({
  id: z.string(),
  type: z.enum(['metric', 'dataset', 'report']),
  entityId: z.number(),
  name: z.string(),
  depth: z.number(),
  owner: z.string(),
  priority: z.enum(['core', 'internal', 'test']).nullable(),
});

export const LineageGraphEdgeSchema = z.object({
  sourceType: z.enum(['metric', 'dataset', 'report']),
  sourceId: z.number(),
  targetType: z.enum(['metric', 'dataset', 'report']),
  targetId: z.number(),
  edgeType: z.enum(['depends_on', 'derives_from', 'contains']),
});

export const LineageGraphResultSchema = z.object({
  nodes: z.array(LineageGraphNodeSchema),
  edges: z.array(LineageGraphEdgeSchema),
  startNode: z.string(),
  direction: z.enum(['upstream', 'downstream', 'both']),
  maxDepth: z.number(),
  truncated: z.boolean(),
  cycleDetected: z.boolean(),
});

export type CreateLineageEdgeRequest = z.infer<typeof CreateLineageEdgeRequestSchema>;
export type LineageQuery = z.infer<typeof LineageQuerySchema>;
export type LineageGraphQuery = z.infer<typeof LineageGraphQuerySchema>;
