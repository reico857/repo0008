import { FastifyReply, FastifyRequest } from 'fastify';
import { ImpactService } from '../services/impact.service';
import { ImpactScanRequestSchema } from '../schemas/change.schema';
import { sendSuccess, sendError, sendValidationError, AppError } from '../utils/response';

export class ImpactController {
  private service = new ImpactService();

  async scanImpact(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = ImpactScanRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendValidationError(reply, parsed.error);
    }
    try {
      const result = await this.service.scanImpact(parsed.data.changeRequestId, parsed.data.maxDepth);
      return sendSuccess(reply, result);
    } catch (err) {
      if (err instanceof AppError) {
        return sendError(reply, err);
      }
      throw err;
    }
  }

  async getImpactResults(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    const changeRequestId = Number(request.params.changeId);
    if (isNaN(changeRequestId)) {
      return sendError(reply, new AppError(400, 'Invalid changeId parameter'));
    }
    const results = this.service.getImpactResults(changeRequestId);
    return sendSuccess(reply, results);
  }

  async getRiskScore(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    const changeRequestId = Number(request.params.changeId);
    if (isNaN(changeRequestId)) {
      return sendError(reply, new AppError(400, 'Invalid changeId parameter'));
    }
    try {
      const result = this.service.getRiskScore(changeRequestId);
      return sendSuccess(reply, result);
    } catch (err) {
      if (err instanceof AppError) {
        return sendError(reply, err);
      }
      throw err;
    }
  }
}