import { FastifyReply, FastifyRequest } from 'fastify';
import { DatasetService } from '../services/dataset.service';
import { CreateDatasetFieldRequestSchema, UpdateDatasetFieldRequestSchema } from '../schemas/dataset.schema';
import {
  sendSuccess,
  sendError,
  validateRequest,
  NotFoundError,
} from '../utils/controller';

export class DatasetController {
  private service = new DatasetService();

  async listFields(_request: FastifyRequest, reply: FastifyReply) {
    const fields = this.service.listFields();
    return sendSuccess(reply, fields);
  }

  async getField(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const field = this.service.getField(id);
    if (!field) {
      return sendError(reply, new NotFoundError('Dataset field not found'));
    }
    return sendSuccess(reply, field);
  }

  async createField(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const validation = validateRequest(CreateDatasetFieldRequestSchema, request.body);
    if (!validation.success) {
      return sendError(reply, new Error('Invalid request body'));
    }
    const field = this.service.createField(validation.data);
    return sendSuccess(reply, field, 201);
  }

  async updateField(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const validation = validateRequest(UpdateDatasetFieldRequestSchema, request.body);
    if (!validation.success) {
      return sendError(reply, new Error('Invalid request body'));
    }
    const field = this.service.updateField(id, validation.data);
    if (!field) {
      return sendError(reply, new NotFoundError('Dataset field not found'));
    }
    return sendSuccess(reply, field);
  }

  async deleteField(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const success = this.service.deleteField(id);
    if (!success) {
      return sendError(reply, new NotFoundError('Dataset field not found'));
    }
    return reply.status(204).send();
  }
}
