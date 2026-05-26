import { getDb } from '../db/connection';
import { MetricDefinition, MetricVersion } from '../types';

type MetricRow = {
  id: number;
  name: string;
  businessDomain: string;
  description: string;
  formula: string;
  owner: string;
  priority: 'core' | 'internal' | 'test';
  createdAt: string;
  updatedAt: string;
};

type MetricVersionRow = {
  id: number;
  metricId: number;
  version: string;
  formula: string;
  changeLog: string;
  createdAt: string;
};

const METRIC_SELECT = `
  SELECT
    id,
    name,
    business_domain AS businessDomain,
    description,
    formula,
    owner,
    priority,
    created_at AS createdAt,
    updated_at AS updatedAt
  FROM metric_definition
`;

const METRIC_VERSION_SELECT = `
  SELECT
    id,
    metric_id AS metricId,
    version,
    formula,
    change_log AS changeLog,
    created_at AS createdAt
  FROM metric_version
`;

export class MetricRepository {
  private db = getDb();

  private mapMetric(row: MetricRow | undefined): MetricDefinition | undefined {
    if (!row) {
      return undefined;
    }

    return row;
  }

  private mapMetrics(rows: MetricRow[]): MetricDefinition[] {
    return rows.map(row => this.mapMetric(row)!);
  }

  private mapMetricVersion(row: MetricVersionRow | undefined): MetricVersion | undefined {
    if (!row) {
      return undefined;
    }

    return row;
  }

  private mapMetricVersions(rows: MetricVersionRow[]): MetricVersion[] {
    return rows.map(row => this.mapMetricVersion(row)!);
  }

  findAll(): MetricDefinition[] {
    const rows = this.db.prepare(`${METRIC_SELECT} ORDER BY id DESC`).all() as MetricRow[];
    return this.mapMetrics(rows);
  }

  findById(id: number): MetricDefinition | undefined {
    const row = this.db.prepare(`${METRIC_SELECT} WHERE id = ?`).get(id) as MetricRow | undefined;
    return this.mapMetric(row);
  }

  findByOwner(owner: string): MetricDefinition[] {
    const rows = this.db.prepare(`${METRIC_SELECT} WHERE owner = ?`).all(owner) as MetricRow[];
    return this.mapMetrics(rows);
  }

  findByDomain(domain: string): MetricDefinition[] {
    const rows = this.db.prepare(`${METRIC_SELECT} WHERE business_domain = ?`).all(domain) as MetricRow[];
    return this.mapMetrics(rows);
  }

  create(data: Omit<MetricDefinition, 'id' | 'createdAt' | 'updatedAt'>): MetricDefinition {
    const stmt = this.db.prepare(
      'INSERT INTO metric_definition (name, business_domain, description, formula, owner, priority) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const result = stmt.run(data.name, data.businessDomain, data.description, data.formula, data.owner, data.priority);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<Omit<MetricDefinition, 'id' | 'createdAt' | 'updatedAt'>>): MetricDefinition | undefined {
    const sets: string[] = [];
    const values: unknown[] = [];
    if (data.name !== undefined) { sets.push('name = ?'); values.push(data.name); }
    if (data.businessDomain !== undefined) { sets.push('business_domain = ?'); values.push(data.businessDomain); }
    if (data.description !== undefined) { sets.push('description = ?'); values.push(data.description); }
    if (data.formula !== undefined) { sets.push('formula = ?'); values.push(data.formula); }
    if (data.owner !== undefined) { sets.push('owner = ?'); values.push(data.owner); }
    if (data.priority !== undefined) { sets.push('priority = ?'); values.push(data.priority); }
    if (sets.length === 0) return this.findById(id);
    sets.push("updated_at = datetime('now')");
    values.push(id);
    this.db.prepare(`UPDATE metric_definition SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM metric_definition WHERE id = ?').run(id);
    return result.changes > 0;
  }

  createVersion(data: Omit<MetricVersion, 'id' | 'createdAt'>): MetricVersion {
    const stmt = this.db.prepare(
      'INSERT INTO metric_version (metric_id, version, formula, change_log) VALUES (?, ?, ?, ?)'
    );
    const result = stmt.run(data.metricId, data.version, data.formula, data.changeLog);
    return this.findVersionsByMetricId(data.metricId).find(version => version.id === Number(result.lastInsertRowid))!;
  }

  findVersionsByMetricId(metricId: number): MetricVersion[] {
    const rows = this.db.prepare(`${METRIC_VERSION_SELECT} WHERE metric_id = ? ORDER BY id DESC`).all(metricId) as MetricVersionRow[];
    return this.mapMetricVersions(rows);
  }
}
