import { LineageRepository } from '../repositories/lineage.repository';
import { MetricRepository } from '../repositories/metric.repository';
import { DatasetRepository } from '../repositories/dataset.repository';
import { ReportRepository } from '../repositories/report.repository';
import { LineageEdge, EntityType, GraphDirection, LineageGraphNode, LineageGraphResult } from '../types';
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

  getLineageGraph(startType: EntityType, startId: number, direction: GraphDirection, maxDepth: number): LineageGraphResult {
    const allEdges = this.repo.findAll();
    const { rawNodes, graphEdges, truncated, cycleDetected } = buildLineageGraph(
      allEdges,
      startType,
      startId,
      direction,
      maxDepth
    );

    const nodes: LineageGraphNode[] = rawNodes.map((raw) => {
      const meta = this.resolveNodeMeta(raw.type, raw.id);
      return {
        id: `${raw.type}:${raw.id}`,
        type: raw.type,
        entityId: raw.id,
        name: meta.name,
        depth: raw.depth,
        owner: meta.owner,
        priority: meta.priority,
      };
    });

    return {
      nodes,
      edges: graphEdges,
      startNode: `${startType}:${startId}`,
      direction,
      maxDepth,
      truncated,
      cycleDetected,
    };
  }

  private resolveNodeMeta(type: EntityType, id: number): { name: string; owner: string; priority: 'core' | 'internal' | 'test' | null } {
    switch (type) {
      case 'metric': {
        const metric = this.metricRepo.findById(id);
        return {
          name: metric?.name ?? `metric:${id}`,
          owner: metric?.owner ?? 'unknown',
          priority: metric?.priority ?? null,
        };
      }
      case 'dataset': {
        const field = this.datasetRepo.findById(id);
        return {
          name: field ? `${field.datasetName}.${field.fieldName}` : `dataset:${id}`,
          owner: field?.owner ?? 'unknown',
          priority: null,
        };
      }
      case 'report': {
        const report = this.reportRepo.findById(id);
        return {
          name: report?.name ?? `report:${id}`,
          owner: report?.owner ?? 'unknown',
          priority: report?.priority ?? null,
        };
      }
    }
  }
}
