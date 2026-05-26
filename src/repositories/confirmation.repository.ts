import { BaseRepository } from './base.repository';
import { EntityType, OwnerConfirmation } from '../types';
import { OwnerConfirmationRow } from '../types/database';
import { OWNER_CONFIRMATION_COLUMNS, mapOwnerConfirmationRow } from './mappers';

export class ConfirmationRepository extends BaseRepository<OwnerConfirmationRow, OwnerConfirmation> {
  constructor() {
    super(mapOwnerConfirmationRow);
  }

  findAll(): OwnerConfirmation[] {
    return this.getMany(`SELECT ${OWNER_CONFIRMATION_COLUMNS} FROM owner_confirmation ORDER BY id DESC`);
  }

  findById(id: number): OwnerConfirmation | undefined {
    return this.getOne(`SELECT ${OWNER_CONFIRMATION_COLUMNS} FROM owner_confirmation WHERE id = ?`, id);
  }

  findByChangeRequestId(changeRequestId: number): OwnerConfirmation[] {
    return this.getMany(
      `SELECT ${OWNER_CONFIRMATION_COLUMNS} FROM owner_confirmation WHERE change_request_id = ? ORDER BY id DESC`,
      changeRequestId,
    );
  }

  findByChangeRequestAndOwner(changeRequestId: number, ownerType: EntityType, ownerId: number): OwnerConfirmation | undefined {
    return this.getOne(
      `SELECT ${OWNER_CONFIRMATION_COLUMNS} FROM owner_confirmation WHERE change_request_id = ? AND owner_type = ? AND owner_id = ?`,
      changeRequestId,
      ownerType,
      ownerId,
    );
  }

  create(data: Omit<OwnerConfirmation, 'id' | 'createdAt' | 'confirmedAt'>): OwnerConfirmation {
    const stmt = this.db.prepare(
      'INSERT INTO owner_confirmation (change_request_id, owner_type, owner_id, owner_name, confirmed, comment) VALUES (?, ?, ?, ?, ?, ?)',
    );
    const result = stmt.run(
      data.changeRequestId,
      data.ownerType,
      data.ownerId,
      data.ownerName,
      data.confirmed ? 1 : 0,
      data.comment,
    );
    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<Pick<OwnerConfirmation, 'confirmed' | 'comment'>>): OwnerConfirmation | undefined {
    const sets: string[] = [];
    const values: unknown[] = [];

    if (data.confirmed !== undefined) {
      sets.push('confirmed = ?');
      values.push(data.confirmed ? 1 : 0);
      sets.push(`confirmed_at = ${data.confirmed ? `datetime('now')` : 'NULL'}`);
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
    return this.run('DELETE FROM owner_confirmation WHERE id = ?', id);
  }

  deleteByChangeRequestId(changeRequestId: number): boolean {
    return this.run('DELETE FROM owner_confirmation WHERE change_request_id = ?', changeRequestId);
  }
}
