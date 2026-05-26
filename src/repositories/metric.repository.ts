import { getDb } from '../db/connection';
import { MetricDefinition, MetricVersion } from '../types';
import { MetricRecord, MetricVersionRecord } from '../types/record';
import { Mappers } from './base.repository';

export class MetricRepository {
  private db = getDb();
  private tableName = 'metric_definition';

  private mapToDomain(record: MetricRecord): MetricDefinition {
    return Mappers.MetricDefinition.toDomain(record);
  }

  findAll(): MetricDefinition[] {
    const rows = this.db.prepare(`SELECT * FROM ${this.tableName} ORDER BY id DESC`).all() as MetricRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  findById(id: number): MetricDefinition | undefined {
    const row = this.db.prepare(`SELECT * FROM ${this.tableName} WHERE id = ?`).get(id) as MetricRecord | undefined;
    return row ? this.mapToDomain(row) : undefined;
  }

  findByOwner(owner: string): MetricDefinition[] {
    const rows = this.db.prepare(`SELECT * FROM ${this.tableName} WHERE owner = ?`).all(owner) as MetricRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  findByDomain(domain: string): MetricDefinition[] {
    const rows = this.db.prepare(`SELECT * FROM ${this.tableName} WHERE business_domain = ?`).all(domain) as MetricRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  create(data: Omit<MetricDefinition, 'id' | 'createdAt' | 'updatedAt'>): MetricDefinition {
    const stmt = this.db.prepare(
      `INSERT INTO ${this.tableName} (name, business_domain, description, formula, owner, priority) VALUES (?, ?, ?, ?, ?, ?)`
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

    this.db.prepare(`UPDATE ${this.tableName} SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare(`DELETE FROM ${this.tableName} WHERE id = ?`).run(id);
    return result.changes > 0;
  }

  createVersion(data: Omit<MetricVersion, 'id' | 'createdAt'>): MetricVersion {
    const stmt = this.db.prepare(
      `INSERT INTO metric_version (metric_id, version, formula, change_log) VALUES (?, ?, ?, ?)`
    );
    const result = stmt.run(data.metricId, data.version, data.formula, data.changeLog);
    return this.db.prepare('SELECT * FROM metric_version WHERE id = ?').get(Number(result.lastInsertRowid)) as MetricVersion;
  }

  findVersionsByMetricId(metricId: number): MetricVersion[] {
    const rows = this.db.prepare('SELECT * FROM metric_version WHERE metric_id = ? ORDER BY id DESC').all(metricId) as MetricVersionRecord[];
    return rows.map(r => Mappers.MetricVersion.toDomain(r));
  }
}