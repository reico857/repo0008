import { getDb } from '../db/connection';
import { ChangeRequest } from '../types';

function mapRowToChangeRequest(row: any): ChangeRequest {
  return {
    id: row.id,
    changeType: row.change_type,
    targetType: row.target_type,
    targetId: row.target_id,
    description: row.description,
    requester: row.requester,
    status: row.status,
    riskLevel: row.risk_level,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class ChangeRepository {
  private db = getDb();

  findAll(): ChangeRequest[] {
    return this.db.prepare('SELECT * FROM change_request ORDER BY id DESC').all().map(mapRowToChangeRequest);
  }

  findById(id: number): ChangeRequest | undefined {
    const row = this.db.prepare('SELECT * FROM change_request WHERE id = ?').get(id);
    return row ? mapRowToChangeRequest(row) : undefined;
  }

  findByTarget(targetType: string, targetId: number): ChangeRequest[] {
    return this.db.prepare('SELECT * FROM change_request WHERE target_type = ? AND target_id = ?').all(targetType, targetId).map(mapRowToChangeRequest);
  }

  findByRequester(requester: string): ChangeRequest[] {
    return this.db.prepare('SELECT * FROM change_request WHERE requester = ?').all(requester).map(mapRowToChangeRequest);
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
