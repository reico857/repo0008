import { FastifyReply, FastifyRequest } from 'fastify';
import { ReportService } from '../services/report.service';
import { CreateReportRequestSchema, UpdateReportRequestSchema } from '../schemas/report.schema';

export class ReportController {
  private service = new ReportService();

  async listReports(request: FastifyRequest, reply: FastifyReply) {
    const reports = this.service.listReports();
    return reply.send({ data: reports });
  }

  async getReport(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const report = this.service.getReport(id);
    if (!report) {
      return reply.status(404).send({ error: 'Report not found' });
    }
    return reply.send({ data: report });
  }

  async createReport(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = CreateReportRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid request body', details: parsed.error.format() });
    }
    const data = parsed.data;
    const report = this.service.createReport({
      ...data,
      status: data.status || 'active',
    } as any);
    return reply.status(201).send({ data: report });
  }

  async updateReport(request: FastifyRequest<{ Params: { id: string }; Body: unknown }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const parsed = UpdateReportRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid request body', details: parsed.error.format() });
    }
    const report = this.service.updateReport(id, parsed.data);
    if (!report) {
      return reply.status(404).send({ error: 'Report not found' });
    }
    return reply.send({ data: report });
  }

  async deleteReport(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const success = this.service.deleteReport(id);
    if (!success) {
      return reply.status(404).send({ error: 'Report not found' });
    }
    return reply.status(204).send();
  }
}
