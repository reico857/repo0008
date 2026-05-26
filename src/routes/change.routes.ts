import { FastifyInstance } from 'fastify';
import { ChangeController } from '../controllers/change.controller';

export async function changeRoutes(fastify: FastifyInstance) {
  const controller = new ChangeController();

  fastify.get('/', controller.listChanges.bind(controller));
  fastify.get('/:id', controller.getChange.bind(controller));
  fastify.post('/', controller.createChange.bind(controller));
  fastify.patch('/:id', controller.updateChange.bind(controller));
  fastify.delete('/:id', controller.deleteChange.bind(controller));
}
