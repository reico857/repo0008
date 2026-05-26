import { BaseRepository } from './base.repository';
import { ChangeRequest } from '../types';
import { ChangeRequestRecord } from '../types/db';

export class ChangeRepository extends BaseRepository<ChangeRequest, ChangeRequestRecord> {
  constructor() {
    super('change_request', {
      id: 'id',
      changeType: 'change_type',
      targetType: 'target_type',
      targetId: 'target_id',
      description: 'description',
      requester: 'requester',
      status: 'status',
      riskLevel: 'risk_level',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    });
  }

  findByTarget(targetType: string, targetId: number): ChangeRequest[] {
    return this.findByMultiple({ targetType, targetId });
  }

  findByRequester(requester: string): ChangeRequest[] {
    return this.findBy('requester', requester);
  }
}
