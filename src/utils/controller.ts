import { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

export interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
  details?: unknown;
}

export class ApiError extends Error {
  statusCode: number;
  details?: unknown;

  constructor(message: string, statusCode: number = 400, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class NotFoundError extends ApiError {
  constructor(message: string = 'Resource not found') {
    super(message, 404);
  }
}

export class BadRequestError extends ApiError {
  constructor(message: string = 'Bad request', details?: unknown) {
    super(message, 400, details);
  }
}

export function sendSuccess<T>(reply: FastifyReply, data: T, statusCode: number = 200) {
  return reply.status(statusCode).send({ data });
}

export function sendError(reply: FastifyReply, error: ApiError | Error | string) {
  let statusCode = 500;
  let message = 'Internal server error';
  let details: unknown = undefined;

  if (error instanceof ApiError) {
    statusCode = error.statusCode;
    message = error.message;
    details = error.details;
  } else if (error instanceof Error) {
    message = error.message;
  } else {
    message = String(error);
  }

  const response: ApiResponse = { error: message };
  if (details) {
    response.details = details;
  }

  return reply.status(statusCode).send(response);
}

export function validateRequest<T>(
  schema: z.ZodType<T>,
  data: unknown
): { success: true; data: T } | { success: false; error: z.ZodError } {
  const result = schema.safeParse(data);
  return result as any;
}

export function parseIdParam(request: FastifyRequest<{ Params: { id: string } }>): number {
  return Number(request.params.id);
}

export async function handleRequest<T>(
  reply: FastifyReply,
  handler: () => Promise<T>,
  successStatus: number = 200
) {
  try {
    const data = await handler();
    return sendSuccess(reply, data, successStatus);
  } catch (err) {
    return sendError(reply, err as Error);
  }
}

export async function handleRequestWithValidation<TBody, TResponse>(
  request: FastifyRequest<{ Body: unknown }>,
  reply: FastifyReply,
  schema: z.ZodType<TBody>,
  handler: (data: TBody) => Promise<TResponse>,
  successStatus: number = 200
) {
  const validation = validateRequest(schema, request.body);
  if (!validation.success) {
    return sendError(reply, new BadRequestError('Invalid request body', validation.error.format()));
  }
  return handleRequest(reply, () => handler(validation.data), successStatus);
}
