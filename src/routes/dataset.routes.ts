import { FastifyInstance } from 'fastify';
import { DatasetController } from '../controllers/dataset.controller';

export async function datasetRoutes(fastify: FastifyInstance) {
  const controller = new DatasetController();

  fastify.get('/', controller.listFields.bind(controller));
  fastify.get('/:id', controller.getField.bind(controller));
  fastify.post('/', controller.createField.bind(controller));
  fastify.patch('/:id', controller.updateField.bind(controller));
  fastify.delete('/:id', controller.deleteField.bind(controller));
}
