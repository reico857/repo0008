import { FastifyReply, FastifyRequest } from 'fastify';
import { MetricService } from '../services/metric.service';
import { CreateMetricRequestSchema, UpdateMetricRequestSchema } from '../schemas/metric.schema';
import { sendSuccess, sendError, validateBody, parseId } from '../utils/api';

export class MetricController {
  private service = new MetricService();

  async listMetrics(request: FastifyRequest, reply: FastifyReply) {
    const metrics = this.service.listMetrics();
    return sendSuccess(reply, metrics);
  }

  async getMetric(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const metric = this.service.getMetric(id);
    if (!metric) return sendError(reply, 'Metric not found', 404);
    
    return sendSuccess(reply, metric);
  }

  async createMetric(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const data = validateBody(reply, CreateMetricRequestSchema, request.body);
    if (!data) return;

    const metric = this.service.createMetric(data);
    return sendSuccess(reply, metric, 201);
  }

  async updateMetric(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const data = validateBody(reply, UpdateMetricRequestSchema, request.body);
    if (!data) return;

    const metric = this.service.updateMetric(id, data);
    if (!metric) return sendError(reply, 'Metric not found', 404);
    
    return sendSuccess(reply, metric);
  }

  async deleteMetric(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const success = this.service.deleteMetric(id);
    if (!success) return sendError(reply, 'Metric not found', 404);
    
    return reply.status(204).send();
  }

  async listVersions(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const versions = this.service.getVersions(id);
    return sendSuccess(reply, versions);
  }

  async createVersion(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const body = request.body as Record<string, unknown>;
    if (!body.version || !body.formula) {
      return sendError(reply, 'version and formula are required', 400);
    }
    try {
      const version = this.service.createVersion(id, String(body.version), String(body.formula), String(body.changeLog || ''));
      return sendSuccess(reply, version, 201);
    } catch (err) {
      return sendError(reply, String(err), 404);
    }
  }
}
