import { FastifyReply, FastifyRequest } from 'fastify';
import { DatasetService } from '../services/dataset.service';
import { CreateDatasetFieldRequestSchema, UpdateDatasetFieldRequestSchema } from '../schemas/dataset.schema';
import { sendSuccess, sendError, validateBody, parseId } from '../utils/api';

export class DatasetController {
  private service = new DatasetService();

  async listFields(request: FastifyRequest, reply: FastifyReply) {
    const fields = this.service.listFields();
    return sendSuccess(reply, fields);
  }

  async getField(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const field = this.service.getField(id);
    if (!field) return sendError(reply, 'Dataset field not found', 404);
    
    return sendSuccess(reply, field);
  }

  async createField(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const data = validateBody(reply, CreateDatasetFieldRequestSchema, request.body);
    if (!data) return;

    const field = this.service.createField(data);
    return sendSuccess(reply, field, 201);
  }

  async updateField(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const data = validateBody(reply, UpdateDatasetFieldRequestSchema, request.body);
    if (!data) return;

    const field = this.service.updateField(id, data);
    if (!field) return sendError(reply, 'Dataset field not found', 404);
    
    return sendSuccess(reply, field);
  }

  async deleteField(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const success = this.service.deleteField(id);
    if (!success) return sendError(reply, 'Dataset field not found', 404);
    
    return reply.status(204).send();
  }
}
