import { FastifyReply, FastifyRequest } from 'fastify';
import { ChangeService } from '../services/change.service';
import { CreateChangeRequestSchema, UpdateChangeRequestSchema } from '../schemas/change.schema';
import { handleRequest, parseIdParam, parseWithSchema } from './http';
import { NotFoundError } from '../errors/app-error';

export class ChangeController {
  private service = new ChangeService();

  async listChanges(request: FastifyRequest, reply: FastifyReply) {
    return handleRequest(reply, () => this.service.listChanges());
  }

  async getChange(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    return handleRequest(reply, () => {
      const id = parseIdParam(request.params.id);
      const change = this.service.getChange(id);
      if (!change) {
        throw new NotFoundError('Change request not found');
      }
      return change;
    });
  }

  async createChange(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    return handleRequest(
      reply,
      () => {
        const payload = parseWithSchema(CreateChangeRequestSchema, request.body);
        return this.service.createChange(payload);
      },
      201,
    );
  }

  async updateChange(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    return handleRequest(reply, () => {
      const id = parseIdParam(request.params.id);
      const payload = parseWithSchema(UpdateChangeRequestSchema, request.body);
      const change = this.service.updateChange(id, payload);
      if (!change) {
        throw new NotFoundError('Change request not found');
      }
      return change;
    });
  }

  async deleteChange(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    return handleRequest(reply, () => {
      const id = parseIdParam(request.params.id);
      const success = this.service.deleteChange(id);
      if (!success) {
        throw new NotFoundError('Change request not found');
      }
      return null;
    }, 204);
  }
}
