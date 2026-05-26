import { getDb } from '../db/connection';
import { ImpactResult } from '../types';

function mapRowToImpactResult(row: any): ImpactResult {
  return {
    id: row.id,
    changeRequestId: row.change_request_id,
    affectedType: row.affected_type,
    affectedId: row.affected_id,
    affectedName: row.affected_name,
    impactDepth: row.impact_depth,
    impactPath: row.impact_path,
    riskScore: row.risk_score,
    createdAt: row.created_at,
  };
}

export class ImpactRepository {
  private db = getDb();

  findAll(): ImpactResult[] {
    return this.db.prepare('SELECT * FROM impact_result ORDER BY id DESC').all().map(mapRowToImpactResult);
  }

  findById(id: number): ImpactResult | undefined {
    const row = this.db.prepare('SELECT * FROM impact_result WHERE id = ?').get(id);
    return row ? mapRowToImpactResult(row) : undefined;
  }

  findByChangeRequestId(changeRequestId: number): ImpactResult[] {
    return this.db.prepare('SELECT * FROM impact_result WHERE change_request_id = ? ORDER BY impact_depth DESC, risk_score DESC').all(changeRequestId).map(mapRowToImpactResult);
  }

  create(data: Omit<ImpactResult, 'id' | 'createdAt'>): ImpactResult {
    const stmt = this.db.prepare(
      'INSERT INTO impact_result (change_request_id, affected_type, affected_id, affected_name, impact_depth, impact_path, risk_score) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    const result = stmt.run(data.changeRequestId, data.affectedType, data.affectedId, data.affectedName, data.impactDepth, data.impactPath, data.riskScore);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  deleteByChangeRequestId(changeRequestId: number): boolean {
    const result = this.db.prepare('DELETE FROM impact_result WHERE change_request_id = ?').run(changeRequestId);
    return result.changes > 0;
  }

  getAggregatedStats(changeRequestId: number): { total: number; metrics: number; datasets: number; reports: number; maxDepth: number } {
    const rows = this.db.prepare(
      `SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN affected_type = 'metric' THEN 1 ELSE 0 END) as metrics,
        SUM(CASE WHEN affected_type = 'dataset' THEN 1 ELSE 0 END) as datasets,
        SUM(CASE WHEN affected_type = 'report' THEN 1 ELSE 0 END) as reports,
        MAX(impact_depth) as maxDepth
      FROM impact_result WHERE change_request_id = ?`
    ).get(changeRequestId) as any;
    return {
      total: rows.total || 0,
      metrics: rows.metrics || 0,
      datasets: rows.datasets || 0,
      reports: rows.reports || 0,
      maxDepth: rows.maxDepth || 0,
    };
  }
}
