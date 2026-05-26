import { FastifyReply, FastifyRequest } from 'fastify';
import { ConfirmationService } from '../services/confirmation.service';
import { CreateConfirmationRequestSchema, UpdateConfirmationRequestSchema } from '../schemas/confirmation.schema';
import { sendSuccess, sendNoContent, sendError, sendValidationError, AppError } from '../utils/response';

export class ConfirmationController {
  private service = new ConfirmationService();

  async listConfirmations(request: FastifyRequest, reply: FastifyReply) {
    const confirmations = this.service.listConfirmations();
    return sendSuccess(reply, confirmations);
  }

  async getConfirmation(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    if (isNaN(id)) {
      return sendError(reply, new AppError(400, 'Invalid id parameter'));
    }
    try {
      const confirmation = this.service.getConfirmation(id);
      return sendSuccess(reply, confirmation);
    } catch (err) {
      if (err instanceof AppError) {
        return sendError(reply, err);
      }
      throw err;
    }
  }

  async createConfirmation(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = CreateConfirmationRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendValidationError(reply, parsed.error);
    }
    const confirmation = this.service.createConfirmation({ ...parsed.data, confirmed: false, comment: null });
    return sendSuccess(reply, confirmation, 201);
  }

  async updateConfirmation(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    if (isNaN(id)) {
      return sendError(reply, new AppError(400, 'Invalid id parameter'));
    }
    const parsed = UpdateConfirmationRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendValidationError(reply, parsed.error);
    }
    try {
      const confirmation = this.service.updateConfirmation(id, parsed.data);
      return sendSuccess(reply, confirmation);
    } catch (err) {
      if (err instanceof AppError) {
        return sendError(reply, err);
      }
      throw err;
    }
  }

  async deleteConfirmation(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    if (isNaN(id)) {
      return sendError(reply, new AppError(400, 'Invalid id parameter'));
    }
    try {
      this.service.deleteConfirmation(id);
      return sendNoContent(reply);
    } catch (err) {
      if (err instanceof AppError) {
        return sendError(reply, err);
      }
      throw err;
    }
  }

  async getConfirmationsByChangeRequest(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    const changeRequestId = Number(request.params.changeId);
    if (isNaN(changeRequestId)) {
      return sendError(reply, new AppError(400, 'Invalid changeId parameter'));
    }
    const confirmations = this.service.getConfirmationsByChangeRequest(changeRequestId);
    return sendSuccess(reply, confirmations);
  }
}