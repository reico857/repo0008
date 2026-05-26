import { ChangeRepository } from '../repositories/change.repository';
import { ChangeRequest, EntityType } from '../types';
import { CreateChangeRequest, UpdateChangeRequest } from '../schemas/change.schema';

export class ChangeService {
  private repo = new ChangeRepository();

  listChanges(): ChangeRequest[] {
    return this.repo.findAll();
  }

  getChange(id: number): ChangeRequest | undefined {
    return this.repo.findById(id);
  }

  createChange(data: CreateChangeRequest): ChangeRequest {
    return this.repo.create(data);
  }

  updateChange(id: number, data: UpdateChangeRequest): ChangeRequest | undefined {
    return this.repo.update(id, data);
  }

  deleteChange(id: number): boolean {
    return this.repo.delete(id);
  }

  getChangesByTarget(targetType: EntityType, targetId: number): ChangeRequest[] {
    return this.repo.findByTarget(targetType, targetId);
  }

  getChangesByRequester(requester: string): ChangeRequest[] {
    return this.repo.findByRequester(requester);
  }
}
