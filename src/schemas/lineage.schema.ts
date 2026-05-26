import { z } from 'zod';

const LineageEntityTypeSchema = z.enum(['metric', 'dataset', 'report']);
const LineageEdgeTypeSchema = z.enum(['depends_on', 'derives_from', 'contains']);
const LineageDirectionSchema = z.enum(['upstream', 'downstream', 'both']);
const LineagePrioritySchema = z.enum(['core', 'internal', 'test']);

const PositiveIntegerFromInput = z.coerce.number().int().positive();
const OptionalMaxDepthSchema = z.preprocess(
  value => value === undefined ? undefined : Number(value),
  z.number().int().min(0).optional()
);

export const LineageEdgeSchema = z.object({
  id: z.number().optional(),
  sourceType: LineageEntityTypeSchema,
  sourceId: z.number(),
  targetType: LineageEntityTypeSchema,
  targetId: z.number(),
  edgeType: LineageEdgeTypeSchema,
  depth: z.number().min(1).max(10),
});

export const CreateLineageEdgeRequestSchema = z.object({
  sourceType: LineageEntityTypeSchema,
  sourceId: z.number(),
  targetType: LineageEntityTypeSchema,
  targetId: z.number(),
  edgeType: LineageEdgeTypeSchema,
  depth: z.number().min(1).max(10),
});

export const LineageQuerySchema = z.object({
  type: LineageEntityTypeSchema,
  id: PositiveIntegerFromInput,
  direction: LineageDirectionSchema.default('downstream'),
  maxDepth: OptionalMaxDepthSchema,
});

export const LineageGraphNodeSchema = z.object({
  id: z.number(),
  type: LineageEntityTypeSchema,
  name: z.string(),
  depth: z.number().int().min(0),
  owner: z.string(),
  priority: LineagePrioritySchema.optional(),
});

export const LineageGraphEdgeSchema = z.object({
  sourceType: LineageEntityTypeSchema,
  sourceId: z.number(),
  targetType: LineageEntityTypeSchema,
  targetId: z.number(),
  edgeType: LineageEdgeTypeSchema,
});

export const LineageTraversalEntrySchema = z.object({
  key: z.string(),
  depth: z.number().int().min(0),
  path: z.string(),
});

export const LineageGraphResponseSchema = z.object({
  data: z.array(LineageTraversalEntrySchema),
  nodes: z.array(LineageGraphNodeSchema),
  edges: z.array(LineageGraphEdgeSchema),
  startNode: LineageGraphNodeSchema,
  direction: LineageDirectionSchema,
  maxDepth: z.number().int().min(0).nullable(),
  truncated: z.boolean(),
  cycleDetected: z.boolean(),
});

export type CreateLineageEdgeRequest = z.infer<typeof CreateLineageEdgeRequestSchema>;
export type LineageQuery = z.infer<typeof LineageQuerySchema>;
export type LineageGraphResponse = z.infer<typeof LineageGraphResponseSchema>;
