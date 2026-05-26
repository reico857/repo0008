import { FastifyInstance } from 'fastify';
import { LineageController } from '../controllers/lineage.controller';

export async function lineageRoutes(fastify: FastifyInstance) {
  const controller = new LineageController();

  fastify.get('/', controller.listEdges.bind(controller));
  fastify.get('/:id', controller.getEdge.bind(controller));
  fastify.post('/', controller.createEdge.bind(controller));
  fastify.delete('/:id', controller.deleteEdge.bind(controller));
  fastify.get('/downstream/:type/:id', controller.getDownstream.bind(controller));
  fastify.get('/upstream/:type/:id', controller.getUpstream.bind(controller));
  fastify.get('/graph/:type/:id', controller.getImpactGraph.bind(controller));
}
