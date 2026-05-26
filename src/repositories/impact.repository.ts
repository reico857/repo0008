import { getDb } from '../db/connection';
import { ImpactResult } from '../types';

const impactResultSelect = `
  id,
  change_request_id AS changeRequestId,
  affected_type AS affectedType,
  affected_id AS affectedId,
  affected_name AS affectedName,
  impact_depth AS impactDepth,
  impact_path AS impactPath,
  risk_score AS riskScore,
  created_at AS createdAt
`;

export class ImpactRepository {
  private db = getDb();

  findAll(): ImpactResult[] {
    return this.db.prepare(`SELECT ${impactResultSelect} FROM impact_result ORDER BY id DESC`).all() as ImpactResult[];
  }

  findById(id: number): ImpactResult | undefined {
    return this.db.prepare(`SELECT ${impactResultSelect} FROM impact_result WHERE id = ?`).get(id) as ImpactResult | undefined;
  }

  findByChangeRequestId(changeRequestId: number): ImpactResult[] {
    return this.db.prepare(
      `SELECT ${impactResultSelect} FROM impact_result WHERE change_request_id = ? ORDER BY impact_depth DESC, risk_score DESC`
    ).all(changeRequestId) as ImpactResult[];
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
    ).get(changeRequestId) as {
      total: number | null;
      metrics: number | null;
      datasets: number | null;
      reports: number | null;
      maxDepth: number | null;
    };

    return {
      total: rows.total || 0,
      metrics: rows.metrics || 0,
      datasets: rows.datasets || 0,
      reports: rows.reports || 0,
      maxDepth: rows.maxDepth || 0,
    };
  }
}
