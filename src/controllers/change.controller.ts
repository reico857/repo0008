import { FastifyReply, FastifyRequest } from 'fastify';
import { ChangeService } from '../services/change.service';
import { CreateChangeRequestSchema, UpdateChangeRequestSchema } from '../schemas/change.schema';
import { sendSuccess, sendError, validateBody, parseId } from '../utils/api';

export class ChangeController {
  private service = new ChangeService();

  async listChanges(request: FastifyRequest, reply: FastifyReply) {
    const changes = this.service.listChanges();
    return sendSuccess(reply, changes);
  }

  async getChange(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const change = this.service.getChange(id);
    if (!change) return sendError(reply, 'Change request not found', 404);
    
    return sendSuccess(reply, change);
  }

  async createChange(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const data = validateBody(reply, CreateChangeRequestSchema, request.body);
    if (!data) return;

    const change = this.service.createChange(data);
    return sendSuccess(reply, change, 201);
  }

  async updateChange(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const data = validateBody(reply, UpdateChangeRequestSchema, request.body);
    if (!data) return;

    const change = this.service.updateChange(id, data);
    if (!change) return sendError(reply, 'Change request not found', 404);
    
    return sendSuccess(reply, change);
  }

  async deleteChange(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const success = this.service.deleteChange(id);
    if (!success) return sendError(reply, 'Change request not found', 404);
    
    return reply.status(204).send();
  }
}
