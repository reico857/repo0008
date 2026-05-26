import { FastifyReply, FastifyRequest } from 'fastify';
import { ZodSchema } from 'zod';
import { sendSuccess, sendNoContent, sendError, sendValidationError, NotFoundError, parseAndValidate } from '../utils/response';

export abstract class BaseController<TService> {
  protected abstract getService(): TService;

  protected async listHandler(
    request: FastifyRequest,
    reply: FastifyReply,
    listFn: (service: TService) => unknown[]
  ): Promise<FastifyReply> {
    const service = this.getService();
    const data = listFn(service);
    return sendSuccess(reply, data);
  }

  protected async getByIdHandler(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply,
    getFn: (service: TService, id: number) => unknown | undefined
  ): Promise<FastifyReply> {
    const id = Number(request.params.id);
    if (isNaN(id)) {
      return sendError(reply, new NotFoundError('Resource'));
    }
    const service = this.getService();
    const result = getFn(service, id);
    if (!result) {
      return sendError(reply, new NotFoundError('Resource', id));
    }
    return sendSuccess(reply, result);
  }

  protected async createHandler<TCreate>(
    request: FastifyRequest<{ Body: unknown }>,
    reply: FastifyReply,
    schema: ZodSchema<TCreate>,
    createFn: (service: TService, data: TCreate) => unknown
  ): Promise<FastifyReply> {
    const validation = parseAndValidate(schema, request.body);
    if (!validation.success) {
      return sendValidationError(reply, validation.error);
    }
    const service = this.getService();
    const result = createFn(service, validation.data);
    return sendSuccess(reply, result, 201);
  }

  protected async updateHandler<TUpdate>(
    request: FastifyRequest<{ Params: { id: string }; Body: unknown }>,
    reply: FastifyReply,
    schema: ZodSchema<TUpdate>,
    updateFn: (service: TService, id: number, data: TUpdate) => unknown | undefined
  ): Promise<FastifyReply> {
    const id = Number(request.params.id);
    if (isNaN(id)) {
      return sendError(reply, new NotFoundError('Resource'));
    }
    const validation = parseAndValidate(schema, request.body);
    if (!validation.success) {
      return sendValidationError(reply, validation.error);
    }
    const service = this.getService();
    const result = updateFn(service, id, validation.data);
    if (!result) {
      return sendError(reply, new NotFoundError('Resource', id));
    }
    return sendSuccess(reply, result);
  }

  protected async deleteHandler(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply,
    deleteFn: (service: TService, id: number) => boolean
  ): Promise<FastifyReply> {
    const id = Number(request.params.id);
    if (isNaN(id)) {
      return sendError(reply, new NotFoundError('Resource'));
    }
    const service = this.getService();
    const deleted = deleteFn(service, id);
    if (!deleted) {
      return sendError(reply, new NotFoundError('Resource', id));
    }
    return sendNoContent(reply);
  }
}