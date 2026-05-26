import { BaseRepository } from './base.repository';
import { MetricDefinition, MetricVersion } from '../types';
import { MetricDefinitionRecord, MetricVersionRecord } from '../types/db';
import { getDb } from '../db/connection';

export class MetricRepository extends BaseRepository<MetricDefinition, MetricDefinitionRecord> {
  constructor() {
    super('metric_definition', {
      id: 'id',
      name: 'name',
      businessDomain: 'business_domain',
      description: 'description',
      formula: 'formula',
      owner: 'owner',
      priority: 'priority',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    });
  }

  findByOwner(owner: string): MetricDefinition[] {
    return this.findBy('owner', owner);
  }

  findByDomain(domain: string): MetricDefinition[] {
    return this.findBy('businessDomain', domain);
  }

  createVersion(data: Omit<MetricVersion, 'id' | 'createdAt'>): MetricVersion {
    const db = getDb();
    const sql = 'INSERT INTO metric_version (metric_id, version, formula, change_log) VALUES (?, ?, ?, ?)';
    const result = db.prepare(sql).run(
      data.metricId,
      data.version,
      data.formula,
      data.changeLog
    );
    const record = db.prepare('SELECT * FROM metric_version WHERE id = ?').get(Number(result.lastInsertRowid)) as MetricVersionRecord;
    return {
      id: record.id,
      metricId: record.metric_id,
      version: record.version,
      formula: record.formula,
      changeLog: record.change_log,
      createdAt: record.created_at,
    };
  }

  findVersionsByMetricId(metricId: number): MetricVersion[] {
    const db = getDb();
    const records = db.prepare('SELECT * FROM metric_version WHERE metric_id = ? ORDER BY id DESC').all(metricId) as MetricVersionRecord[];
    return records.map(record => ({
      id: record.id,
      metricId: record.metric_id,
      version: record.version,
      formula: record.formula,
      changeLog: record.change_log,
      createdAt: record.created_at,
    }));
  }
}
