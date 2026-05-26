import { FastifyReply, FastifyRequest } from 'fastify';
import { MetricService } from '../services/metric.service';
import { CreateMetricRequestSchema, UpdateMetricRequestSchema } from '../schemas/metric.schema';
import {
  sendSuccess,
  sendError,
  validateRequest,
  NotFoundError,
} from '../utils/controller';

export class MetricController {
  private service = new MetricService();

  async listMetrics(_request: FastifyRequest, reply: FastifyReply) {
    const metrics = this.service.listMetrics();
    return sendSuccess(reply, metrics);
  }

  async getMetric(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const metric = this.service.getMetric(id);
    if (!metric) {
      return sendError(reply, new NotFoundError('Metric not found'));
    }
    return sendSuccess(reply, metric);
  }

  async createMetric(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const validation = validateRequest(CreateMetricRequestSchema, request.body);
    if (!validation.success) {
      return sendError(reply, new Error('Invalid request body'));
    }
    const metric = this.service.createMetric(validation.data);
    return sendSuccess(reply, metric, 201);
  }

  async updateMetric(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const validation = validateRequest(UpdateMetricRequestSchema, request.body);
    if (!validation.success) {
      return sendError(reply, new Error('Invalid request body'));
    }
    const metric = this.service.updateMetric(id, validation.data);
    if (!metric) {
      return sendError(reply, new NotFoundError('Metric not found'));
    }
    return sendSuccess(reply, metric);
  }

  async deleteMetric(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const success = this.service.deleteMetric(id);
    if (!success) {
      return sendError(reply, new NotFoundError('Metric not found'));
    }
    return reply.status(204).send();
  }

  async listVersions(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const versions = this.service.getVersions(id);
    return sendSuccess(reply, versions);
  }

  async createVersion(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const body = request.body as Record<string, unknown>;
    if (!body.version || !body.formula) {
      return sendError(reply, new Error('version and formula are required'));
    }
    try {
      const version = this.service.createVersion(
        id,
        String(body.version),
        String(body.formula),
        String(body.changeLog || '')
      );
      return sendSuccess(reply, version, 201);
    } catch (err) {
      return sendError(reply, new NotFoundError(String(err)));
    }
  }
}
