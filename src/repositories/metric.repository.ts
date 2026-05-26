import { getDb } from '../db/connection';
import { MetricDefinition, MetricVersion } from '../types';
import { mapRowToEntity } from '../utils/naming';

export class MetricRepository {
  private db = getDb();

  findAll(): MetricDefinition[] {
    const rows = this.db.prepare('SELECT * FROM metric_definition ORDER BY id DESC').all() as any[];
    return rows.map(row => mapRowToEntity<MetricDefinition>(row));
  }

  findById(id: number): MetricDefinition | undefined {
    const row = this.db.prepare('SELECT * FROM metric_definition WHERE id = ?').get(id) as any;
    if (!row) return undefined;
    return mapRowToEntity<MetricDefinition>(row);
  }

  findByOwner(owner: string): MetricDefinition[] {
    const rows = this.db.prepare('SELECT * FROM metric_definition WHERE owner = ?').all(owner) as any[];
    return rows.map(row => mapRowToEntity<MetricDefinition>(row));
  }

  findByDomain(domain: string): MetricDefinition[] {
    const rows = this.db.prepare('SELECT * FROM metric_definition WHERE business_domain = ?').all(domain) as any[];
    return rows.map(row => mapRowToEntity<MetricDefinition>(row));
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
    const row = this.db.prepare('SELECT * FROM metric_version WHERE id = ?').get(Number(result.lastInsertRowid)) as any;
    return mapRowToEntity<MetricVersion>(row);
  }

  findVersionsByMetricId(metricId: number): MetricVersion[] {
    const rows = this.db.prepare('SELECT * FROM metric_version WHERE metric_id = ? ORDER BY id DESC').all(metricId) as any[];
    return rows.map(row => mapRowToEntity<MetricVersion>(row));
  }
}
