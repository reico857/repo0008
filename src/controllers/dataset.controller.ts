import { FastifyReply, FastifyRequest } from 'fastify';
import { DatasetService } from '../services/dataset.service';
import { CreateDatasetFieldRequestSchema, UpdateDatasetFieldRequestSchema } from '../schemas/dataset.schema';
import { ok, created, noContent, notFound, parseBody } from './response';

export class DatasetController {
  private service = new DatasetService();

  async listFields(_request: FastifyRequest, reply: FastifyReply) {
    return ok(reply, this.service.listFields());
  }

  async getField(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const field = this.service.getField(id);
    if (!field) return notFound(reply, 'Dataset field not found');
    return ok(reply, field);
  }

  async createField(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = parseBody(reply, CreateDatasetFieldRequestSchema, request.body);
    if (!parsed.success) return;
    return created(reply, this.service.createField(parsed.data));
  }

  async updateField(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const parsed = parseBody(reply, UpdateDatasetFieldRequestSchema, request.body);
    if (!parsed.success) return;
    const field = this.service.updateField(id, parsed.data);
    if (!field) return notFound(reply, 'Dataset field not found');
    return ok(reply, field);
  }

  async deleteField(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    if (!this.service.deleteField(id)) return notFound(reply, 'Dataset field not found');
    return noContent(reply);
  }
}