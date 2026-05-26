import { FastifyReply, FastifyRequest } from 'fastify';
import { LineageService } from '../services/lineage.service';
import { CreateLineageEdgeRequestSchema } from '../schemas/lineage.schema';
import { sendSuccess, sendNoContent, sendError, sendValidationError, AppError } from '../utils/response';

export class LineageController {
  private service = new LineageService();

  async listEdges(request: FastifyRequest, reply: FastifyReply) {
    const edges = this.service.listEdges();
    return sendSuccess(reply, edges);
  }

  async getEdge(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    if (isNaN(id)) {
      return sendError(reply, new AppError(400, 'Invalid id parameter'));
    }
    try {
      const edge = this.service.getEdge(id);
      return sendSuccess(reply, edge);
    } catch (err) {
      if (err instanceof AppError) {
        return sendError(reply, err);
      }
      throw err;
    }
  }

  async createEdge(request: FastifyRequest<{ Body: unknown }>, reply: FastifyReply) {
    const parsed = CreateLineageEdgeRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendValidationError(reply, parsed.error);
    }
    const edge = this.service.createEdge(parsed.data);
    return sendSuccess(reply, edge, 201);
  }

  async deleteEdge(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    const id = Number(request.params.id);
    if (isNaN(id)) {
      return sendError(reply, new AppError(400, 'Invalid id parameter'));
    }
    try {
      this.service.deleteEdge(id);
      return sendNoContent(reply);
    } catch (err) {
      if (err instanceof AppError) {
        return sendError(reply, err);
      }
      throw err;
    }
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