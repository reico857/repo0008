import { FastifyReply, FastifyRequest } from 'fastify';
import { ConfirmationService } from '../services/confirmation.service';
import { CreateConfirmationRequestSchema, UpdateConfirmationRequestSchema } from '../schemas/confirmation.schema';
import { handleRequest, parseIdParam, parseWithSchema } from './http';
import { NotFoundError } from '../errors/app-error';

export class ConfirmationController {
  private service = new ConfirmationService();

  async listConfirmations(request: FastifyRequest, reply: FastifyReply) {
    return handleRequest(reply, () => this.service.listConfirmations());
  }

  async getConfirmation(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    return handleRequest(reply, () => {
      const id = parseIdParam(request.params.id);
      const confirmation = this.service.getConfirmation(id);
      if (!confirmation) {
        throw new NotFoundError('Confirmation not found');
      }
      return confirmation;
    });
  }

  async createConfirmation(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    return handleRequest(
      reply,
      () => {
        const payload = parseWithSchema(CreateConfirmationRequestSchema, request.body);
        return this.service.createConfirmation({ ...payload, confirmed: false, comment: null });
      },
      201,
    );
  }

  async updateConfirmation(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    return handleRequest(reply, () => {
      const id = parseIdParam(request.params.id);
      const payload = parseWithSchema(UpdateConfirmationRequestSchema, request.body);
      const confirmation = this.service.updateConfirmation(id, payload);
      if (!confirmation) {
        throw new NotFoundError('Confirmation not found');
      }
      return confirmation;
    });
  }

  async deleteConfirmation(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    return handleRequest(reply, () => {
      const id = parseIdParam(request.params.id);
      const success = this.service.deleteConfirmation(id);
      if (!success) {
        throw new NotFoundError('Confirmation not found');
      }
      return null;
    }, 204);
  }

  async getConfirmationsByChangeRequest(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    return handleRequest(reply, () => {
      const changeRequestId = parseIdParam(request.params.changeId, 'changeId');
      return this.service.getConfirmationsByChangeRequest(changeRequestId);
    });
  }
}
