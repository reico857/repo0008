import { BaseRepository } from './base.repository';
import { ChangeRequest } from '../types';
import { ChangeRequestRow } from '../types/database';
import { CHANGE_REQUEST_COLUMNS, mapChangeRequestRow } from './mappers';

export class ChangeRepository extends BaseRepository<ChangeRequestRow, ChangeRequest> {
  constructor() {
    super(mapChangeRequestRow);
  }

  findAll(): ChangeRequest[] {
    return this.getMany(`SELECT ${CHANGE_REQUEST_COLUMNS} FROM change_request ORDER BY id DESC`);
  }

  findById(id: number): ChangeRequest | undefined {
    return this.getOne(`SELECT ${CHANGE_REQUEST_COLUMNS} FROM change_request WHERE id = ?`, id);
  }

  findByTarget(targetType: ChangeRequest['targetType'], targetId: number): ChangeRequest[] {
    return this.getMany(
      `SELECT ${CHANGE_REQUEST_COLUMNS} FROM change_request WHERE target_type = ? AND target_id = ? ORDER BY id DESC`,
      targetType,
      targetId,
    );
  }

  findByRequester(requester: string): ChangeRequest[] {
    return this.getMany(`SELECT ${CHANGE_REQUEST_COLUMNS} FROM change_request WHERE requester = ? ORDER BY id DESC`, requester);
  }

  create(data: Omit<ChangeRequest, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'riskLevel'>): ChangeRequest {
    const stmt = this.db.prepare(
      'INSERT INTO change_request (change_type, target_type, target_id, description, requester) VALUES (?, ?, ?, ?, ?)',
    );
    const result = stmt.run(data.changeType, data.targetType, data.targetId, data.description, data.requester);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<Omit<ChangeRequest, 'id' | 'createdAt' | 'updatedAt'>>): ChangeRequest | undefined {
    const sets: string[] = [];
    const values: unknown[] = [];

    if (data.changeType !== undefined) {
      sets.push('change_type = ?');
      values.push(data.changeType);
    }
    if (data.targetType !== undefined) {
      sets.push('target_type = ?');
      values.push(data.targetType);
    }
    if (data.targetId !== undefined) {
      sets.push('target_id = ?');
      values.push(data.targetId);
    }
    if (data.description !== undefined) {
      sets.push('description = ?');
      values.push(data.description);
    }
    if (data.requester !== undefined) {
      sets.push('requester = ?');
      values.push(data.requester);
    }
    if (data.status !== undefined) {
      sets.push('status = ?');
      values.push(data.status);
    }
    if (data.riskLevel !== undefined) {
      sets.push('risk_level = ?');
      values.push(data.riskLevel);
    }
    if (sets.length === 0) {
      return this.findById(id);
    }

    sets.push("updated_at = datetime('now')");
    values.push(id);
    this.db.prepare(`UPDATE change_request SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id);
  }

  delete(id: number): boolean {
    return this.run('DELETE FROM change_request WHERE id = ?', id);
  }
}
