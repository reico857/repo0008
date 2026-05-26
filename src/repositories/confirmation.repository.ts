import { getDb } from '../db/connection';
import { OwnerConfirmation } from '../types';

const SELECT_COLS = [
  'id',
  'change_request_id AS changeRequestId',
  'owner_type AS ownerType',
  'owner_id AS ownerId',
  'owner_name AS ownerName',
  'confirmed',
  'confirmed_at AS confirmedAt',
  'comment',
  'created_at AS createdAt',
].join(', ');

function mapRow(row: any): OwnerConfirmation | undefined {
  if (!row) return undefined;
  return {
    ...row,
    confirmed: row.confirmed === 1 || row.confirmed === true,
  };
}

export class ConfirmationRepository {
  private db = getDb();

  findAll(): OwnerConfirmation[] {
    const rows = this.db.prepare(`SELECT ${SELECT_COLS} FROM owner_confirmation ORDER BY id DESC`).all() as any[];
    return rows.map(mapRow).filter((r): r is OwnerConfirmation => r !== undefined);
  }

  findById(id: number): OwnerConfirmation | undefined {
    const row = this.db.prepare(`SELECT ${SELECT_COLS} FROM owner_confirmation WHERE id = ?`).get(id) as any;
    return mapRow(row);
  }

  findByChangeRequestId(changeRequestId: number): OwnerConfirmation[] {
    const rows = this.db.prepare(`SELECT ${SELECT_COLS} FROM owner_confirmation WHERE change_request_id = ?`).all(changeRequestId) as any[];
    return rows.map(mapRow).filter((r): r is OwnerConfirmation => r !== undefined);
  }

  findByChangeRequestAndOwner(changeRequestId: number, ownerType: string, ownerId: number): OwnerConfirmation | undefined {
    const row = this.db.prepare(
      `SELECT ${SELECT_COLS} FROM owner_confirmation WHERE change_request_id = ? AND owner_type = ? AND owner_id = ?`
    ).get(changeRequestId, ownerType, ownerId) as any;
    return mapRow(row);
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
