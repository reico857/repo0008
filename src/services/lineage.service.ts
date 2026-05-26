import { LineageRepository } from '../repositories/lineage.repository';
import { MetricRepository } from '../repositories/metric.repository';
import { DatasetRepository } from '../repositories/dataset.repository';
import { ReportRepository } from '../repositories/report.repository';
import { LineageEdge } from '../types';
import { buildLineagePath, buildGraph, GraphNode, GraphResult } from '../utils/lineage';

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

  getGraph(
    startType: string,
    startId: number,
    direction: 'upstream' | 'downstream' | 'both',
    maxDepth: number
  ): Omit<GraphResult, 'nodes'> & { nodes: GraphNode[] } {
    const allEdges = this.repo.findAll();
    const result = buildGraph(allEdges, startId, startType, direction, maxDepth);

    // populate metadata
    const populatedNodes: GraphNode[] = result.nodes.map(node => {
      let name = '';
      let owner = '';
      let priority: string | undefined;

      if (node.type === 'metric') {
        const m = this.metricRepo.findById(node.id);
        if (m) {
          name = m.name;
          owner = m.owner;
          priority = m.priority;
        }
      } else if (node.type === 'dataset') {
        const d = this.datasetRepo.findById(node.id);
        if (d) {
          name = `${d.datasetName}.${d.fieldName}`;
          owner = d.owner;
        }
      } else if (node.type === 'report') {
        const r = this.reportRepo.findById(node.id);
        if (r) {
          name = r.name;
          owner = r.owner;
          priority = r.priority;
        }
      }

      return {
        ...node,
        name,
        owner,
        priority
      };
    });

    return {
      ...result,
      nodes: populatedNodes
    };
  }
}

