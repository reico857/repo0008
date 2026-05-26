import { MetricRepository } from '../repositories/metric.repository';
import { MetricDefinition, MetricVersion } from '../types';

export class MetricService {
  private repo = new MetricRepository();

  listMetrics(): MetricDefinition[] {
    return this.repo.listAll();
  }

  getMetric(id: number): MetricDefinition | undefined {
    return this.repo.getById(id);
  }

  createMetric(data: Omit<MetricDefinition, 'id' | 'createdAt' | 'updatedAt'>): MetricDefinition {
    return this.repo.create(data);
  }

  updateMetric(id: number, data: Partial<Omit<MetricDefinition, 'id' | 'createdAt' | 'updatedAt'>>): MetricDefinition | undefined {
    return this.repo.update(id, data);
  }

  deleteMetric(id: number): boolean {
    return this.repo.remove(id);
  }

  getVersions(metricId: number): MetricVersion[] {
    return this.repo.findVersionsByMetricId(metricId);
  }

  createVersion(metricId: number, version: string, formula: string, changeLog: string): MetricVersion {
    const metric = this.repo.getById(metricId);
    if (!metric) {
      throw new Error(`Metric ${metricId} not found`);
    }
    return this.repo.createVersion({ metricId, version, formula, changeLog });
  }

  getMetricsByOwner(owner: string): MetricDefinition[] {
    return this.repo.findByOwner(owner);
  }

  getMetricsByDomain(domain: string): MetricDefinition[] {
    return this.repo.findByDomain(domain);
  }
}