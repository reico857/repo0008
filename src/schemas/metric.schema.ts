import { z } from 'zod';

export const MetricDefinitionSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(1).max(200),
  businessDomain: z.string().min(1).max(100),
  description: z.string().max(2000),
  formula: z.string().max(4000),
  owner: z.string().min(1).max(100),
  priority: z.enum(['core', 'internal', 'test']),
});

export const MetricVersionSchema = z.object({
  id: z.number().optional(),
  metricId: z.number(),
  version: z.string().min(1).max(50),
  formula: z.string().max(4000),
  changeLog: z.string().max(2000),
});

export const CreateMetricRequestSchema = z.object({
  name: z.string().min(1).max(200),
  businessDomain: z.string().min(1).max(100),
  description: z.string().max(2000),
  formula: z.string().max(4000),
  owner: z.string().min(1).max(100),
  priority: z.enum(['core', 'internal', 'test']),
});

export const UpdateMetricRequestSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  businessDomain: z.string().min(1).max(100).optional(),
  description: z.string().max(2000).optional(),
  formula: z.string().max(4000).optional(),
  owner: z.string().min(1).max(100).optional(),
  priority: z.enum(['core', 'internal', 'test']).optional(),
});

export type CreateMetricRequest = z.infer<typeof CreateMetricRequestSchema>;
export type UpdateMetricRequest = z.infer<typeof UpdateMetricRequestSchema>;
