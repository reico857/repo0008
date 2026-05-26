import { FastifyReply, FastifyRequest } from 'fastify';
import { ConfirmationService } from '../services/confirmation.service';
import { CreateConfirmationRequestSchema, UpdateConfirmationRequestSchema } from '../schemas/confirmation.schema';
import {
  sendSuccess,
  sendError,
  validateRequest,
  NotFoundError,
} from '../utils/controller';

export class ConfirmationController {
  private service = new ConfirmationService();

  async listConfirmations(_request: FastifyRequest, reply: FastifyReply) {
    const confirmations = this.service.listConfirmations();
    return sendSuccess(reply, confirmations);
  }

  async getConfirmation(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const confirmation = this.service.getConfirmation(id);
    if (!confirmation) {
      return sendError(reply, new NotFoundError('Confirmation not found'));
    }
    return sendSuccess(reply, confirmation);
  }

  async createConfirmation(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const validation = validateRequest(CreateConfirmationRequestSchema, request.body);
    if (!validation.success) {
      return sendError(reply, new Error('Invalid request body'));
    }
    const confirmation = this.service.createConfirmation({
      ...validation.data,
      confirmed: false,
      comment: null,
    });
    return sendSuccess(reply, confirmation, 201);
  }

  async updateConfirmation(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const validation = validateRequest(UpdateConfirmationRequestSchema, request.body);
    if (!validation.success) {
      return sendError(reply, new Error('Invalid request body'));
    }
    const confirmation = this.service.updateConfirmation(id, validation.data);
    if (!confirmation) {
      return sendError(reply, new NotFoundError('Confirmation not found'));
    }
    return sendSuccess(reply, confirmation);
  }

  async deleteConfirmation(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const success = this.service.deleteConfirmation(id);
    if (!success) {
      return sendError(reply, new NotFoundError('Confirmation not found'));
    }
    return reply.status(204).send();
  }

  async getConfirmationsByChangeRequest(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    const changeRequestId = Number(request.params.changeId);
    const confirmations = this.service.getConfirmationsByChangeRequest(changeRequestId);
    return sendSuccess(reply, confirmations);
  }
}
