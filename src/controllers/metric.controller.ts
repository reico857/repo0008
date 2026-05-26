import { FastifyReply, FastifyRequest } from 'fastify';
import { MetricService } from '../services/metric.service';
import { CreateMetricRequestSchema, UpdateMetricRequestSchema } from '../schemas/metric.schema';

export class MetricController {
  private service = new MetricService();

  async listMetrics(request: FastifyRequest, reply: FastifyReply) {
    const metrics = this.service.listMetrics();
    return reply.send({ data: metrics });
  }

  async getMetric(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const metric = this.service.getMetric(id);
    if (!metric) {
      return reply.status(404).send({ error: 'Metric not found' });
    }
    return reply.send({ data: metric });
  }

  async createMetric(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = CreateMetricRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid request body', details: parsed.error.format() });
    }
    const metric = this.service.createMetric(parsed.data);
    return reply.status(201).send({ data: metric });
  }

  async updateMetric(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const parsed = UpdateMetricRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid request body', details: parsed.error.format() });
    }
    const metric = this.service.updateMetric(id, parsed.data);
    if (!metric) {
      return reply.status(404).send({ error: 'Metric not found' });
    }
    return reply.send({ data: metric });
  }

  async deleteMetric(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const success = this.service.deleteMetric(id);
    if (!success) {
      return reply.status(404).send({ error: 'Metric not found' });
    }
    return reply.status(204).send();
  }

  async listVersions(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const versions = this.service.getVersions(id);
    return reply.send({ data: versions });
  }

  async createVersion(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const body = request.body as Record<string, unknown>;
    if (!body.version || !body.formula) {
      return reply.status(400).send({ error: 'version and formula are required' });
    }
    try {
      const version = this.service.createVersion(id, String(body.version), String(body.formula), String(body.changeLog || ''));
      return reply.status(201).send({ data: version });
    } catch (err) {
      return reply.status(404).send({ error: String(err) });
    }
  }
}
