import { FastifyReply, FastifyRequest } from 'fastify';
import { LineageService } from '../services/lineage.service';
import { CreateLineageEdgeRequestSchema } from '../schemas/lineage.schema';
import { ok, created, noContent, notFound, parseBody } from './response';

export class LineageController {
  private service = new LineageService();

  async listEdges(_request: FastifyRequest, reply: FastifyReply) {
    return ok(reply, this.service.listEdges());
  }

  async getEdge(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const edge = this.service.getEdge(id);
    if (!edge) return notFound(reply, 'Lineage edge not found');
    return ok(reply, edge);
  }

  async createEdge(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = parseBody(reply, CreateLineageEdgeRequestSchema, request.body);
    if (!parsed.success) return;
    return created(reply, this.service.createEdge(parsed.data));
  }

  async deleteEdge(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    if (!this.service.deleteEdge(id)) return notFound(reply, 'Lineage edge not found');
    return noContent(reply);
  }

  async getDownstream(request: FastifyRequest<{ Params: { type: string; id: string } }>, reply: FastifyReply) {
    const type = request.params.type;
    const id = Number(request.params.id);
    return ok(reply, this.service.getDownstream(type, id));
  }

  async getUpstream(request: FastifyRequest<{ Params: { type: string; id: string } }>, reply: FastifyReply) {
    const type = request.params.type;
    const id = Number(request.params.id);
    return ok(reply, this.service.getUpstream(type, id));
  }

  async getImpactGraph(request: FastifyRequest<{ Params: { type: string; id: string } }>, reply: FastifyReply) {
    const type = request.params.type;
    const id = Number(request.params.id);
    const graph = this.service.getImpactGraph(type, id);
    const entries = Array.from(graph.entries()).map(([key, value]) => ({ key, ...value }));
    return ok(reply, entries);
  }
}