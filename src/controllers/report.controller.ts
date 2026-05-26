import { FastifyReply, FastifyRequest } from 'fastify';
import { ReportService } from '../services/report.service';
import { CreateReportRequestSchema, UpdateReportRequestSchema } from '../schemas/report.schema';
import { sendSuccess, sendError, validateBody, parseId } from '../utils/api';

export class ReportController {
  private service = new ReportService();

  async listReports(request: FastifyRequest, reply: FastifyReply) {
    const reports = this.service.listReports();
    return sendSuccess(reply, reports);
  }

  async getReport(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const report = this.service.getReport(id);
    if (!report) return sendError(reply, 'Report not found', 404);
    
    return sendSuccess(reply, report);
  }

  async createReport(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const data = validateBody(reply, CreateReportRequestSchema, request.body);
    if (!data) return;

    const report = this.service.createReport({
      ...data,
      status: data.status || 'active',
    } as any);
    return sendSuccess(reply, report, 201);
  }

  async updateReport(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const data = validateBody(reply, UpdateReportRequestSchema, request.body);
    if (!data) return;

    const report = this.service.updateReport(id, data);
    if (!report) return sendError(reply, 'Report not found', 404);
    
    return sendSuccess(reply, report);
  }

  async deleteReport(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const success = this.service.deleteReport(id);
    if (!success) return sendError(reply, 'Report not found', 404);
    
    return reply.status(204).send();
  }
}
