import { ChangeRepository } from '../repositories/change.repository';
import { ChangeRequest } from '../types';

export class ChangeService {
  private repo = new ChangeRepository();

  listChanges(): ChangeRequest[] {
    return this.repo.findAll();
  }

  getChange(id: number): ChangeRequest | undefined {
    return this.repo.findById(id);
  }

  createChange(data: Omit<ChangeRequest, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'riskLevel'>): ChangeRequest {
    return this.repo.create(data);
  }

  updateChange(id: number, data: Partial<Omit<ChangeRequest, 'id' | 'createdAt' | 'updatedAt'>>): ChangeRequest | undefined {
    return this.repo.update(id, data);
  }

  deleteChange(id: number): boolean {
    return this.repo.delete(id);
  }

  getChangesByTarget(targetType: string, targetId: number): ChangeRequest[] {
    return this.repo.findByTarget(targetType, targetId);
  }

  getChangesByRequester(requester: string): ChangeRequest[] {
    return this.repo.findByRequester(requester);
  }
}
