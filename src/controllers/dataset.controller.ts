import { FastifyReply, FastifyRequest } from 'fastify';
import { DatasetService } from '../services/dataset.service';
import { CreateDatasetFieldRequestSchema, UpdateDatasetFieldRequestSchema } from '../schemas/dataset.schema';

export class DatasetController {
  private service = new DatasetService();

  async listFields(request: FastifyRequest, reply: FastifyReply) {
    const fields = this.service.listFields();
    return reply.send({ data: fields });
  }

  async getField(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const field = this.service.getField(id);
    if (!field) {
      return reply.status(404).send({ error: 'Dataset field not found' });
    }
    return reply.send({ data: field });
  }

  async createField(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = CreateDatasetFieldRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid request body', details: parsed.error.format() });
    }
    const field = this.service.createField(parsed.data);
    return reply.status(201).send({ data: field });
  }

  async updateField(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const parsed = UpdateDatasetFieldRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid request body', details: parsed.error.format() });
    }
    const field = this.service.updateField(id, parsed.data);
    if (!field) {
      return reply.status(404).send({ error: 'Dataset field not found' });
    }
    return reply.send({ data: field });
  }

  async deleteField(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const success = this.service.deleteField(id);
    if (!success) {
      return reply.status(404).send({ error: 'Dataset field not found' });
    }
    return reply.status(204).send();
  }
}
