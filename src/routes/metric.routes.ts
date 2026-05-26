import { FastifyInstance } from 'fastify';
import { MetricController } from '../controllers/metric.controller';

export async function metricRoutes(fastify: FastifyInstance) {
  const controller = new MetricController();

  fastify.get('/', controller.listMetrics.bind(controller));
  fastify.get('/:id', controller.getMetric.bind(controller));
  fastify.post('/', controller.createMetric.bind(controller));
  fastify.patch('/:id', controller.updateMetric.bind(controller));
  fastify.delete('/:id', controller.deleteMetric.bind(controller));
  fastify.get('/:id/versions', controller.listVersions.bind(controller));
  fastify.post('/:id/versions', controller.createVersion.bind(controller));
}
