import { DatasetRepository } from '../repositories/dataset.repository';
import { LineageRepository } from '../repositories/lineage.repository';
import { MetricRepository } from '../repositories/metric.repository';
import { ReportRepository } from '../repositories/report.repository';
import {
  LineageDirection,
  LineageEdge,
  LineageEntityType,
  LineageGraphResult,
  LineagePriority,
} from '../types';
import { buildLineageGraph, buildNodeMetadata } from '../utils/lineage';

type MetricRecord = {
  name?: string;
  owner?: string;
  priority?: LineagePriority;
};

type DatasetRecord = {
  datasetName?: string;
  dataset_name?: string;
  fieldName?: string;
  field_name?: string;
  owner?: string;
};

type ReportRecord = {
  name?: string;
  owner?: string;
  priority?: LineagePriority;
};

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

  getImpactGraph(
    startType: LineageEntityType,
    startId: number,
    options: { direction?: LineageDirection; maxDepth?: number } = {},
  ): LineageGraphResult {
    const allEdges = this.repo.findAll();
    return buildLineageGraph(allEdges, startId, startType, {
      direction: options.direction,
      maxDepth: options.maxDepth,
      resolveNode: (type, id, depth) => this.resolveNodeMetadata(type, id, depth),
    });
  }

  private resolveNodeMetadata(type: LineageEntityType, id: number, depth: number) {
    if (type === 'metric') {
      const metric = this.metricRepo.findById(id) as MetricRecord | undefined;
      return buildNodeMetadata({
        type,
        id,
        depth,
        name: metric?.name,
        owner: metric?.owner,
        priority: metric?.priority,
      });
    }

    if (type === 'dataset') {
      const dataset = this.datasetRepo.findById(id) as DatasetRecord | undefined;
      const datasetName = dataset?.datasetName ?? dataset?.dataset_name;
      const fieldName = dataset?.fieldName ?? dataset?.field_name;
      return buildNodeMetadata({
        type,
        id,
        depth,
        name: datasetName && fieldName ? `${datasetName}.${fieldName}` : undefined,
        owner: dataset?.owner,
      });
    }

    const report = this.reportRepo.findById(id) as ReportRecord | undefined;
    return buildNodeMetadata({
      type,
      id,
      depth,
      name: report?.name,
      owner: report?.owner,
      priority: report?.priority,
    });
  }
}
