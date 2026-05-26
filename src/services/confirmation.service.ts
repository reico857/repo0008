import { ConfirmationRepository } from '../repositories/confirmation.repository';
import { ChangeRepository } from '../repositories/change.repository';
import { OwnerConfirmation } from '../types';
import { logInfo } from '../utils/logger';
import { NotFoundError } from '../utils/response';

export class ConfirmationService {
  private repo = new ConfirmationRepository();
  private changeRepo = new ChangeRepository();

  listConfirmations(): OwnerConfirmation[] {
    return this.repo.findAll();
  }

  getConfirmation(id: number): OwnerConfirmation {
    const confirmation = this.repo.findById(id);
    if (!confirmation) {
      throw new NotFoundError('Confirmation', id);
    }
    return confirmation;
  }

  createConfirmation(data: Omit<OwnerConfirmation, 'id' | 'createdAt' | 'confirmedAt'>): OwnerConfirmation {
    return this.repo.create(data);
  }

  updateConfirmation(id: number, data: Partial<Pick<OwnerConfirmation, 'confirmed' | 'comment'>>): OwnerConfirmation {
    const existing = this.repo.findById(id);
    if (!existing) {
      throw new NotFoundError('Confirmation', id);
    }

    const updated = this.repo.update(id, data);

    if (data.confirmed) {
      this.checkAllConfirmed(existing.changeRequestId);
    }

    return updated ?? existing;
  }

  deleteConfirmation(id: number): void {
    const deleted = this.repo.delete(id);
    if (!deleted) {
      throw new NotFoundError('Confirmation', id);
    }
  }

  getConfirmationsByChangeRequest(changeRequestId: number): OwnerConfirmation[] {
    return this.repo.findByChangeRequestId(changeRequestId);
  }

  private checkAllConfirmed(changeRequestId: number): void {
    const confirmations = this.repo.findByChangeRequestId(changeRequestId);
    const allConfirmed = confirmations.length > 0 && confirmations.every(c => c.confirmed);

    if (allConfirmed) {
      const change = this.changeRepo.findById(changeRequestId);
      if (change && change.status === 'reviewing') {
        this.changeRepo.update(changeRequestId, { status: 'confirmed' });
        logInfo('All owners confirmed', { changeRequestId });
      }
    }
  }
}