import { BaseRepository } from '../db/base-repository';
import { prepare, runAll, runGet, buildColumnSetters } from '../db/repo-helpers';
import { mapMetricDefinition, mapMetricVersion } from '../db/row-mapper';
import { MetricDefinition, MetricVersion } from '../types';
import { MetricDefinitionRow, MetricVersionRow } from '../types/db-rows';

const COLUMN_MAP = {
  name: 'name',
  businessDomain: 'business_domain',
  description: 'description',
  formula: 'formula',
  owner: 'owner',
  priority: 'priority',
} as const;

export class MetricRepository extends BaseRepository<MetricDefinitionRow, MetricDefinition> {
  protected tableName = 'metric_definition';
  protected mapRow = mapMetricDefinition;

  listAll(): MetricDefinition[] {
    return this.findAll();
  }

  getById(id: number): MetricDefinition | undefined {
    return this.findById(id);
  }

  findByOwner(owner: string): MetricDefinition[] {
    const rows = runAll<MetricDefinitionRow>(
      prepare('SELECT * FROM metric_definition WHERE owner = ?'),
      owner
    );
    return rows.map(mapMetricDefinition);
  }

  findByDomain(domain: string): MetricDefinition[] {
    const rows = runAll<MetricDefinitionRow>(
      prepare('SELECT * FROM metric_definition WHERE business_domain = ?'),
      domain
    );
    return rows.map(mapMetricDefinition);
  }

  create(data: Omit<MetricDefinition, 'id' | 'createdAt' | 'updatedAt'>): MetricDefinition {
    const result = prepare(
      'INSERT INTO metric_definition (name, business_domain, description, formula, owner, priority) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(data.name, data.businessDomain, data.description, data.formula, data.owner, data.priority);
    return this.getById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<Omit<MetricDefinition, 'id' | 'createdAt' | 'updatedAt'>>): MetricDefinition | undefined {
    const { sql, values } = buildColumnSetters(COLUMN_MAP as Record<string, string>, data as Record<string, unknown>);
    if (!sql) return this.getById(id);
    prepare(`UPDATE metric_definition SET ${sql}, updated_at = datetime('now') WHERE id = ?`).run(...values, id);
    return this.getById(id);
  }

  remove(id: number): boolean {
    return this.deleteById(id);
  }

  createVersion(data: Omit<MetricVersion, 'id' | 'createdAt'>): MetricVersion {
    const result = prepare(
      'INSERT INTO metric_version (metric_id, version, formula, change_log) VALUES (?, ?, ?, ?)'
    ).run(data.metricId, data.version, data.formula, data.changeLog);
    const row = runGet<MetricVersionRow>(
      prepare('SELECT * FROM metric_version WHERE id = ?'),
      Number(result.lastInsertRowid)
    );
    return mapMetricVersion(row!);
  }

  findVersionsByMetricId(metricId: number): MetricVersion[] {
    const rows = runAll<MetricVersionRow>(
      prepare('SELECT * FROM metric_version WHERE metric_id = ? ORDER BY id DESC'),
      metricId
    );
    return rows.map(mapMetricVersion);
  }
}