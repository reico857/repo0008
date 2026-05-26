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
  direction: z.enum(['upstream', 'downstream', 'both']).optional().default('both'),
  maxDepth: z.string().or(z.number()).optional().default('10'),
});

export const LineageGraphQuerySchema = z.object({
  direction: z.enum(['upstream', 'downstream', 'both']).optional().default('both'),
  maxDepth: z.string().or(z.number()).optional().default('10'),
});

export const LineageNodeSchema = z.object({
  id: z.number(),
  type: z.enum(['metric', 'dataset', 'report']),
  name: z.string(),
  depth: z.number(),
  owner: z.string(),
  priority: z.enum(['core', 'internal', 'test']).optional(),
});

export const LineageEdgeGraphSchema = z.object({
  sourceType: z.enum(['metric', 'dataset', 'report']),
  sourceId: z.number(),
  targetType: z.enum(['metric', 'dataset', 'report']),
  targetId: z.number(),
  edgeType: z.enum(['depends_on', 'derives_from', 'contains']),
});

export const LineageGraphResponseSchema = z.object({
  nodes: z.array(LineageNodeSchema),
  edges: z.array(LineageEdgeGraphSchema),
  startNode: z.object({
    type: z.enum(['metric', 'dataset', 'report']),
    id: z.number(),
  }),
  direction: z.enum(['upstream', 'downstream', 'both']),
  maxDepth: z.number(),
  truncated: z.boolean(),
  cycleDetected: z.boolean(),
});

export type CreateLineageEdgeRequest = z.infer<typeof CreateLineageEdgeRequestSchema>;
export type LineageQuery = z.infer<typeof LineageQuerySchema>;
export type LineageGraphQuery = z.infer<typeof LineageGraphQuerySchema>;
