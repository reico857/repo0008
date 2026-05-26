import { FastifyReply, FastifyRequest } from 'fastify';
import { ImpactService } from '../services/impact.service';
import { ImpactScanRequestSchema } from '../schemas/change.schema';
import { sendSuccess, sendError, validateBody } from '../utils/api';

export class ImpactController {
  private service = new ImpactService();

  async scanImpact(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const data = validateBody(reply, ImpactScanRequestSchema, request.body);
    if (!data) return;

    try {
      const result = await this.service.scanImpact(data.changeRequestId, data.maxDepth);
      return sendSuccess(reply, result);
    } catch (err) {
      return sendError(reply, String(err), 404);
    }
  }

  async getImpactResults(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    const changeRequestId = Number(request.params.changeId);
    if (isNaN(changeRequestId)) return sendError(reply, 'Invalid ID format', 400);

    const results = this.service.getImpactResults(changeRequestId);
    return sendSuccess(reply, results);
  }

  async getRiskScore(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    const changeRequestId = Number(request.params.changeId);
    if (isNaN(changeRequestId)) return sendError(reply, 'Invalid ID format', 400);

    try {
      const result = this.service.getRiskScore(changeRequestId);
      return sendSuccess(reply, result);
    } catch (err) {
      return sendError(reply, String(err), 404);
    }
  }
}
