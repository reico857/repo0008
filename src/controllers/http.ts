import { FastifyReply } from 'fastify';
import { ZodType, z } from 'zod';
import { AppError, ValidationError } from '../errors/app-error';
import { EntityType } from '../types';

const EntityTypeSchema = z.enum(['metric', 'dataset', 'report']);

export function parseWithSchema<T>(schema: ZodType<T>, value: unknown, message: string = 'Invalid request body'): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new ValidationError(message, parsed.error.format());
  }
  return parsed.data;
}

export function parseIdParam(rawValue: string, name: string = 'id'): number {
  const value = Number(rawValue);
  if (!Number.isInteger(value) || value <= 0) {
    throw new ValidationError(`Invalid ${name}`, { [name]: rawValue });
  }
  return value;
}

export function parseEntityType(rawValue: string, name: string = 'type'): EntityType {
  const parsed = EntityTypeSchema.safeParse(rawValue);
  if (!parsed.success) {
    throw new ValidationError(`Invalid ${name}`, { [name]: rawValue });
  }
  return parsed.data;
}

export function sendData<T>(reply: FastifyReply, data: T, statusCode: number = 200) {
  if (statusCode === 204) {
    return reply.status(204).send();
  }

  return reply.status(statusCode).send({ data });
}

export function handleError(reply: FastifyReply, error: unknown) {
  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
      },
    });
  }

  return reply.status(500).send({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
    },
  });
}

export async function handleRequest<T>(reply: FastifyReply, action: () => Promise<T> | T, successStatusCode: number = 200) {
  try {
    const data = await action();
    return sendData(reply, data, successStatusCode);
  } catch (error) {
    return handleError(reply, error);
  }
}
