import { FastifyReply, FastifyRequest } from 'fastify';
import { ImpactService } from '../services/impact.service';
import { ImpactScanRequestSchema } from '../schemas/change.schema';
import { ok, notFound, parseBody, serverError } from './response';

export class ImpactController {
  private service = new ImpactService();

  async scanImpact(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = parseBody(reply, ImpactScanRequestSchema, request.body);
    if (!parsed.success) return;
    try {
      const result = await this.service.scanImpact(parsed.data.changeRequestId, parsed.data.maxDepth);
      return ok(reply, result);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return notFound(reply, message);
    }
  }

  async getImpactResults(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    const changeRequestId = Number(request.params.changeId);
    return ok(reply, this.service.getImpactResults(changeRequestId));
  }

  async getRiskScore(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    const changeRequestId = Number(request.params.changeId);
    try {
      return ok(reply, this.service.getRiskScore(changeRequestId));
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return notFound(reply, message);
    }
  }
}