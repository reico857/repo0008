import { ChangeRepository } from '../repositories/change.repository';
import { ChangeRequest } from '../types';
import { NotFoundError } from '../utils/response';

export class ChangeService {
  private repo = new ChangeRepository();

  listChanges(): ChangeRequest[] {
    return this.repo.findAll();
  }

  getChange(id: number): ChangeRequest {
    const change = this.repo.findById(id);
    if (!change) {
      throw new NotFoundError('Change request', id);
    }
    return change;
  }

  createChange(data: Omit<ChangeRequest, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'riskLevel'>): ChangeRequest {
    return this.repo.create(data);
  }

  updateChange(id: number, data: Partial<Omit<ChangeRequest, 'id' | 'createdAt' | 'updatedAt'>>): ChangeRequest {
    const existing = this.repo.findById(id);
    if (!existing) {
      throw new NotFoundError('Change request', id);
    }
    return this.repo.update(id, data) ?? existing;
  }

  deleteChange(id: number): void {
    const deleted = this.repo.delete(id);
    if (!deleted) {
      throw new NotFoundError('Change request', id);
    }
  }

  getChangesByTarget(targetType: string, targetId: number): ChangeRequest[] {
    return this.repo.findByTarget(targetType, targetId);
  }

  getChangesByRequester(requester: string): ChangeRequest[] {
    return this.repo.findByRequester(requester);
  }
}