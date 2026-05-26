import { FastifyReply, FastifyRequest } from 'fastify';
import { ImpactService } from '../services/impact.service';
import { ImpactScanRequestSchema } from '../schemas/change.schema';
import { handleRequest, parseIdParam, parseWithSchema } from './http';

export class ImpactController {
  private service = new ImpactService();

  async scanImpact(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    return handleRequest(reply, async () => {
      const payload = parseWithSchema(ImpactScanRequestSchema, request.body);
      return this.service.scanImpact(payload.changeRequestId, payload.maxDepth);
    });
  }

  async getImpactResults(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    return handleRequest(reply, () => {
      const changeRequestId = parseIdParam(request.params.changeId, 'changeId');
      return this.service.getImpactResults(changeRequestId);
    });
  }

  async getRiskScore(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    return handleRequest(reply, () => {
      const changeRequestId = parseIdParam(request.params.changeId, 'changeId');
      return this.service.getRiskScore(changeRequestId);
    });
  }
}
