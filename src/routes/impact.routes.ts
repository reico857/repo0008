import { FastifyInstance } from 'fastify';
import { ImpactController } from '../controllers/impact.controller';

export async function impactRoutes(fastify: FastifyInstance) {
  const controller = new ImpactController();

  fastify.post('/scan', controller.scanImpact.bind(controller));
  fastify.get('/:changeId/results', controller.getImpactResults.bind(controller));
  fastify.get('/:changeId/risk-score', controller.getRiskScore.bind(controller));
}
