import { z } from 'zod';

export const DatasetFieldSchema = z.object({
  id: z.number().optional(),
  datasetName: z.string().min(1).max(200),
  fieldName: z.string().min(1).max(200),
  fieldType: z.string().min(1).max(100),
  description: z.string().max(2000),
  owner: z.string().min(1).max(100),
  isPrimaryKey: z.boolean(),
});

export const CreateDatasetFieldRequestSchema = z.object({
  datasetName: z.string().min(1).max(200),
  fieldName: z.string().min(1).max(200),
  fieldType: z.string().min(1).max(100),
  description: z.string().max(2000),
  owner: z.string().min(1).max(100),
  isPrimaryKey: z.boolean(),
});

export const UpdateDatasetFieldRequestSchema = z.object({
  datasetName: z.string().min(1).max(200).optional(),
  fieldName: z.string().min(1).max(200).optional(),
  fieldType: z.string().min(1).max(100).optional(),
  description: z.string().max(2000).optional(),
  owner: z.string().min(1).max(100).optional(),
  isPrimaryKey: z.boolean().optional(),
});

export type CreateDatasetFieldRequest = z.infer<typeof CreateDatasetFieldRequestSchema>;
export type UpdateDatasetFieldRequest = z.infer<typeof UpdateDatasetFieldRequestSchema>;
