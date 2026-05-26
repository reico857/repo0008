import { getDb } from '../db/connection';
import { OwnerConfirmation } from '../types';
import { OwnerConfirmationRecord } from '../types/record';
import { Mappers } from './base.repository';

export class ConfirmationRepository {
  private db = getDb();
  private tableName = 'owner_confirmation';

  private mapToDomain(record: OwnerConfirmationRecord): OwnerConfirmation {
    return Mappers.OwnerConfirmation.toDomain(record);
  }

  findAll(): OwnerConfirmation[] {
    const rows = this.db.prepare(`SELECT * FROM ${this.tableName} ORDER BY id DESC`).all() as OwnerConfirmationRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  findById(id: number): OwnerConfirmation | undefined {
    const row = this.db.prepare(`SELECT * FROM ${this.tableName} WHERE id = ?`).get(id) as OwnerConfirmationRecord | undefined;
    return row ? this.mapToDomain(row) : undefined;
  }

  findByChangeRequestId(changeRequestId: number): OwnerConfirmation[] {
    const rows = this.db.prepare(
      `SELECT * FROM ${this.tableName} WHERE change_request_id = ?`
    ).all(changeRequestId) as OwnerConfirmationRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  findByChangeRequestAndOwner(changeRequestId: number, ownerType: string, ownerId: number): OwnerConfirmation | undefined {
    const row = this.db.prepare(
      `SELECT * FROM ${this.tableName} WHERE change_request_id = ? AND owner_type = ? AND owner_id = ?`
    ).get(changeRequestId, ownerType, ownerId) as OwnerConfirmationRecord | undefined;
    return row ? this.mapToDomain(row) : undefined;
  }

  create(data: Omit<OwnerConfirmation, 'id' | 'createdAt' | 'confirmedAt'>): OwnerConfirmation {
    const stmt = this.db.prepare(
      `INSERT INTO ${this.tableName} (change_request_id, owner_type, owner_id, owner_name, confirmed, comment) VALUES (?, ?, ?, ?, ?, ?)`
    );
    const result = stmt.run(
      data.changeRequestId,
      data.ownerType,
      data.ownerId,
      data.ownerName,
      data.confirmed ? 1 : 0,
      data.comment || null
    );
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
    if (data.comment !== undefined) {
      sets.push('comment = ?');
      values.push(data.comment);
    }

    if (sets.length === 0) return this.findById(id);

    values.push(id);
    this.db.prepare(`UPDATE ${this.tableName} SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare(`DELETE FROM ${this.tableName} WHERE id = ?`).run(id);
    return result.changes > 0;
  }

  deleteByChangeRequestId(changeRequestId: number): boolean {
    const result = this.db.prepare(`DELETE FROM ${this.tableName} WHERE change_request_id = ?`).run(changeRequestId);
    return result.changes > 0;
  }
}