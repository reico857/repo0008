import { getDb } from '../db/connection';
import { ImpactResult } from '../types';
import { ImpactResultRecord } from '../types/record';
import { Mappers } from './base.repository';

interface AggregatedStats {
  total: number;
  metrics: number;
  datasets: number;
  reports: number;
  maxDepth: number;
}

export class ImpactRepository {
  private db = getDb();
  private tableName = 'impact_result';

  private mapToDomain(record: ImpactResultRecord): ImpactResult {
    return Mappers.ImpactResult.toDomain(record);
  }

  findAll(): ImpactResult[] {
    const rows = this.db.prepare(`SELECT * FROM ${this.tableName} ORDER BY id DESC`).all() as ImpactResultRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  findById(id: number): ImpactResult | undefined {
    const row = this.db.prepare(`SELECT * FROM ${this.tableName} WHERE id = ?`).get(id) as ImpactResultRecord | undefined;
    return row ? this.mapToDomain(row) : undefined;
  }

  findByChangeRequestId(changeRequestId: number): ImpactResult[] {
    const rows = this.db.prepare(
      `SELECT * FROM ${this.tableName} WHERE change_request_id = ? ORDER BY impact_depth DESC, risk_score DESC`
    ).all(changeRequestId) as ImpactResultRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  create(data: Omit<ImpactResult, 'id' | 'createdAt'>): ImpactResult {
    const stmt = this.db.prepare(
      `INSERT INTO ${this.tableName} (change_request_id, affected_type, affected_id, affected_name, impact_depth, impact_path, risk_score) VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    const result = stmt.run(
      data.changeRequestId,
      data.affectedType,
      data.affectedId,
      data.affectedName,
      data.impactDepth,
      data.impactPath,
      data.riskScore
    );
    return this.findById(Number(result.lastInsertRowid))!;
  }

  deleteByChangeRequestId(changeRequestId: number): boolean {
    const result = this.db.prepare(`DELETE FROM ${this.tableName} WHERE change_request_id = ?`).run(changeRequestId);
    return result.changes > 0;
  }

  getAggregatedStats(changeRequestId: number): AggregatedStats {
    const rows = this.db.prepare(
      `SELECT
        COUNT(*) as total,
        SUM(CASE WHEN affected_type = 'metric' THEN 1 ELSE 0 END) as metrics,
        SUM(CASE WHEN affected_type = 'dataset' THEN 1 ELSE 0 END) as datasets,
        SUM(CASE WHEN affected_type = 'report' THEN 1 ELSE 0 END) as reports,
        MAX(impact_depth) as maxDepth
      FROM ${this.tableName} WHERE change_request_id = ?`
    ).get(changeRequestId) as { total: number; metrics: number; datasets: number; reports: number; maxDepth: number } | undefined;

    return {
      total: rows?.total || 0,
      metrics: rows?.metrics || 0,
      datasets: rows?.datasets || 0,
      reports: rows?.reports || 0,
      maxDepth: rows?.maxDepth || 0,
    };
  }
}