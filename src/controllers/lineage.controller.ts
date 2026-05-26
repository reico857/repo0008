import { FastifyReply, FastifyRequest } from 'fastify';
import { LineageService } from '../services/lineage.service';
import { CreateLineageEdgeRequestSchema, GraphQuerySchema } from '../schemas/lineage.schema';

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
    request: FastifyRequest<{ Params: { type: string; id: string }; Querystring: { direction?: string; maxDepth?: string } }>,
    reply: FastifyReply
  ) {
    const type = request.params.type as 'metric' | 'dataset' | 'report';
    const id = Number(request.params.id);

    const queryParsed = GraphQuerySchema.safeParse(request.query);
    const { direction, maxDepth } = queryParsed.success
      ? queryParsed.data
      : { direction: 'downstream' as const, maxDepth: 10 };

    const graph = this.service.getLineageGraph(type, id, direction, maxDepth);
    return reply.send({ data: graph });
  }
}
