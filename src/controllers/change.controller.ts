import { FastifyReply, FastifyRequest } from 'fastify';
import { ChangeService } from '../services/change.service';
import { CreateChangeRequestSchema, UpdateChangeRequestSchema } from '../schemas/change.schema';
import { ok, created, noContent, notFound, parseBody } from './response';

export class ChangeController {
  private service = new ChangeService();

  async listChanges(_request: FastifyRequest, reply: FastifyReply) {
    return ok(reply, this.service.listChanges());
  }

  async getChange(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const change = this.service.getChange(id);
    if (!change) return notFound(reply, 'Change request not found');
    return ok(reply, change);
  }

  async createChange(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = parseBody(reply, CreateChangeRequestSchema, request.body);
    if (!parsed.success) return;
    return created(reply, this.service.createChange(parsed.data));
  }

  async updateChange(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const parsed = parseBody(reply, UpdateChangeRequestSchema, request.body);
    if (!parsed.success) return;
    const change = this.service.updateChange(id, parsed.data);
    if (!change) return notFound(reply, 'Change request not found');
    return ok(reply, change);
  }

  async deleteChange(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    if (!this.service.deleteChange(id)) return notFound(reply, 'Change request not found');
    return noContent(reply);
  }
}