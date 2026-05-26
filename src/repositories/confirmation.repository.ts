import { BaseRepository } from './base.repository';
import { OwnerConfirmation } from '../types';
import { OwnerConfirmationRecord } from '../types/db';

export class ConfirmationRepository extends BaseRepository<OwnerConfirmation, OwnerConfirmationRecord> {
  constructor() {
    super('owner_confirmation', {
      id: 'id',
      changeRequestId: 'change_request_id',
      ownerType: 'owner_type',
      ownerId: 'owner_id',
      ownerName: 'owner_name',
      confirmed: 'confirmed',
      confirmedAt: 'confirmed_at',
      comment: 'comment',
      createdAt: 'created_at',
    }, {
      booleanFields: ['confirmed'],
      autoSetUpdatedAt: false,
    });
  }

  findByChangeRequestId(changeRequestId: number): OwnerConfirmation[] {
    return this.findBy('changeRequestId', changeRequestId);
  }

  findByChangeRequestAndOwner(
    changeRequestId: number,
    ownerType: string,
    ownerId: number
  ): OwnerConfirmation | undefined {
    const results = this.findByMultiple({ changeRequestId, ownerType, ownerId });
    return results[0];
  }

  deleteByChangeRequestId(changeRequestId: number): boolean {
    return this.deleteBy('changeRequestId', changeRequestId);
  }

  update(
    id: number,
    data: Partial<Pick<OwnerConfirmation, 'confirmed' | 'comment'>>
  ): OwnerConfirmation | undefined {
    const updateData: Partial<OwnerConfirmation> = { ...data };
    if (data.confirmed === true) {
      updateData.confirmedAt = new Date().toISOString();
    }
    return super.update(id, updateData);
  }
}
