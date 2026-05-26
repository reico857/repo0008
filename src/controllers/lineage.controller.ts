import { FastifyReply, FastifyRequest } from 'fastify';
import { LineageService } from '../services/lineage.service';
import { CreateLineageEdgeRequestSchema } from '../schemas/lineage.schema';
import { sendSuccess, sendError, validateBody, parseId } from '../utils/api';

export class LineageController {
  private service = new LineageService();

  async listEdges(request: FastifyRequest, reply: FastifyReply) {
    const edges = this.service.listEdges();
    return sendSuccess(reply, edges);
  }

  async getEdge(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const edge = this.service.getEdge(id);
    if (!edge) return sendError(reply, 'Lineage edge not found', 404);
    
    return sendSuccess(reply, edge);
  }

  async createEdge(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const data = validateBody(reply, CreateLineageEdgeRequestSchema, request.body);
    if (!data) return;

    const edge = this.service.createEdge(data);
    return sendSuccess(reply, edge, 201);
  }

  async deleteEdge(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = parseId(request.params);
    if (!id) return sendError(reply, 'Invalid ID format', 400);

    const success = this.service.deleteEdge(id);
    if (!success) return sendError(reply, 'Lineage edge not found', 404);
    
    return reply.status(204).send();
  }

  async getDownstream(request: FastifyRequest<{ Params: { type: string; id: string } }>, reply: FastifyReply) {
    const { type, id } = request.params;
    const numId = Number(id);
    if (isNaN(numId)) return sendError(reply, 'Invalid ID format', 400);

    const edges = this.service.getDownstream(type, numId);
    return sendSuccess(reply, edges);
  }

  async getUpstream(request: FastifyRequest<{ Params: { type: string; id: string } }>, reply: FastifyReply) {
    const { type, id } = request.params;
    const numId = Number(id);
    if (isNaN(numId)) return sendError(reply, 'Invalid ID format', 400);

    const edges = this.service.getUpstream(type, numId);
    return sendSuccess(reply, edges);
  }

  async getImpactGraph(request: FastifyRequest<{ Params: { type: string; id: string } }>, reply: FastifyReply) {
    const { type, id } = request.params;
    const numId = Number(id);
    if (isNaN(numId)) return sendError(reply, 'Invalid ID format', 400);

    const graph = this.service.getImpactGraph(type, numId);
    const entries = Array.from(graph.entries()).map(([key, value]) => ({ key, ...value }));
    return sendSuccess(reply, entries);
  }
}
