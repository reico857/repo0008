import { FastifyReply, FastifyRequest } from 'fastify';
import { ImpactService } from '../services/impact.service';
import { ImpactScanRequestSchema } from '../schemas/change.schema';
import {
  sendSuccess,
  sendError,
  validateRequest,
  NotFoundError,
} from '../utils/controller';

export class ImpactController {
  private service = new ImpactService();

  async scanImpact(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const validation = validateRequest(ImpactScanRequestSchema, request.body);
    if (!validation.success) {
      return sendError(reply, new Error('Invalid request body'));
    }
    try {
      const result = await this.service.scanImpact(
        validation.data.changeRequestId,
        validation.data.maxDepth
      );
      return sendSuccess(reply, result);
    } catch (err) {
      return sendError(reply, new NotFoundError(String(err)));
    }
  }

  async getImpactResults(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    const changeRequestId = Number(request.params.changeId);
    const results = this.service.getImpactResults(changeRequestId);
    return sendSuccess(reply, results);
  }

  async getRiskScore(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    const changeRequestId = Number(request.params.changeId);
    try {
      const result = this.service.getRiskScore(changeRequestId);
      return sendSuccess(reply, result);
    } catch (err) {
      return sendError(reply, new NotFoundError(String(err)));
    }
  }
}
