import { LineageRepository } from '../repositories/lineage.repository';
import { EntityType, LineageEdge } from '../types';
import { buildLineagePath } from '../utils/lineage';
import { CreateLineageEdgeRequest } from '../schemas/lineage.schema';

export class LineageService {
  private repo = new LineageRepository();

  listEdges(): LineageEdge[] {
    return this.repo.findAll();
  }

  getEdge(id: number): LineageEdge | undefined {
    return this.repo.findById(id);
  }

  createEdge(data: CreateLineageEdgeRequest): LineageEdge {
    return this.repo.create(data);
  }

  deleteEdge(id: number): boolean {
    return this.repo.delete(id);
  }

  getDownstream(type: EntityType, id: number): LineageEdge[] {
    return this.repo.findBySource(type, id);
  }

  getUpstream(type: EntityType, id: number): LineageEdge[] {
    return this.repo.findByTarget(type, id);
  }

  getRelatedEdges(type: EntityType, id: number): LineageEdge[] {
    return this.repo.findBySourceOrTarget(type, id);
  }

  getImpactGraph(startType: EntityType, startId: number): Map<string, { depth: number; path: string }> {
    const allEdges = this.repo.findAll();
    return buildLineagePath(allEdges, startId, startType);
  }
}
