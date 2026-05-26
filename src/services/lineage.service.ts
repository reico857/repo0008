import { LineageRepository } from '../repositories/lineage.repository';
import { MetricRepository } from '../repositories/metric.repository';
import { DatasetRepository } from '../repositories/dataset.repository';
import { ReportRepository } from '../repositories/report.repository';
import { LineageEdge, Direction, EntityType, LineageGraph } from '../types';
import { buildLineagePath, buildLineageGraph } from '../utils/lineage';

export class LineageService {
  private repo = new LineageRepository();
  private metricRepo = new MetricRepository();
  private datasetRepo = new DatasetRepository();
  private reportRepo = new ReportRepository();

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

  getLineageGraph(
    type: EntityType,
    id: number,
    direction: Direction,
    maxDepth: number
  ): LineageGraph {
    const allEdges = this.repo.findAll();

    const resolveNodeMeta = (entityType: EntityType, entityId: number) => {
      switch (entityType) {
        case 'metric': {
          const m = this.metricRepo.findById(entityId);
          return m ? { name: m.name, owner: m.owner, priority: m.priority } : null;
        }
        case 'dataset': {
          const d = this.datasetRepo.findById(entityId);
          return d ? { name: `${d.datasetName}.${d.fieldName}`, owner: d.owner } : null;
        }
        case 'report': {
          const r = this.reportRepo.findById(entityId);
          return r ? { name: r.name, owner: r.owner, priority: r.priority } : null;
        }
        default:
          return null;
      }
    };

    return buildLineageGraph(allEdges, type, id, direction, maxDepth, resolveNodeMeta);
  }
}
