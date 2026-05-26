import { getDb } from '../db/connection';
import { OwnerConfirmation } from '../types';

const ownerConfirmationSelect = `
  id,
  change_request_id AS changeRequestId,
  owner_type AS ownerType,
  owner_id AS ownerId,
  owner_name AS ownerName,
  confirmed,
  confirmed_at AS confirmedAt,
  comment,
  created_at AS createdAt
`;

type OwnerConfirmationRow = Omit<OwnerConfirmation, 'confirmed'> & {
  confirmed: number | boolean;
};

function mapOwnerConfirmation(row: OwnerConfirmationRow | undefined): OwnerConfirmation | undefined {
  if (!row) {
    return undefined;
  }

  return {
    ...row,
    confirmed: Boolean(row.confirmed),
  };
}

export class ConfirmationRepository {
  private db = getDb();

  findAll(): OwnerConfirmation[] {
    const rows = this.db.prepare(`SELECT ${ownerConfirmationSelect} FROM owner_confirmation ORDER BY id DESC`).all() as OwnerConfirmationRow[];
    return rows.map(row => mapOwnerConfirmation(row)!);
  }

  findById(id: number): OwnerConfirmation | undefined {
    const row = this.db.prepare(`SELECT ${ownerConfirmationSelect} FROM owner_confirmation WHERE id = ?`).get(id) as OwnerConfirmationRow | undefined;
    return mapOwnerConfirmation(row);
  }

  findByChangeRequestId(changeRequestId: number): OwnerConfirmation[] {
    const rows = this.db.prepare(`SELECT ${ownerConfirmationSelect} FROM owner_confirmation WHERE change_request_id = ?`).all(changeRequestId) as OwnerConfirmationRow[];
    return rows.map(row => mapOwnerConfirmation(row)!);
  }

  findByChangeRequestAndOwner(changeRequestId: number, ownerType: string, ownerId: number): OwnerConfirmation | undefined {
    const row = this.db.prepare(
      `SELECT ${ownerConfirmationSelect} FROM owner_confirmation WHERE change_request_id = ? AND owner_type = ? AND owner_id = ?`
    ).get(changeRequestId, ownerType, ownerId) as OwnerConfirmationRow | undefined;
    return mapOwnerConfirmation(row);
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
      sets.push(data.confirmed ? 'confirmed_at = datetime("now")' : 'confirmed_at = NULL');
    }

    if (data.comment !== undefined) {
      sets.push('comment = ?');
      values.push(data.comment);
    }

    if (sets.length === 0) {
      return this.findById(id);
    }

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
