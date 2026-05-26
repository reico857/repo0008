import { FastifyReply, FastifyRequest } from 'fastify';
import { MetricService } from '../services/metric.service';
import { CreateMetricRequestSchema, UpdateMetricRequestSchema } from '../schemas/metric.schema';
import { ok, created, noContent, notFound, badRequest, parseBody } from './response';

export class MetricController {
  private service = new MetricService();

  async listMetrics(_request: FastifyRequest, reply: FastifyReply) {
    return ok(reply, this.service.listMetrics());
  }

  async getMetric(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const metric = this.service.getMetric(id);
    if (!metric) return notFound(reply, 'Metric not found');
    return ok(reply, metric);
  }

  async createMetric(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = parseBody(reply, CreateMetricRequestSchema, request.body);
    if (!parsed.success) return;
    return created(reply, this.service.createMetric(parsed.data));
  }

  async updateMetric(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const parsed = parseBody(reply, UpdateMetricRequestSchema, request.body);
    if (!parsed.success) return;
    const metric = this.service.updateMetric(id, parsed.data);
    if (!metric) return notFound(reply, 'Metric not found');
    return ok(reply, metric);
  }

  async deleteMetric(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    if (!this.service.deleteMetric(id)) return notFound(reply, 'Metric not found');
    return noContent(reply);
  }

  async listVersions(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    return ok(reply, this.service.getVersions(id));
  }

  async createVersion(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const body = request.body as Record<string, unknown>;
    if (!body.version || !body.formula) {
      return badRequest(reply, 'version and formula are required');
    }
    try {
      const version = this.service.createVersion(id, String(body.version), String(body.formula), String(body.changeLog || ''));
      return created(reply, version);
    } catch (err) {
      return notFound(reply, String(err));
    }
  }
}