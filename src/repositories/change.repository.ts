import { BaseRepository } from '../db/base-repository';
import { prepare, runAll, runGet, buildColumnSetters } from '../db/repo-helpers';
import { mapChangeRequest } from '../db/row-mapper';
import { ChangeRequest } from '../types';
import { ChangeRequestRow } from '../types/db-rows';

const COLUMN_MAP = {
  changeType: 'change_type',
  targetType: 'target_type',
  targetId: 'target_id',
  description: 'description',
  requester: 'requester',
  status: 'status',
  riskLevel: 'risk_level',
} as const;

export class ChangeRepository extends BaseRepository<ChangeRequestRow, ChangeRequest> {
  protected tableName = 'change_request';
  protected mapRow = mapChangeRequest;

  listAll(): ChangeRequest[] {
    return this.findAll();
  }

  getById(id: number): ChangeRequest | undefined {
    return this.findById(id);
  }

  findByTarget(targetType: string, targetId: number): ChangeRequest[] {
    const rows = runAll<ChangeRequestRow>(
      prepare('SELECT * FROM change_request WHERE target_type = ? AND target_id = ?'),
      targetType,
      targetId
    );
    return rows.map(mapChangeRequest);
  }

  findByRequester(requester: string): ChangeRequest[] {
    const rows = runAll<ChangeRequestRow>(
      prepare('SELECT * FROM change_request WHERE requester = ?'),
      requester
    );
    return rows.map(mapChangeRequest);
  }

  create(data: Omit<ChangeRequest, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'riskLevel'>): ChangeRequest {
    const result = prepare(
      'INSERT INTO change_request (change_type, target_type, target_id, description, requester) VALUES (?, ?, ?, ?, ?)'
    ).run(data.changeType, data.targetType, data.targetId, data.description, data.requester);
    return this.getById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<Omit<ChangeRequest, 'id' | 'createdAt' | 'updatedAt'>>): ChangeRequest | undefined {
    const { sql, values } = buildColumnSetters(COLUMN_MAP as Record<string, string>, data as Record<string, unknown>);
    if (!sql) return this.getById(id);
    prepare(`UPDATE change_request SET ${sql}, updated_at = datetime('now') WHERE id = ?`).run(...values, id);
    return this.getById(id);
  }

  remove(id: number): boolean {
    return this.deleteById(id);
  }
}