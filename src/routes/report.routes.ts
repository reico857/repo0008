import { FastifyInstance } from 'fastify';
import { ReportController } from '../controllers/report.controller';

export async function reportRoutes(fastify: FastifyInstance) {
  const controller = new ReportController();

  fastify.get('/', controller.listReports.bind(controller));
  fastify.get('/:id', controller.getReport.bind(controller));
  fastify.post('/', controller.createReport.bind(controller));
  fastify.patch('/:id', controller.updateReport.bind(controller));
  fastify.delete('/:id', controller.deleteReport.bind(controller));
}
