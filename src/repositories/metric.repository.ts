import { BaseRepository } from './base.repository';
import { MetricDefinition, MetricVersion } from '../types';
import { MetricDefinitionRow, MetricVersionRow } from '../types/database';
import {
  METRIC_DEFINITION_COLUMNS,
  METRIC_VERSION_COLUMNS,
  mapMetricDefinitionRow,
  mapMetricVersionRow,
} from './mappers';

export class MetricRepository extends BaseRepository<MetricDefinitionRow, MetricDefinition> {
  constructor() {
    super(mapMetricDefinitionRow);
  }

  findAll(): MetricDefinition[] {
    return this.getMany(`SELECT ${METRIC_DEFINITION_COLUMNS} FROM metric_definition ORDER BY id DESC`);
  }

  findById(id: number): MetricDefinition | undefined {
    return this.getOne(`SELECT ${METRIC_DEFINITION_COLUMNS} FROM metric_definition WHERE id = ?`, id);
  }

  findByOwner(owner: string): MetricDefinition[] {
    return this.getMany(`SELECT ${METRIC_DEFINITION_COLUMNS} FROM metric_definition WHERE owner = ?`, owner);
  }

  findByDomain(domain: string): MetricDefinition[] {
    return this.getMany(`SELECT ${METRIC_DEFINITION_COLUMNS} FROM metric_definition WHERE business_domain = ?`, domain);
  }

  create(data: Omit<MetricDefinition, 'id' | 'createdAt' | 'updatedAt'>): MetricDefinition {
    const stmt = this.db.prepare(
      'INSERT INTO metric_definition (name, business_domain, description, formula, owner, priority) VALUES (?, ?, ?, ?, ?, ?)',
    );
    const result = stmt.run(data.name, data.businessDomain, data.description, data.formula, data.owner, data.priority);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<Omit<MetricDefinition, 'id' | 'createdAt' | 'updatedAt'>>): MetricDefinition | undefined {
    const sets: string[] = [];
    const values: unknown[] = [];

    if (data.name !== undefined) {
      sets.push('name = ?');
      values.push(data.name);
    }
    if (data.businessDomain !== undefined) {
      sets.push('business_domain = ?');
      values.push(data.businessDomain);
    }
    if (data.description !== undefined) {
      sets.push('description = ?');
      values.push(data.description);
    }
    if (data.formula !== undefined) {
      sets.push('formula = ?');
      values.push(data.formula);
    }
    if (data.owner !== undefined) {
      sets.push('owner = ?');
      values.push(data.owner);
    }
    if (data.priority !== undefined) {
      sets.push('priority = ?');
      values.push(data.priority);
    }
    if (sets.length === 0) {
      return this.findById(id);
    }

    sets.push("updated_at = datetime('now')");
    values.push(id);
    this.db.prepare(`UPDATE metric_definition SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id);
  }

  delete(id: number): boolean {
    return this.run('DELETE FROM metric_definition WHERE id = ?', id);
  }

  createVersion(data: Omit<MetricVersion, 'id' | 'createdAt'>): MetricVersion {
    const stmt = this.db.prepare(
      'INSERT INTO metric_version (metric_id, version, formula, change_log) VALUES (?, ?, ?, ?)',
    );
    const result = stmt.run(data.metricId, data.version, data.formula, data.changeLog);
    const row = this.db.prepare(`SELECT ${METRIC_VERSION_COLUMNS} FROM metric_version WHERE id = ?`).get(Number(result.lastInsertRowid)) as MetricVersionRow;
    return mapMetricVersionRow(row);
  }

  findVersionsByMetricId(metricId: number): MetricVersion[] {
    const rows = this.db.prepare(`SELECT ${METRIC_VERSION_COLUMNS} FROM metric_version WHERE metric_id = ? ORDER BY id DESC`).all(metricId) as MetricVersionRow[];
    return rows.map(mapMetricVersionRow);
  }
}
