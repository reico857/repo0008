import { LineageRepository } from '../repositories/lineage.repository';
import { MetricRepository } from '../repositories/metric.repository';
import { DatasetRepository } from '../repositories/dataset.repository';
import { ReportRepository } from '../repositories/report.repository';
import { LineageEdge, LineageGraphResponse } from '../types';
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
    startType: 'metric' | 'dataset' | 'report',
    startId: number,
    direction: 'upstream' | 'downstream' | 'both',
    maxDepth: number
  ): LineageGraphResponse {
    const allEdges = this.repo.findAll();
    const result = buildLineageGraph(
      allEdges,
      startType,
      startId,
      direction,
      maxDepth,
      this.metricRepo,
      this.datasetRepo,
      this.reportRepo
    );

    return {
      nodes: result.nodes,
      edges: result.edges,
      startNode: { type: startType, id: startId },
      direction,
      maxDepth,
      truncated: result.truncated,
      cycleDetected: result.cycleDetected,
    };
  }
}
