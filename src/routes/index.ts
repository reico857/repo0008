import { FastifyInstance } from 'fastify';
import { metricRoutes } from './metric.routes';
import { datasetRoutes } from './dataset.routes';
import { reportRoutes } from './report.routes';
import { lineageRoutes } from './lineage.routes';
import { changeRoutes } from './change.routes';
import { impactRoutes } from './impact.routes';
import { confirmationRoutes } from './confirmation.routes';

export async function registerRoutes(fastify: FastifyInstance) {
  fastify.register(metricRoutes, { prefix: '/metrics' });
  fastify.register(datasetRoutes, { prefix: '/datasets' });
  fastify.register(reportRoutes, { prefix: '/reports' });
  fastify.register(lineageRoutes, { prefix: '/lineage' });
  fastify.register(changeRoutes, { prefix: '/changes' });
  fastify.register(impactRoutes, { prefix: '/impact' });
  fastify.register(confirmationRoutes, { prefix: '/confirmations' });
}
