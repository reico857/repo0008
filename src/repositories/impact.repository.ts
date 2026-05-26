import { BaseRepository } from './base.repository';
import { ImpactResult, ImpactStats } from '../types';
import { ImpactResultRow, ImpactStatsRow } from '../types/database';
import { IMPACT_RESULT_COLUMNS, mapImpactResultRow, mapImpactStatsRow } from './mappers';

export class ImpactRepository extends BaseRepository<ImpactResultRow, ImpactResult> {
  constructor() {
    super(mapImpactResultRow);
  }

  findAll(): ImpactResult[] {
    return this.getMany(`SELECT ${IMPACT_RESULT_COLUMNS} FROM impact_result ORDER BY id DESC`);
  }

  findById(id: number): ImpactResult | undefined {
    return this.getOne(`SELECT ${IMPACT_RESULT_COLUMNS} FROM impact_result WHERE id = ?`, id);
  }

  findByChangeRequestId(changeRequestId: number): ImpactResult[] {
    return this.getMany(
      `SELECT ${IMPACT_RESULT_COLUMNS} FROM impact_result WHERE change_request_id = ? ORDER BY impact_depth DESC, risk_score DESC`,
      changeRequestId,
    );
  }

  create(data: Omit<ImpactResult, 'id' | 'createdAt'>): ImpactResult {
    const stmt = this.db.prepare(
      'INSERT INTO impact_result (change_request_id, affected_type, affected_id, affected_name, impact_depth, impact_path, risk_score) VALUES (?, ?, ?, ?, ?, ?, ?)',
    );
    const result = stmt.run(
      data.changeRequestId,
      data.affectedType,
      data.affectedId,
      data.affectedName,
      data.impactDepth,
      data.impactPath,
      data.riskScore,
    );
    return this.findById(Number(result.lastInsertRowid))!;
  }

  deleteByChangeRequestId(changeRequestId: number): boolean {
    return this.run('DELETE FROM impact_result WHERE change_request_id = ?', changeRequestId);
  }

  getAggregatedStats(changeRequestId: number): ImpactStats {
    const row = this.db.prepare(
      `SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN affected_type = 'metric' THEN 1 ELSE 0 END) as metrics,
        SUM(CASE WHEN affected_type = 'dataset' THEN 1 ELSE 0 END) as datasets,
        SUM(CASE WHEN affected_type = 'report' THEN 1 ELSE 0 END) as reports,
        MAX(impact_depth) as max_depth
      FROM impact_result WHERE change_request_id = ?`,
    ).get(changeRequestId) as ImpactStatsRow | undefined;

    return mapImpactStatsRow(row);
  }
}
