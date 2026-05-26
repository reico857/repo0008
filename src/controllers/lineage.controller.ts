import { FastifyReply, FastifyRequest } from 'fastify';
import { LineageService } from '../services/lineage.service';
import { CreateLineageEdgeRequestSchema } from '../schemas/lineage.schema';
import {
  sendSuccess,
  sendError,
  validateRequest,
  NotFoundError,
} from '../utils/controller';

export class LineageController {
  private service = new LineageService();

  async listEdges(_request: FastifyRequest, reply: FastifyReply) {
    const edges = this.service.listEdges();
    return sendSuccess(reply, edges);
  }

  async getEdge(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const edge = this.service.getEdge(id);
    if (!edge) {
      return sendError(reply, new NotFoundError('Lineage edge not found'));
    }
    return sendSuccess(reply, edge);
  }

  async createEdge(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const validation = validateRequest(CreateLineageEdgeRequestSchema, request.body);
    if (!validation.success) {
      return sendError(reply, new Error('Invalid request body'));
    }
    const edge = this.service.createEdge(validation.data);
    return sendSuccess(reply, edge, 201);
  }

  async deleteEdge(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const success = this.service.deleteEdge(id);
    if (!success) {
      return sendError(reply, new NotFoundError('Lineage edge not found'));
    }
    return reply.status(204).send();
  }

  async getDownstream(request: FastifyRequest<{ Params: { type: string; id: string } }>, reply: FastifyReply) {
    const type = request.params.type;
    const id = Number(request.params.id);
    const edges = this.service.getDownstream(type, id);
    return sendSuccess(reply, edges);
  }

  async getUpstream(request: FastifyRequest<{ Params: { type: string; id: string } }>, reply: FastifyReply) {
    const type = request.params.type;
    const id = Number(request.params.id);
    const edges = this.service.getUpstream(type, id);
    return sendSuccess(reply, edges);
  }

  async getImpactGraph(request: FastifyRequest<{ Params: { type: string; id: string } }>, reply: FastifyReply) {
    const type = request.params.type;
    const id = Number(request.params.id);
    const graph = this.service.getImpactGraph(type, id);
    const entries = Array.from(graph.entries()).map(([key, value]) => ({ key, ...value }));
    return sendSuccess(reply, entries);
  }
}
