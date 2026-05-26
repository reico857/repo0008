import { LineageRepository } from '../repositories/lineage.repository';
import { LineageEdge } from '../types';
import { buildLineagePath } from '../utils/lineage';

export class LineageService {
  private repo = new LineageRepository();

  listEdges(): LineageEdge[] {
    return this.repo.findAll();
  }

  getEdge(id: number): LineageEdge | undefined {
    return this.repo.findById(id);
  }

  createEdge(data: Omit<LineageEdge, 'id' | 'createdAt'>): LineageEdge {
    return this.repo.create(data);
  }

  deleteEdge(id: number): boolean {
    return this.repo.delete(id);
  }

  getDownstream(type: string, id: number): LineageEdge[] {
    return this.repo.findBySource(type, id);
  }

  getUpstream(type: string, id: number): LineageEdge[] {
    return this.repo.findByTarget(type, id);
  }

  getRelatedEdges(type: string, id: number): LineageEdge[] {
    return this.repo.findBySourceOrTarget(type, id);
  }

  getImpactGraph(startType: string, startId: number): Map<string, { depth: number; path: string }> {
    const allEdges = this.repo.findAll();
    return buildLineagePath(allEdges, startId, startType);
  }
}
