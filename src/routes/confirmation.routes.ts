import { FastifyInstance } from 'fastify';
import { ConfirmationController } from '../controllers/confirmation.controller';

export async function confirmationRoutes(fastify: FastifyInstance) {
  const controller = new ConfirmationController();

  fastify.get('/', controller.listConfirmations.bind(controller));
  fastify.get('/:id', controller.getConfirmation.bind(controller));
  fastify.post('/', controller.createConfirmation.bind(controller));
  fastify.patch('/:id', controller.updateConfirmation.bind(controller));
  fastify.delete('/:id', controller.deleteConfirmation.bind(controller));
  fastify.get('/change-request/:changeId', controller.getConfirmationsByChangeRequest.bind(controller));
}
