import { FastifyReply, FastifyRequest } from 'fastify';
import { LineageService } from '../services/lineage.service';
import { CreateLineageEdgeRequestSchema } from '../schemas/lineage.schema';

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

  async getImpactGraph(request: FastifyRequest<{ Params: { type: string; id: string }, Querystring: { direction?: string, maxDepth?: string } }>, reply: FastifyReply) {
    const type = request.params.type;
    const id = Number(request.params.id);
    
    let direction: 'upstream' | 'downstream' | 'both' = 'downstream';
    if (request.query.direction === 'upstream' || request.query.direction === 'both') {
      direction = request.query.direction;
    }

    let maxDepth = 10;
    if (request.query.maxDepth) {
      const parsedDepth = parseInt(request.query.maxDepth, 10);
      if (!isNaN(parsedDepth) && parsedDepth > 0) {
        maxDepth = parsedDepth;
      }
    }

    const graph = this.service.getGraph(type, id, direction, maxDepth);
    const entries = Array.from(graph.legacyPaths.entries()).map(([key, value]) => ({ key, ...value }));
    
    return reply.send({
      data: entries, // backward compatibility
      nodes: graph.nodes,
      edges: graph.edges,
      startNode: graph.startNode,
      direction: graph.direction,
      maxDepth: graph.maxDepth,
      truncated: graph.truncated,
      cycleDetected: graph.cycleDetected
    });
  }
}
