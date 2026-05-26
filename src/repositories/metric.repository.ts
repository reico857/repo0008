import { BaseRepository } from './base.repository';
import { MetricDefinition, MetricVersion } from '../types';
import { mapToCamelCase } from '../utils/mapper';

export class MetricRepository extends BaseRepository<MetricDefinition> {
  protected tableName = 'metric_definition';

  findByOwner(owner: string): MetricDefinition[] {
    const rows = this.db.prepare('SELECT * FROM metric_definition WHERE owner = ?').all(owner);
    return mapToCamelCase<MetricDefinition[]>(rows);
  }

  findByDomain(domain: string): MetricDefinition[] {
    const rows = this.db.prepare('SELECT * FROM metric_definition WHERE business_domain = ?').all(domain);
    return mapToCamelCase<MetricDefinition[]>(rows);
  }

  create(data: Omit<MetricDefinition, 'id' | 'createdAt' | 'updatedAt'>): MetricDefinition {
    const stmt = this.db.prepare(
      'INSERT INTO metric_definition (name, business_domain, description, formula, owner, priority) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const result = stmt.run(data.name, data.businessDomain, data.description, data.formula, data.owner, data.priority);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<Omit<MetricDefinition, 'id' | 'createdAt' | 'updatedAt'>>): MetricDefinition | undefined {
    return this.buildUpdateQuery(id, data);
  }

  createVersion(data: Omit<MetricVersion, 'id' | 'createdAt'>): MetricVersion {
    const stmt = this.db.prepare(
      'INSERT INTO metric_version (metric_id, version, formula, change_log) VALUES (?, ?, ?, ?)'
    );
    const result = stmt.run(data.metricId, data.version, data.formula, data.changeLog);
    const row = this.db.prepare('SELECT * FROM metric_version WHERE id = ?').get(Number(result.lastInsertRowid));
    return mapToCamelCase<MetricVersion>(row);
  }

  findVersionsByMetricId(metricId: number): MetricVersion[] {
    const rows = this.db.prepare('SELECT * FROM metric_version WHERE metric_id = ? ORDER BY id DESC').all(metricId);
    return mapToCamelCase<MetricVersion[]>(rows);
  }
}
