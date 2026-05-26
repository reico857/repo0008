import { BaseRepository } from '../db/base-repository';
import { prepare, runAll, runGet } from '../db/repo-helpers';
import { mapImpactResult } from '../db/row-mapper';
import { ImpactResult } from '../types';
import { ImpactResultRow } from '../types/db-rows';

export class ImpactRepository extends BaseRepository<ImpactResultRow, ImpactResult> {
  protected tableName = 'impact_result';
  protected mapRow = mapImpactResult;

  listAll(): ImpactResult[] {
    return this.findAll();
  }

  getById(id: number): ImpactResult | undefined {
    return this.findById(id);
  }

  findByChangeRequestId(changeRequestId: number): ImpactResult[] {
    const rows = runAll<ImpactResultRow>(
      prepare('SELECT * FROM impact_result WHERE change_request_id = ? ORDER BY impact_depth DESC, risk_score DESC'),
      changeRequestId
    );
    return rows.map(mapImpactResult);
  }

  create(data: Omit<ImpactResult, 'id' | 'createdAt'>): ImpactResult {
    const result = prepare(
      'INSERT INTO impact_result (change_request_id, affected_type, affected_id, affected_name, impact_depth, impact_path, risk_score) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(data.changeRequestId, data.affectedType, data.affectedId, data.affectedName, data.impactDepth, data.impactPath, data.riskScore);
    return this.getById(Number(result.lastInsertRowid))!;
  }

  deleteByChangeRequestId(changeRequestId: number): boolean {
    const result = prepare('DELETE FROM impact_result WHERE change_request_id = ?').run(changeRequestId);
    return result.changes > 0;
  }

  getAggregatedStats(changeRequestId: number): { total: number; metrics: number; datasets: number; reports: number; maxDepth: number } {
    interface AggRow {
      total: number;
      metrics: number;
      datasets: number;
      reports: number;
      maxDepth: number | null;
    }
    const row = runGet<AggRow>(
      prepare(
        `SELECT
          COUNT(*) as total,
          SUM(CASE WHEN affected_type = 'metric' THEN 1 ELSE 0 END) as metrics,
          SUM(CASE WHEN affected_type = 'dataset' THEN 1 ELSE 0 END) as datasets,
          SUM(CASE WHEN affected_type = 'report' THEN 1 ELSE 0 END) as reports,
          MAX(impact_depth) as maxDepth
        FROM impact_result WHERE change_request_id = ?`
      ),
      changeRequestId
    );
    return {
      total: row?.total ?? 0,
      metrics: row?.metrics ?? 0,
      datasets: row?.datasets ?? 0,
      reports: row?.reports ?? 0,
      maxDepth: row?.maxDepth ?? 0,
    };
  }
}