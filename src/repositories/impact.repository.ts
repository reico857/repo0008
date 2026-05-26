import { BaseRepository } from './base.repository';
import { ImpactResult } from '../types';
import { ImpactResultRecord } from '../types/db';
import { getDb } from '../db/connection';

export class ImpactRepository extends BaseRepository<ImpactResult, ImpactResultRecord> {
  constructor() {
    super('impact_result', {
      id: 'id',
      changeRequestId: 'change_request_id',
      affectedType: 'affected_type',
      affectedId: 'affected_id',
      affectedName: 'affected_name',
      impactDepth: 'impact_depth',
      impactPath: 'impact_path',
      riskScore: 'risk_score',
      createdAt: 'created_at',
    }, { autoSetUpdatedAt: false });
  }

  findByChangeRequestId(changeRequestId: number): ImpactResult[] {
    const db = getDb();
    const sql = `
      SELECT * FROM impact_result
      WHERE change_request_id = ?
      ORDER BY impact_depth DESC, risk_score DESC
    `;
    const records = db.prepare(sql).all(changeRequestId) as ImpactResultRecord[];
    return this.mapper.fromRecords(records);
  }

  deleteByChangeRequestId(changeRequestId: number): boolean {
    return this.deleteBy('changeRequestId', changeRequestId);
  }

  getAggregatedStats(changeRequestId: number): {
    total: number;
    metrics: number;
    datasets: number;
    reports: number;
    maxDepth: number;
  } {
    const db = getDb();
    const sql = `
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN affected_type = 'metric' THEN 1 ELSE 0 END) as metrics,
        SUM(CASE WHEN affected_type = 'dataset' THEN 1 ELSE 0 END) as datasets,
        SUM(CASE WHEN affected_type = 'report' THEN 1 ELSE 0 END) as reports,
        MAX(impact_depth) as maxDepth
      FROM impact_result
      WHERE change_request_id = ?
    `;
    const row = db.prepare(sql).get(changeRequestId) as {
      total: number;
      metrics: number;
      datasets: number;
      reports: number;
      maxDepth: number | null;
    };
    return {
      total: row.total || 0,
      metrics: row.metrics || 0,
      datasets: row.datasets || 0,
      reports: row.reports || 0,
      maxDepth: row.maxDepth || 0,
    };
  }
}
