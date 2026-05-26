import { FastifyReply, FastifyRequest } from 'fastify';
import { ChangeService } from '../services/change.service';
import { CreateChangeRequestSchema, UpdateChangeRequestSchema } from '../schemas/change.schema';
import {
  sendSuccess,
  sendError,
  validateRequest,
  parseIdParam,
  NotFoundError,
} from '../utils/controller';

export class ChangeController {
  private service = new ChangeService();

  async listChanges(_request: FastifyRequest, reply: FastifyReply) {
    const changes = this.service.listChanges();
    return sendSuccess(reply, changes);
  }

  async getChange(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = parseIdParam(request);
    const change = this.service.getChange(id);
    if (!change) {
      return sendError(reply, new NotFoundError('Change request not found'));
    }
    return sendSuccess(reply, change);
  }

  async createChange(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const validation = validateRequest(CreateChangeRequestSchema, request.body);
    if (!validation.success) {
      return sendError(reply, new Error('Invalid request body'));
    }
    const change = this.service.createChange(validation.data);
    return sendSuccess(reply, change, 201);
  }

  async updateChange(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = parseIdParam(request);
    const validation = validateRequest(UpdateChangeRequestSchema, request.body);
    if (!validation.success) {
      return sendError(reply, new Error('Invalid request body'));
    }
    const change = this.service.updateChange(id, validation.data);
    if (!change) {
      return sendError(reply, new NotFoundError('Change request not found'));
    }
    return sendSuccess(reply, change);
  }

  async deleteChange(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = parseIdParam(request);
    const success = this.service.deleteChange(id);
    if (!success) {
      return sendError(reply, new NotFoundError('Change request not found'));
    }
    return reply.status(204).send();
  }
}
