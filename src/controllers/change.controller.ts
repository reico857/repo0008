import { FastifyReply, FastifyRequest } from 'fastify';
import { ChangeService } from '../services/change.service';
import { CreateChangeRequestSchema, UpdateChangeRequestSchema } from '../schemas/change.schema';

export class ChangeController {
  private service = new ChangeService();

  async listChanges(request: FastifyRequest, reply: FastifyReply) {
    const changes = this.service.listChanges();
    return reply.send({ data: changes });
  }

  async getChange(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const change = this.service.getChange(id);
    if (!change) {
      return reply.status(404).send({ error: 'Change request not found' });
    }
    return reply.send({ data: change });
  }

  async createChange(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = CreateChangeRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid request body', details: parsed.error.format() });
    }
    const change = this.service.createChange(parsed.data);
    return reply.status(201).send({ data: change });
  }

  async updateChange(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const parsed = UpdateChangeRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid request body', details: parsed.error.format() });
    }
    const change = this.service.updateChange(id, parsed.data);
    if (!change) {
      return reply.status(404).send({ error: 'Change request not found' });
    }
    return reply.send({ data: change });
  }

  async deleteChange(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const success = this.service.deleteChange(id);
    if (!success) {
      return reply.status(404).send({ error: 'Change request not found' });
    }
    return reply.status(204).send();
  }
}
