import { FastifyReply, FastifyRequest } from 'fastify';
import { LineageService } from '../services/lineage.service';
import { CreateLineageEdgeRequestSchema } from '../schemas/lineage.schema';
import { handleRequest, parseEntityType, parseIdParam, parseWithSchema } from './http';
import { NotFoundError } from '../errors/app-error';

export class LineageController {
  private service = new LineageService();

  async listEdges(request: FastifyRequest, reply: FastifyReply) {
    return handleRequest(reply, () => this.service.listEdges());
  }

  async getEdge(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    return handleRequest(reply, () => {
      const id = parseIdParam(request.params.id);
      const edge = this.service.getEdge(id);
      if (!edge) {
        throw new NotFoundError('Lineage edge not found');
      }
      return edge;
    });
  }

  async createEdge(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    return handleRequest(
      reply,
      () => {
        const payload = parseWithSchema(CreateLineageEdgeRequestSchema, request.body);
        return this.service.createEdge(payload);
      },
      201,
    );
  }

  async deleteEdge(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    return handleRequest(reply, () => {
      const id = parseIdParam(request.params.id);
      const success = this.service.deleteEdge(id);
      if (!success) {
        throw new NotFoundError('Lineage edge not found');
      }
      return null;
    }, 204);
  }

  async getDownstream(request: FastifyRequest<{ Params: { type: string; id: string } }>, reply: FastifyReply) {
    return handleRequest(reply, () => {
      const type = parseEntityType(request.params.type);
      const id = parseIdParam(request.params.id);
      return this.service.getDownstream(type, id);
    });
  }

  async getUpstream(request: FastifyRequest<{ Params: { type: string; id: string } }>, reply: FastifyReply) {
    return handleRequest(reply, () => {
      const type = parseEntityType(request.params.type);
      const id = parseIdParam(request.params.id);
      return this.service.getUpstream(type, id);
    });
  }

  async getImpactGraph(request: FastifyRequest<{ Params: { type: string; id: string } }>, reply: FastifyReply) {
    return handleRequest(reply, () => {
      const type = parseEntityType(request.params.type);
      const id = parseIdParam(request.params.id);
      const graph = this.service.getImpactGraph(type, id);
      return Array.from(graph.entries()).map(([key, value]) => ({ key, ...value }));
    });
  }
}
