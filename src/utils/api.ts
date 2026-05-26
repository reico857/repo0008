import { FastifyReply } from 'fastify';
import { ZodSchema } from 'zod';

export function sendSuccess(reply: FastifyReply, data: any, statusCode: number = 200) {
  return reply.status(statusCode).send({ data });
}

export function sendError(reply: FastifyReply, error: string, statusCode: number = 400, details?: any) {
  const payload: any = { error };
  if (details) payload.details = details;
  return reply.status(statusCode).send(payload);
}

export function validateBody<T>(reply: FastifyReply, schema: ZodSchema<T>, body: unknown): T | undefined {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    sendError(reply, 'Invalid request body', 400, parsed.error.format());
    return undefined;
  }
  return parsed.data;
}

export function parseId(params: unknown): number | undefined {
  if (!params || typeof params !== 'object') return undefined;
  const idStr = (params as { id?: string }).id;
  const id = Number(idStr);
  return isNaN(id) ? undefined : id;
}
