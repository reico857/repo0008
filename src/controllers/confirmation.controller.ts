import { FastifyReply, FastifyRequest } from 'fastify';
import { ConfirmationService } from '../services/confirmation.service';
import { CreateConfirmationRequestSchema, UpdateConfirmationRequestSchema } from '../schemas/confirmation.schema';

export class ConfirmationController {
  private service = new ConfirmationService();

  async listConfirmations(request: FastifyRequest, reply: FastifyReply) {
    const confirmations = this.service.listConfirmations();
    return reply.send({ data: confirmations });
  }

  async getConfirmation(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const confirmation = this.service.getConfirmation(id);
    if (!confirmation) {
      return reply.status(404).send({ error: 'Confirmation not found' });
    }
    return reply.send({ data: confirmation });
  }

  async createConfirmation(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = CreateConfirmationRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid request body', details: parsed.error.format() });
    }
    const confirmation = this.service.createConfirmation({ ...parsed.data, confirmed: false, comment: null });
    return reply.status(201).send({ data: confirmation });
  }

  async updateConfirmation(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const parsed = UpdateConfirmationRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid request body', details: parsed.error.format() });
    }
    const confirmation = this.service.updateConfirmation(id, parsed.data);
    if (!confirmation) {
      return reply.status(404).send({ error: 'Confirmation not found' });
    }
    return reply.send({ data: confirmation });
  }

  async deleteConfirmation(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const success = this.service.deleteConfirmation(id);
    if (!success) {
      return reply.status(404).send({ error: 'Confirmation not found' });
    }
    return reply.status(204).send();
  }

  async getConfirmationsByChangeRequest(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    const changeRequestId = Number(request.params.changeId);
    const confirmations = this.service.getConfirmationsByChangeRequest(changeRequestId);
    return reply.send({ data: confirmations });
  }
}
