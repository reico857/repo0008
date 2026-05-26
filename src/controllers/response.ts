import { FastifyReply } from 'fastify';
import { ZodSchema, ZodError } from 'zod';

export function ok<T>(reply: FastifyReply, data: T) {
  return reply.send({ data });
}

export function created<T>(reply: FastifyReply, data: T) {
  return reply.status(201).send({ data });
}

export function noContent(reply: FastifyReply) {
  return reply.status(204).send();
}

export function notFound(reply: FastifyReply, message: string) {
  return reply.status(404).send({ error: message });
}

export function badRequest(reply: FastifyReply, message: string, details?: unknown) {
  const payload: { error: string; details?: unknown } = { error: message };
  if (details) payload.details = details;
  return reply.status(400).send(payload);
}

export function serverError(reply: FastifyReply, message: string) {
  return reply.status(500).send({ error: message });
}

export function parseBody<T>(reply: FastifyReply, schema: ZodSchema<T>, body: unknown): { data: T; success: true } | { success: false } {
  const result = schema.safeParse(body);
  if (!result.success) {
    badRequest(reply, 'Invalid request body', result.error.format());
    return { success: false };
  }
  return { data: result.data, success: true };
}

export function parseNumericId(params: Record<string, string>, key: string): number | null {
  const value = Number(params[key]);
  return Number.isNaN(value) ? null : value;
}