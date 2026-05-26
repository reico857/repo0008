import { BaseRepository } from './base.repository';
import { ChangeRequest } from '../types';
import { mapToCamelCase } from '../utils/mapper';

export class ChangeRepository extends BaseRepository<ChangeRequest> {
  protected tableName = 'change_request';

  findByTarget(targetType: string, targetId: number): ChangeRequest[] {
    const rows = this.db.prepare('SELECT * FROM change_request WHERE target_type = ? AND target_id = ?').all(targetType, targetId);
    return mapToCamelCase<ChangeRequest[]>(rows);
  }

  findByRequester(requester: string): ChangeRequest[] {
    const rows = this.db.prepare('SELECT * FROM change_request WHERE requester = ?').all(requester);
    return mapToCamelCase<ChangeRequest[]>(rows);
  }

  create(data: Omit<ChangeRequest, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'riskLevel'>): ChangeRequest {
    const stmt = this.db.prepare(
      'INSERT INTO change_request (change_type, target_type, target_id, description, requester) VALUES (?, ?, ?, ?, ?)'
    );
    const result = stmt.run(data.changeType, data.targetType, data.targetId, data.description, data.requester);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<Omit<ChangeRequest, 'id' | 'createdAt' | 'updatedAt'>>): ChangeRequest | undefined {
    return this.buildUpdateQuery(id, data);
  }
}
