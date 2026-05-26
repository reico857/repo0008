import { FastifyReply, FastifyRequest } from 'fastify';
import { ImpactService } from '../services/impact.service';
import { ImpactScanRequestSchema } from '../schemas/change.schema';

export class ImpactController {
  private service = new ImpactService();

  async scanImpact(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = ImpactScanRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid request body', details: parsed.error.format() });
    }
    try {
      const result = await this.service.scanImpact(parsed.data.changeRequestId, parsed.data.maxDepth);
      return reply.send({ data: result });
    } catch (err) {
      return reply.status(404).send({ error: String(err) });
    }
  }

  async getImpactResults(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    const changeRequestId = Number(request.params.changeId);
    const results = this.service.getImpactResults(changeRequestId);
    return reply.send({ data: results });
  }

  async getRiskScore(request: FastifyRequest<{ Params: { changeId: string } }>, reply: FastifyReply) {
    const changeRequestId = Number(request.params.changeId);
    try {
      const result = this.service.getRiskScore(changeRequestId);
      return reply.send({ data: result });
    } catch (err) {
      return reply.status(404).send({ error: String(err) });
    }
  }
}
