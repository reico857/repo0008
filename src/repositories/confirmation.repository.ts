import { BaseRepository } from '../db/base-repository';
import { prepare, runAll, runGet } from '../db/repo-helpers';
import { mapOwnerConfirmation } from '../db/row-mapper';
import { OwnerConfirmation } from '../types';
import { OwnerConfirmationRow } from '../types/db-rows';

export class ConfirmationRepository extends BaseRepository<OwnerConfirmationRow, OwnerConfirmation> {
  protected tableName = 'owner_confirmation';
  protected mapRow = mapOwnerConfirmation;

  listAll(): OwnerConfirmation[] {
    return this.findAll();
  }

  getById(id: number): OwnerConfirmation | undefined {
    return this.findById(id);
  }

  findByChangeRequestId(changeRequestId: number): OwnerConfirmation[] {
    const rows = runAll<OwnerConfirmationRow>(
      prepare('SELECT * FROM owner_confirmation WHERE change_request_id = ?'),
      changeRequestId
    );
    return rows.map(mapOwnerConfirmation);
  }

  findByChangeRequestAndOwner(changeRequestId: number, ownerType: string, ownerId: number): OwnerConfirmation | undefined {
    const row = runGet<OwnerConfirmationRow>(
      prepare('SELECT * FROM owner_confirmation WHERE change_request_id = ? AND owner_type = ? AND owner_id = ?'),
      changeRequestId,
      ownerType,
      ownerId
    );
    return row ? mapOwnerConfirmation(row) : undefined;
  }

  create(data: Omit<OwnerConfirmation, 'id' | 'createdAt' | 'confirmedAt'>): OwnerConfirmation {
    const result = prepare(
      'INSERT INTO owner_confirmation (change_request_id, owner_type, owner_id, owner_name, confirmed, comment) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(data.changeRequestId, data.ownerType, data.ownerId, data.ownerName, data.confirmed ? 1 : 0, data.comment ?? null);
    return this.getById(Number(result.lastInsertRowid))!;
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
    if (sets.length === 0) return this.getById(id);
    values.push(id);
    prepare(`UPDATE owner_confirmation SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    return this.getById(id);
  }

  remove(id: number): boolean {
    return this.deleteById(id);
  }

  deleteByChangeRequestId(changeRequestId: number): boolean {
    const result = prepare('DELETE FROM owner_confirmation WHERE change_request_id = ?').run(changeRequestId);
    return result.changes > 0;
  }
}