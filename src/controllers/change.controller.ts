import { FastifyReply, FastifyRequest } from 'fastify';
import { ChangeService } from '../services/change.service';
import { CreateChangeRequestSchema, UpdateChangeRequestSchema } from '../schemas/change.schema';
import { sendSuccess, sendNoContent, sendError, sendValidationError, AppError } from '../utils/response';

export class ChangeController {
  private service = new ChangeService();

  async listChanges(request: FastifyRequest, reply: FastifyReply) {
    const changes = this.service.listChanges();
    return sendSuccess(reply, changes);
  }

  async getChange(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    if (isNaN(id)) {
      return sendError(reply, new AppError(400, 'Invalid id parameter'));
    }
    try {
      const change = this.service.getChange(id);
      return sendSuccess(reply, change);
    } catch (err) {
      if (err instanceof AppError) {
        return sendError(reply, err);
      }
      throw err;
    }
  }

  async createChange(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = CreateChangeRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendValidationError(reply, parsed.error);
    }
    const change = this.service.createChange(parsed.data);
    return sendSuccess(reply, change, 201);
  }

  async updateChange(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    if (isNaN(id)) {
      return sendError(reply, new AppError(400, 'Invalid id parameter'));
    }
    const parsed = UpdateChangeRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendValidationError(reply, parsed.error);
    }
    try {
      const change = this.service.updateChange(id, parsed.data);
      return sendSuccess(reply, change);
    } catch (err) {
      if (err instanceof AppError) {
        return sendError(reply, err);
      }
      throw err;
    }
  }

  async deleteChange(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    if (isNaN(id)) {
      return sendError(reply, new AppError(400, 'Invalid id parameter'));
    }
    try {
      this.service.deleteChange(id);
      return sendNoContent(reply);
    } catch (err) {
      if (err instanceof AppError) {
        return sendError(reply, err);
      }
      throw err;
    }
  }
}