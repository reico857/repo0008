import { FastifyReply, FastifyRequest } from 'fastify';
import { LineageService } from '../services/lineage.service';
import { CreateLineageEdgeRequestSchema, LineageGraphQuerySchema } from '../schemas/lineage.schema';
import { EntityType, GraphDirection } from '../types';

export class LineageController {
  private service = new LineageService();

  async listEdges(request: FastifyRequest, reply: FastifyReply) {
    const edges = this.service.listEdges();
    return reply.send({ data: edges });
  }

  async getEdge(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const edge = this.service.getEdge(id);
    if (!edge) {
      return reply.status(404).send({ error: 'Lineage edge not found' });
    }
    return reply.send({ data: edge });
  }

  async createEdge(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = CreateLineageEdgeRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid request body', details: parsed.error.format() });
    }
    const edge = this.service.createEdge(parsed.data);
    return reply.status(201).send({ data: edge });
  }

  async deleteEdge(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    const success = this.service.deleteEdge(id);
    if (!success) {
      return reply.status(404).send({ error: 'Lineage edge not found' });
    }
    return reply.status(204).send();
  }

  async getDownstream(request: FastifyRequest<{ Params: { type: string; id: string } }>, reply: FastifyReply) {
    const type = request.params.type;
    const id = Number(request.params.id);
    const edges = this.service.getDownstream(type, id);
    return reply.send({ data: edges });
  }

  async getUpstream(request: FastifyRequest<{ Params: { type: string; id: string } }>, reply: FastifyReply) {
    const type = request.params.type;
    const id = Number(request.params.id);
    const edges = this.service.getUpstream(type, id);
    return reply.send({ data: edges });
  }

  async getImpactGraph(
    request: FastifyRequest<{
      Params: { type: string; id: string };
      Querystring: { direction?: string; maxDepth?: string };
    }>,
    reply: FastifyReply
  ) {
    const type = request.params.type as EntityType;
    const id = Number(request.params.id);

    const parsed = LineageGraphQuerySchema.safeParse({
      direction: request.query.direction,
      maxDepth: request.query.maxDepth,
    });

    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid query parameters', details: parsed.error.format() });
    }

    const { direction, maxDepth } = parsed.data;
    const graph = this.service.getLineageGraph(type, id, direction as GraphDirection, maxDepth);
    return reply.send({ data: graph });
  }
}
