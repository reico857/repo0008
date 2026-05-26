import { getDb } from '../db/connection';
import { ChangeRequest } from '../types';
import { ChangeRequestRecord } from '../types/record';
import { Mappers } from './base.repository';

export class ChangeRepository {
  private db = getDb();
  private tableName = 'change_request';

  private mapToDomain(record: ChangeRequestRecord): ChangeRequest {
    return Mappers.ChangeRequest.toDomain(record);
  }

  findAll(): ChangeRequest[] {
    const rows = this.db.prepare(`SELECT * FROM ${this.tableName} ORDER BY id DESC`).all() as ChangeRequestRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  findById(id: number): ChangeRequest | undefined {
    const row = this.db.prepare(`SELECT * FROM ${this.tableName} WHERE id = ?`).get(id) as ChangeRequestRecord | undefined;
    return row ? this.mapToDomain(row) : undefined;
  }

  findByTarget(targetType: string, targetId: number): ChangeRequest[] {
    const rows = this.db.prepare(
      `SELECT * FROM ${this.tableName} WHERE target_type = ? AND target_id = ? ORDER BY id DESC`
    ).all(targetType, targetId) as ChangeRequestRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  findByRequester(requester: string): ChangeRequest[] {
    const rows = this.db.prepare(
      `SELECT * FROM ${this.tableName} WHERE requester = ? ORDER BY id DESC`
    ).all(requester) as ChangeRequestRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  create(data: Omit<ChangeRequest, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'riskLevel'>): ChangeRequest {
    const stmt = this.db.prepare(
      `INSERT INTO ${this.tableName} (change_type, target_type, target_id, description, requester) VALUES (?, ?, ?, ?, ?)`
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

    this.db.prepare(`UPDATE ${this.tableName} SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare(`DELETE FROM ${this.tableName} WHERE id = ?`).run(id);
    return result.changes > 0;
  }
}