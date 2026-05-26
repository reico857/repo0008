import { FastifyReply, FastifyRequest } from 'fastify';
import { ReportService } from '../services/report.service';
import { CreateReportRequestSchema, UpdateReportRequestSchema } from '../schemas/report.schema';
import {
  sendSuccess,
  sendError,
  validateRequest,
  NotFoundError,
} from '../utils/controller';

export class ReportController {
  private service = new ReportService();

  async listReports(_request: FastifyRequest, reply: FastifyReply) {
    const reports = this.service.listReports();
    return sendSuccess(reply, reports);
  }

  async getReport(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const report = this.service.getReport(id);
    if (!report) {
      return sendError(reply, new NotFoundError('Report not found'));
    }
    return sendSuccess(reply, report);
  }

  async createReport(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const validation = validateRequest(CreateReportRequestSchema, request.body);
    if (!validation.success) {
      return sendError(reply, new Error('Invalid request body'));
    }
    const data = validation.data;
    const report = this.service.createReport({
      ...data,
      status: data.status || 'active',
    });
    return sendSuccess(reply, report, 201);
  }

  async updateReport(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const validation = validateRequest(UpdateReportRequestSchema, request.body);
    if (!validation.success) {
      return sendError(reply, new Error('Invalid request body'));
    }

    const report = this.service.updateReport(id, validation.data);
    if (!report) {
      return sendError(reply, new NotFoundError('Report not found'));
    }
    return sendSuccess(reply, report);
  }

  async deleteReport(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const success = this.service.deleteReport(id);
    if (!success) {
      return sendError(reply, new NotFoundError('Report not found'));
    }
    return reply.status(204).send();
  }
}
