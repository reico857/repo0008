import { FastifyReply, FastifyRequest } from 'fastify';
import { ReportService } from '../services/report.service';
import { CreateReportRequestSchema, UpdateReportRequestSchema } from '../schemas/report.schema';
import { ok, created, noContent, notFound, parseBody } from './response';

export class ReportController {
  private service = new ReportService();

  async listReports(_request: FastifyRequest, reply: FastifyReply) {
    return ok(reply, this.service.listReports());
  }

  async getReport(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const report = this.service.getReport(id);
    if (!report) return notFound(reply, 'Report not found');
    return ok(reply, report);
  }

  async createReport(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = parseBody(reply, CreateReportRequestSchema, request.body);
    if (!parsed.success) return;
    const report = this.service.createReport({
      ...parsed.data,
      status: parsed.data.status || 'active',
    });
    return created(reply, report);
  }

  async updateReport(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const parsed = parseBody(reply, UpdateReportRequestSchema, request.body);
    if (!parsed.success) return;
    const report = this.service.updateReport(id, parsed.data);
    if (!report) return notFound(reply, 'Report not found');
    return ok(reply, report);
  }

  async deleteReport(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    if (!this.service.deleteReport(id)) return notFound(reply, 'Report not found');
    return noContent(reply);
  }
}