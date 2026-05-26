import { FastifyReply, FastifyRequest } from 'fastify';
import { ConfirmationService } from '../services/confirmation.service';
import { CreateConfirmationRequestSchema, UpdateConfirmationRequestSchema } from '../schemas/confirmation.schema';
import { sendSuccess, sendError, validateBody, parseId } from '../utils/api';

export class ConfirmationController {
  private service = new ConfirmationService();

  async listConfirmations(request: FastifyRequest, reply: FastifyReply) {
    const confirmations = this.service.listConfirmations();
    return sendSuccess(reply, confirmations);
  }

  async getConfirmation(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const confirmation = this.service.getConfirmation(id);
    if (!confirmation) return sendError(reply, 'Confirmation not found', 404);
    
    return sendSuccess(reply, confirmation);
  }

  async createConfirmation(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const data = validateBody(reply, CreateConfirmationRequestSchema, request.body);
    if (!data) return;

    const confirmation = this.service.createConfirmation({ ...data, confirmed: false, comment: null });
    return sendSuccess(reply, confirmation, 201);
  }

  async updateConfirmation(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const data = validateBody(reply, UpdateConfirmationRequestSchema, request.body);
    if (!data) return;

    const confirmation = this.service.updateConfirmation(id, data);
    if (!confirmation) return sendError(reply, 'Confirmation not found', 404);
    
    return sendSuccess(reply, confirmation);
  }

  async deleteConfirmation(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const success = this.service.deleteConfirmation(id);
    if (!success) return sendError(reply, 'Confirmation not found', 404);
    
    return reply.status(204).send();
  }

  async getConfirmationsByChangeRequest(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    const changeRequestId = Number(request.params.changeId);
    if (isNaN(changeRequestId)) return sendError(reply, 'Invalid ID format', 400);

    const confirmations = this.service.getConfirmationsByChangeRequest(changeRequestId);
    return sendSuccess(reply, confirmations);
  }
}
