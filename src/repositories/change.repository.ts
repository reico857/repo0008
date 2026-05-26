import { getDb } from '../db/connection';
import { ChangeRequest } from '../types';

type ChangeRequestRow = {
  id: number;
  changeType: 'metric_update' | 'field_rename' | 'field_delete' | 'formula_change';
  targetType: 'metric' | 'dataset' | 'report';
  targetId: number;
  description: string;
  requester: string;
  status: 'pending' | 'scanning' | 'reviewing' | 'confirmed' | 'rejected';
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  createdAt: string;
  updatedAt: string;
};

const CHANGE_SELECT = `
  SELECT
    id,
    change_type AS changeType,
    target_type AS targetType,
    target_id AS targetId,
    description,
    requester,
    status,
    risk_level AS riskLevel,
    created_at AS createdAt,
    updated_at AS updatedAt
  FROM change_request
`;

export class ChangeRepository {
  private db = getDb();

  private mapChange(row: ChangeRequestRow | undefined): ChangeRequest | undefined {
    if (!row) {
      return undefined;
    }

    return row;
  }

  private mapChanges(rows: ChangeRequestRow[]): ChangeRequest[] {
    return rows.map(row => this.mapChange(row)!);
  }

  findAll(): ChangeRequest[] {
    const rows = this.db.prepare(`${CHANGE_SELECT} ORDER BY id DESC`).all() as ChangeRequestRow[];
    return this.mapChanges(rows);
  }

  findById(id: number): ChangeRequest | undefined {
    const row = this.db.prepare(`${CHANGE_SELECT} WHERE id = ?`).get(id) as ChangeRequestRow | undefined;
    return this.mapChange(row);
  }

  findByTarget(targetType: string, targetId: number): ChangeRequest[] {
    const rows = this.db.prepare(`${CHANGE_SELECT} WHERE target_type = ? AND target_id = ?`).all(targetType, targetId) as ChangeRequestRow[];
    return this.mapChanges(rows);
  }

  findByRequester(requester: string): ChangeRequest[] {
    const rows = this.db.prepare(`${CHANGE_SELECT} WHERE requester = ?`).all(requester) as ChangeRequestRow[];
    return this.mapChanges(rows);
  }

  create(data: Omit<ChangeRequest, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'riskLevel'>): ChangeRequest {
    const stmt = this.db.prepare(
      'INSERT INTO change_request (change_type, target_type, target_id, description, requester) VALUES (?, ?, ?, ?, ?)'
    );
    const result = stmt.run(data.changeType, data.targetType, data.targetId, data.description, data.requester);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<Omit<ChangeRequest, 'id' | 'createdAt' | 'updatedAt'>>): ChangeRequest | undefined {
    const sets: string[] = [];
    const values: unknown[] = [];
    if (data.changeType !== undefined) { sets.push('change_type = ?'); values.push(data.changeType); }
    if (data.targetType !== undefined) { sets.push('target_type = ?'); values.push(data.targetType); }
    if (data.targetId !== undefined) { sets.push('target_id = ?'); values.push(data.targetId); }
    if (data.description !== undefined) { sets.push('description = ?'); values.push(data.description); }
    if (data.requester !== undefined) { sets.push('requester = ?'); values.push(data.requester); }
    if (data.status !== undefined) { sets.push('status = ?'); values.push(data.status); }
    if (data.riskLevel !== undefined) { sets.push('risk_level = ?'); values.push(data.riskLevel); }
    if (sets.length === 0) return this.findById(id);
    sets.push("updated_at = datetime('now')");
    values.push(id);
    this.db.prepare(`UPDATE change_request SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM change_request WHERE id = ?').run(id);
    return result.changes > 0;
  }
}
