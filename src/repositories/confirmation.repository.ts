import { getDb } from '../db/connection';
import { OwnerConfirmation } from '../types';
import { toCamelCase, toCamelCaseList } from '../utils/convert';

export class ConfirmationRepository {
  private db = getDb();

  findAll(): OwnerConfirmation[] {
    const rows = this.db.prepare('SELECT * FROM owner_confirmation ORDER BY id DESC').all() as Record<string, unknown>[];
    return toCamelCaseList<OwnerConfirmation>(rows, ['confirmed']);
  }

  findById(id: number): OwnerConfirmation | undefined {
    const row = this.db.prepare('SELECT * FROM owner_confirmation WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return toCamelCase<OwnerConfirmation>(row, ['confirmed']);
  }

  findByChangeRequestId(changeRequestId: number): OwnerConfirmation[] {
    const rows = this.db.prepare('SELECT * FROM owner_confirmation WHERE change_request_id = ?').all(changeRequestId) as Record<string, unknown>[];
    return toCamelCaseList<OwnerConfirmation>(rows, ['confirmed']);
  }

  findByChangeRequestAndOwner(changeRequestId: number, ownerType: string, ownerId: number): OwnerConfirmation | undefined {
    const row = this.db.prepare(
      'SELECT * FROM owner_confirmation WHERE change_request_id = ? AND owner_type = ? AND owner_id = ?'
    ).get(changeRequestId, ownerType, ownerId) as Record<string, unknown> | undefined;
    return toCamelCase<OwnerConfirmation>(row, ['confirmed']);
  }

  create(data: Omit<OwnerConfirmation, 'id' | 'createdAt' | 'confirmedAt'>): OwnerConfirmation {
    const stmt = this.db.prepare(
      'INSERT INTO owner_confirmation (change_request_id, owner_type, owner_id, owner_name, confirmed, comment) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const result = stmt.run(data.changeRequestId, data.ownerType, data.ownerId, data.ownerName, data.confirmed ? 1 : 0, data.comment || null);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<Pick<OwnerConfirmation, 'confirmed' | 'comment'>>): OwnerConfirmation | undefined {
    const sets: string[] = [];
    const values: unknown[] = [];
    if (data.confirmed !== undefined) {
      sets.push('confirmed = ?');
      values.push(data.confirmed ? 1 : 0);
      if (data.confirmed) {
        sets.push('confirmed_at = datetime("now")');
      }
    }
    if (data.comment !== undefined) { sets.push('comment = ?'); values.push(data.comment); }
    if (sets.length === 0) return this.findById(id);
    values.push(id);
    this.db.prepare(`UPDATE owner_confirmation SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM owner_confirmation WHERE id = ?').run(id);
    return result.changes > 0;
  }

  deleteByChangeRequestId(changeRequestId: number): boolean {
    const result = this.db.prepare('DELETE FROM owner_confirmation WHERE change_request_id = ?').run(changeRequestId);
    return result.changes > 0;
  }
}
