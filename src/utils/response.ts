import { FastifyReply } from 'fastify';
import { ZodSchema, ZodError } from 'zod';

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  details?: Record<string, unknown>;
}

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code?: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class NotFoundError extends AppError {
  constructor(entity: string, id?: number) {
    super(404, id ? `${entity} with id ${id} not found` : `${entity} not found`, 'NOT_FOUND');
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(400, message, 'VALIDATION_ERROR');
  }
}

export class BusinessError extends AppError {
  constructor(message: string) {
    super(422, message, 'BUSINESS_ERROR');
  }
}

export function sendSuccess<T>(reply: FastifyReply, data: T, statusCode: number = 200): FastifyReply {
  return reply.status(statusCode).send({ data });
}

export function sendNoContent(reply: FastifyReply): FastifyReply {
  return reply.status(204).send();
}

export function sendError(reply: FastifyReply, error: AppError): FastifyReply {
  return reply.status(error.statusCode).send({
    error: error.message,
    code: error.code,
  });
}

export function sendValidationError(reply: FastifyReply, error: ZodError): FastifyReply {
  return reply.status(400).send({
    error: 'Invalid request',
    details: error.format(),
  });
}

export function parseAndValidate<T>(
  schema: ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; error: ZodError } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, error: result.error };
}