import { FastifyReply, FastifyRequest } from 'fastify';
import { ConfirmationService } from '../services/confirmation.service';
import { CreateConfirmationRequestSchema, UpdateConfirmationRequestSchema } from '../schemas/confirmation.schema';
import { ok, created, noContent, notFound, parseBody } from './response';

export class ConfirmationController {
  private service = new ConfirmationService();

  async listConfirmations(_request: FastifyRequest, reply: FastifyReply) {
    return ok(reply, this.service.listConfirmations());
  }

  async getConfirmation(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const confirmation = this.service.getConfirmation(id);
    if (!confirmation) return notFound(reply, 'Confirmation not found');
    return ok(reply, confirmation);
  }

  async createConfirmation(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = parseBody(reply, CreateConfirmationRequestSchema, request.body);
    if (!parsed.success) return;
    const confirmation = this.service.createConfirmation({ ...parsed.data, confirmed: false, comment: null });
    return created(reply, confirmation);
  }

  async updateConfirmation(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const parsed = parseBody(reply, UpdateConfirmationRequestSchema, request.body);
    if (!parsed.success) return;
    const confirmation = this.service.updateConfirmation(id, parsed.data);
    if (!confirmation) return notFound(reply, 'Confirmation not found');
    return ok(reply, confirmation);
  }

  async deleteConfirmation(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    if (!this.service.deleteConfirmation(id)) return notFound(reply, 'Confirmation not found');
    return noContent(reply);
  }

  async getConfirmationsByChangeRequest(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    const changeRequestId = Number(request.params.changeId);
    return ok(reply, this.service.getConfirmationsByChangeRequest(changeRequestId));
  }
}