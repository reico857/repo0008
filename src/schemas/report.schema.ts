import { z } from 'zod';

export const DashboardReportSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(1).max(200),
  businessDomain: z.string().min(1).max(100),
  owner: z.string().min(1).max(100),
  priority: z.enum(['core', 'internal', 'test']),
  status: z.enum(['active', 'archived', 'draft']),
});

export const CreateReportRequestSchema = z.object({
  name: z.string().min(1).max(200),
  businessDomain: z.string().min(1).max(100),
  owner: z.string().min(1).max(100),
  priority: z.enum(['core', 'internal', 'test']),
  status: z.enum(['active', 'archived', 'draft']).optional(),
});

export const UpdateReportRequestSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  businessDomain: z.string().min(1).max(100).optional(),
  owner: z.string().min(1).max(100).optional(),
  priority: z.enum(['core', 'internal', 'test']).optional(),
  status: z.enum(['active', 'archived', 'draft']).optional(),
});

export type CreateReportRequest = z.infer<typeof CreateReportRequestSchema>;
export type UpdateReportRequest = z.infer<typeof UpdateReportRequestSchema>;
